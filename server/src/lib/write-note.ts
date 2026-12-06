// Write one imported note (and its link/tag rows) to the database, plus
// the content-addressed asset write the import pipelines share.
//
// writeNote runs the same Markdown → ProseMirror ingest a live save does,
// then commits the note row, its links and its tags atomically, so one
// bad note never leaves a half-written batch. Structured-note derivation
// (characters, sessions, campaigns) runs afterwards, best-effort.

import { randomUUID, createHash } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
import { prosemirrorJSONToYDoc } from 'y-prosemirror';
import * as Y from 'yjs';
import YAML from 'yaml';
import { getDb } from './db';
import { hiddenNotesSql, visibilityForMember } from './notes';
import {
  assetPath,
  isSupportedMime,
  sniffMime,
  type AssetRow,
} from './assets';
import type { ImportJob } from './imports';
import { deriveAllIndexes } from './derive-indexes';
import { getPmSchema } from './pm-schema';
import { ingestMarkdown, type IngestContext, type NoteIngest } from './md-to-pm';
import { pmToMarkdown } from './pm-to-md';

// ── Persistence ────────────────────────────────────────────────────────

export type WriteOpts = {
  groupId: string;
  userId: string;
  path: string;
  markdown: string;
  frontmatter: Record<string, unknown>;
  isUpdate: boolean;
  noteId?: string | undefined;
  /** Display title, when it should not be derived from the first
   *  heading or the filename. */
  title?: string | undefined;
  /** Optional title→path overrides for the wikilink resolver. Used by
   *  bulk-import scripts to bridge cases like `[[The Dancing Demon]]`
   *  → `Campaigns/one-shot-the-dancing-demon/index.md` where basename
   *  match alone can't reach the canonical path. */
  aliasMap?: ReadonlyMap<string, string>;
};

