import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'bun:test';
import { randomUUID } from 'node:crypto';
import { getDb } from './db';
import { deriveAllIndexes } from './derive-indexes';
import { visibilityFor } from './notes';
import { setupTestDb, teardownTestDb } from './test-utils';
import { buildTree, type TreeDir } from './tree';
import { DEFAULT_GROUP_ID } from './users';

let clock = 1;

function seedNote(path: string, title: string, frontmatter: Record<string, unknown> = {}): void {
  const now = clock++;
  const fm = JSON.stringify(frontmatter);
  getDb()
    .query(
      `INSERT INTO notes (id, group_id, path, title, content_json, content_text,
                          content_md, yjs_state, frontmatter_json, byte_size,
                          updated_at, updated_by, created_at, created_by)
       VALUES (?, ?, ?, ?, '{"type":"doc","content":[]}', '', '', NULL, ?, 0, ?, NULL, ?, NULL)`,
    )
    .run(randomUUID(), DEFAULT_GROUP_ID, path, title, fm, now, now);
  deriveAllIndexes({ groupId: DEFAULT_GROUP_ID, notePath: path, frontmatterJson: fm });
}

function seedSession(path: string, title: string, sheet: Record<string, unknown>): void {
  seedNote(path, title, { kind: 'session', campaigns: ['ashfall'], sheet });
}

function retitle(path: string, title: string): void {
  getDb()
    .query('UPDATE notes SET title = ?, updated_at = ? WHERE group_id = ? AND path = ?')
    .run(title, clock++, DEFAULT_GROUP_ID, path);
}

function labelsIn(folder: string): string[] {
  let dir: TreeDir = buildTree(DEFAULT_GROUP_ID, { vis: visibilityFor('admin') }).root;
  for (const segment of folder.split('/')) {
    const next = dir.children.find(
      (c): c is TreeDir => c.kind === 'dir' && c.name === segment,
    );
    if (!next) throw new Error(`no folder ${folder}`);
    dir = next;
  }
  return dir.children.map((c) => (c.kind === 'file' ? c.title || c.name : `${c.name}/`));
}

beforeAll(() => setupTestDb());
afterAll(() => teardownTestDb());
beforeEach(() => {
  getDb().query('DELETE FROM notes WHERE group_id = ?').run(DEFAULT_GROUP_ID);
  getDb().query('DELETE FROM session_notes WHERE group_id = ?').run(DEFAULT_GROUP_ID);
});

describe('buildTree ordering', () => {
  it('should order files by title rather than filename', () => {
    seedNote('Lore/a.md', 'Zephyr');
    seedNote('Lore/b.md', 'Amber');

    expect(labelsIn('Lore')).toEqual(['Amber', 'Zephyr']);
  });

  it('should move a note when its title changes and its path does not', () => {
    seedNote('Lore/untitled.md', 'Untitled');
    seedNote('Lore/dragon.md', 'Dragon');
    expect(labelsIn('Lore')).toEqual(['Dragon', 'Untitled']);

    retitle('Lore/untitled.md', 'Aboleth');

    expect(labelsIn('Lore')).toEqual(['Aboleth', 'Dragon']);
  });

  it('should compare numbers in titles numerically', () => {
    seedNote('Lore/a.md', 'Chapter 10');
    seedNote('Lore/b.md', 'Chapter 9');
    seedNote('Lore/c.md', 'Chapter 1');

    expect(labelsIn('Lore')).toEqual(['Chapter 1', 'Chapter 9', 'Chapter 10']);
  });

  it('should keep folders ahead of files', () => {
    seedNote('Lore/Aardvark.md', 'Aardvark');
    seedNote('Lore/Zoo/Keeper.md', 'Keeper');

    expect(labelsIn('Lore')).toEqual(['Zoo/', 'Aardvark']);
  });

});

describe('buildTree session ordering', () => {
  it('should order a log by the numbers in its titles, not by date', () => {
    seedSession('Log/c.md', 'Episode 10', { date: '2026-01-01' });
    seedSession('Log/a.md', 'Episode 2', { date: '2026-03-01' });
    seedSession('Log/b.md', 'Episode 1', {});

    expect(labelsIn('Log')).toEqual(['Episode 1', 'Episode 2', 'Episode 10']);
  });

  it('should keep a dragged order and put Sessions that were never dragged after it', () => {
    seedSession('Log/1.md', 'Episode 1', {});
    seedSession('Log/2.md', 'Episode 2', {});
    seedSession('Log/3.md', 'Episode 3', {});
    seedSession('Log/4.md', 'Episode 4', {});
    const place = getDb().query('UPDATE session_notes SET sort_order = ? WHERE note_path = ?');
    place.run(100, 'Log/3.md');
    place.run(200, 'Log/1.md');

    expect(labelsIn('Log')).toEqual(['Episode 3', 'Episode 1', 'Episode 2', 'Episode 4']);
  });

  it('should show a new drag without waiting for a note edit', () => {
    seedSession('Log/1.md', 'Episode 1', {});
    seedSession('Log/2.md', 'Episode 2', {});
    expect(labelsIn('Log')).toEqual(['Episode 1', 'Episode 2']);

    getDb().query('UPDATE session_notes SET sort_order = 100 WHERE note_path = ?').run('Log/2.md');

    expect(labelsIn('Log')).toEqual(['Episode 2', 'Episode 1']);
  });
});
