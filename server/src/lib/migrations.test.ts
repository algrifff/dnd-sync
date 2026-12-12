// v47 perf migration: index notes.created_by + assets.uploaded_by (the
// admin/users storage-stats query was a full table scan per user on
// both columns) and drop the redundant notes_group_path index (SQLite
// already backs UNIQUE (group_id, path) with an identical implicit
// index — see migrations.ts v7/v47 comments).

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { getDb } from './db';
import { Database as BunDatabase } from 'bun:sqlite';
import type { Database } from './db';
import { LATEST_SCHEMA_VERSION, MIGRATIONS, runMigrations } from './migrations';
import { setupTestDb, teardownTestDb } from './test-utils';

beforeAll(() => setupTestDb());
afterAll(() => teardownTestDb());

function indexNames(table: string): string[] {
  return getDb()
    .query<{ name: string }, [string]>(
      `SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = ?`,
    )
    .all(table)
    .map((r) => r.name);
}

describe('migration v47 — storage-stats indexes + redundant index cleanup', () => {
  it('has run by the time setupTestDb finishes migrating a fresh DB', () => {
    expect(LATEST_SCHEMA_VERSION).toBeGreaterThanOrEqual(47);
    const row = getDb()
      .query<{ max: number | null }, []>('SELECT MAX(version) AS max FROM schema_version')
      .get();
    expect(row?.max ?? 0).toBeGreaterThanOrEqual(47);
  });

  it('creates an index on notes(created_by)', () => {
    expect(indexNames('notes')).toContain('notes_created_by');
  });

  it('creates an index on assets(uploaded_by)', () => {
    expect(indexNames('assets')).toContain('assets_uploaded_by');
  });

  it('drops the redundant notes_group_path index', () => {
    expect(indexNames('notes')).not.toContain('notes_group_path');
  });

  it('leaves the UNIQUE (group_id, path) constraint on notes intact', () => {
    // The UNIQUE constraint from v7 backs its own implicit index (named
    // sqlite_autoindex_notes_N) — dropping notes_group_path must not
    // have touched it. Verify the constraint is still enforced.
    const db = getDb();
    const now = Date.now();
    db.query(
      `INSERT INTO notes (id, group_id, path, content_json, content_text, updated_at)
       VALUES ('n1', 'default', 'vault/dup.md', '{}', '', ?)`,
    ).run(now);

    let caught: unknown;
    try {
      db.query(
        `INSERT INTO notes (id, group_id, path, content_json, content_text, updated_at)
         VALUES ('n2', 'default', 'vault/dup.md', '{}', '', ?)`,
      ).run(now);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeDefined();

    db.query('DELETE FROM notes WHERE id IN (?, ?)').run('n1', 'n2');
  });
});

describe('migration v53 — legacy text_docs / binary_files are gone', () => {
  it('should leave no table, FTS index or trigger from the pre-world schema', () => {
    const leftovers = getDb()
      .query<{ name: string }, []>(
        `SELECT name FROM sqlite_master
          WHERE name LIKE 'text\\_docs%' ESCAPE '\\' OR name LIKE 'binary\\_files%' ESCAPE '\\'`,
      )
      .all()
      .map((r) => r.name);

    expect(leftovers).toEqual([]);
  });
});

describe('migrations v55 and v56 on a world built before them', () => {
  function worldAtV54(): BunDatabase {
    const db = new BunDatabase(':memory:');
    db.exec('CREATE TABLE schema_version (version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL)');
    for (const m of MIGRATIONS.filter((m) => m.version <= 54)) {
      db.exec(m.sql);
      db.query('INSERT INTO schema_version VALUES (?, 0)').run(m.version);
    }
    return db;
  }

  function seedNote(db: BunDatabase, path: string, fm: Record<string, unknown>): void {
    db.query(
      `INSERT INTO notes (id, group_id, path, content_json, content_text, frontmatter_json, updated_at)
       VALUES (?, 'g1', ?, '{}', '', ?, 0)`,
    ).run(path, path, JSON.stringify(fm));
  }

  function kindOf(db: BunDatabase, path: string): { kind: string | null; template: string | null } | null {
    return db
      .query<{ kind: string | null; template: string | null }, [string]>(
        `SELECT json_extract(frontmatter_json, '$.kind') AS kind,
                json_extract(frontmatter_json, '$.template') AS template
           FROM notes WHERE path = ?`,
      )
      .get(path);
  }

  it('should turn a campaign index that claims to be a Session into a plain page and drop its Session row', () => {
    const db = worldAtV54();
    seedNote(db, 'Campaigns/ashfall/index.md', { kind: 'session', template: 'session', status: 'completed' });
    seedNote(db, 'Campaigns/ashfall/Adventure Log/Session 1.md', { kind: 'session', template: 'session' });
    db.exec(`INSERT INTO session_notes (group_id, note_path, updated_at) VALUES
               ('g1', 'Campaigns/ashfall/index.md', 0),
               ('g1', 'Campaigns/ashfall/Adventure Log/Session 1.md', 0)`);

    runMigrations(db as unknown as Database);

    expect(kindOf(db, 'Campaigns/ashfall/index.md')).toEqual({ kind: 'note', template: null });
    expect(kindOf(db, 'Campaigns/ashfall/Adventure Log/Session 1.md')).toEqual({ kind: 'session', template: 'session' });
    expect(db.query('SELECT note_path FROM session_notes').all()).toEqual([
      { note_path: 'Campaigns/ashfall/Adventure Log/Session 1.md' },
    ]);
  });

  it('should remove Excalidraw drawings, their links, the section folder and the feature flag', () => {
    const db = worldAtV54();
    seedNote(db, 'Excalidraw/Drawing 1.md', { kind: 'excalidraw' });
    seedNote(db, 'World Lore/Gods.md', { kind: 'lore' });
    db.exec(`INSERT INTO note_links (group_id, from_path, to_path) VALUES ('g1', 'World Lore/Gods.md', 'Excalidraw/Drawing 1.md');
             INSERT INTO folder_markers (group_id, path, created_at) VALUES ('g1', 'Excalidraw', 0), ('g1', 'World Lore', 0);
             INSERT INTO groups (id, name, created_at, features_json) VALUES ('g1', 'W', 0, '{"excalidraw":false,"other":true}');`);

    runMigrations(db as unknown as Database);

    expect(db.query('SELECT path FROM notes').all()).toEqual([{ path: 'World Lore/Gods.md' }]);
    expect(db.query('SELECT COUNT(*) AS n FROM note_links').get()).toEqual({ n: 0 });
    expect(db.query('SELECT path FROM folder_markers').all()).toEqual([{ path: 'World Lore' }]);
    expect(db.query("SELECT features_json FROM groups WHERE id = 'g1'").get()).toEqual({ features_json: '{"other":true}' });
    expect(db.query("SELECT COUNT(*) AS n FROM notes_fts WHERE notes_fts MATCH 'Drawing'").get()).toEqual({ n: 0 });
  });
});