export function writeNote(opts: WriteOpts): void {
  const db = getDb();

  // Run md-to-pm so we generate the same contentJson + wikilinks /
  // tags index that a live save would. The context here intentionally
  // carries no allPaths — we haven't committed the full drop yet, so
  // everything resolves either against the vault (existing notes)
  // or as an orphan wikilink. The vault-wide resolver runs on
  // subsequent saves anyway.
  const vaultPaths = db
    .query<{ path: string }, [string]>(
      `SELECT path FROM notes n WHERE n.group_id = ?${hiddenNotesSql('n', visibilityForMember(opts.groupId, opts.userId))}`, // the writer must not resolve a link to a path they cannot see
    )
    .all(opts.groupId)
    .map((r) => r.path);
  const assetsByName = new Map<string, { id: string; mime: string }>();
  for (const a of db
    .query<AssetRow, [string]>(
      'SELECT * FROM assets WHERE group_id = ?',
    )
    .all(opts.groupId)) {
    assetsByName.set(a.original_name, { id: a.id, mime: a.mime });
    assetsByName.set(a.original_name.toLowerCase(), { id: a.id, mime: a.mime });
  }

  const ctx: IngestContext = {
    allPaths: new Set(vaultPaths),
    aliasMap: opts.aliasMap ?? new Map(),
    assetsByName,
  };

  // Re-attach the frontmatter for ingestMarkdown to read — it
  // expects a raw file string with `---\n…\n---\n<body>`.
  const fullRaw = composeMarkdown(opts.frontmatter, stripFrontmatter(opts.markdown));
  const ingest: NoteIngest = ingestMarkdown(opts.path, fullRaw, ctx);
  if (opts.title) ingest.title = opts.title;

  const schema = getPmSchema();
  const ydoc = prosemirrorJSONToYDoc(
    schema,
    ingest.contentJson as object,
    'default',
  );
  ydoc.getText('title').insert(0, ingest.title);
  const yjsState = Y.encodeStateAsUpdate(ydoc);
  const contentMd = pmToMarkdown(ingest.contentJson);

  const now = Date.now();

  // The note row and its link/tag rows commit together, so a failure
  // part-way (a constraint, a bad link row) leaves neither a bare note
  // without its edges nor stale edges against a rewritten note. All the
  // CPU work above stays outside, so the write lock is held only for
  // these statements.
  db.transaction(() => {
    if (opts.isUpdate && opts.noteId) {
      db.query(
        `UPDATE notes SET title = ?, content_json = ?, content_text = ?,
                           content_md = ?, yjs_state = ?, frontmatter_json = ?,
                           byte_size = ?, updated_at = ?, updated_by = ?
           WHERE id = ?`,
      ).run(
        ingest.title,
        JSON.stringify(ingest.contentJson),
        ingest.contentText,
        contentMd,
        yjsState,
        JSON.stringify(ingest.frontmatter),
        contentMd.length,
        now,
        opts.userId,
        opts.noteId,
      );
    } else {
      const id = randomUUID();
      db.query(
        `INSERT INTO notes (id, group_id, path, title, content_json, content_text,
                            content_md, yjs_state, frontmatter_json, byte_size,
                            updated_at, updated_by, created_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        opts.groupId,
        opts.path,
        ingest.title,
        JSON.stringify(ingest.contentJson),
        ingest.contentText,
        contentMd,
        yjsState,
        JSON.stringify(ingest.frontmatter),
        contentMd.length,
        now,
        opts.userId,
        now,
        opts.userId,
      );
    }

    // Replace denormalised tags + links.
    db.query('DELETE FROM note_links WHERE group_id = ? AND from_path = ?').run(
      opts.groupId,
      opts.path,
    );
    db.query('DELETE FROM tags WHERE group_id = ? AND path = ?').run(
      opts.groupId,
      opts.path,
    );
    const insertLink = db.query(
      'INSERT OR IGNORE INTO note_links (group_id, from_path, to_path) VALUES (?, ?, ?)',
    );
    for (const link of ingest.wikilinks) {
      if (link === opts.path) continue; // no self-loops
      insertLink.run(opts.groupId, opts.path, link);
    }
    const insertTag = db.query(
      'INSERT OR IGNORE INTO tags (group_id, path, tag) VALUES (?, ?, ?)',
    );
    for (const tag of ingest.tags) insertTag.run(opts.groupId, opts.path, tag);
  })();

  // Structured-note derivation + campaign auto-registration. Best-effort
  // and deliberately after the commit: a derive failure is logged, never
  // allowed to roll back the note.
  try {
    deriveAllIndexes({
      groupId: opts.groupId,
      notePath: opts.path,
      frontmatterJson: JSON.stringify(ingest.frontmatter),
    });
  } catch (err) {
    console.error('[import.apply] derive failed for', opts.path, err);
  }
}

/** Idempotent content-addressed asset write + row insert. `Canonical
 *  path` lands in the assets.original_path column so the by-path
 *  resolver can find it; the on-disk blob is deduped via sha256. */
export function commitAsset(
  job: ImportJob,
  data: Buffer,
  canonicalPath: string,
): void {
  const basename = canonicalPath.split('/').pop()!;
  const mime = sniffMime(data, basename);
  if (!isSupportedMime(mime)) {
    throw new Error(`unsupported mime ${mime}`);
  }
  const hash = createHash('sha256').update(data).digest('hex');
  const db = getDb();

  const existing = db
    .query<AssetRow, [string, string]>(
      'SELECT * FROM assets WHERE group_id = ? AND hash = ?',
    )
    .get(job.groupId, hash);
  if (existing) {
    // The asset already exists in this group — just reuse. Its
    // original_path may differ; the resolver falls back to basename
    // for new references.
    return;
  }

  const diskPath = assetPath(hash, mime);
  if (!existsSync(diskPath)) writeFileSync(diskPath, data);

  const id = randomUUID();
  const now = Date.now();
  db.query(
    `INSERT INTO assets
       (id, group_id, hash, mime, size, original_name, original_path,
        uploaded_by, uploaded_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    job.groupId,
    hash,
    mime,
    data.byteLength,
    basename,
    canonicalPath,
    job.createdBy,
    now,
  );
}

// ── Helpers ────────────────────────────────────────────────────────────

function splitFrontmatter(raw: string): { body: string } {
  if (!raw.startsWith('---\n') && !raw.startsWith('---\r\n')) {
    return { body: raw };
  }
  const end = raw.indexOf('\n---', 4);
  if (end === -1) return { body: raw };
  return { body: raw.slice(end + 4) };
}

function stripFrontmatter(raw: string): string {
  return splitFrontmatter(raw).body;
}

export function composeMarkdown(
  frontmatter: Record<string, unknown>,
  body: string,
): string {
  if (Object.keys(frontmatter).length === 0) return body.trimStart();
  const yaml = YAML.stringify(frontmatter).trimEnd();
  const trimmedBody = body.replace(/^\s+/, '');
  return `---\n${yaml}\n---\n\n${trimmedBody}`;
}
