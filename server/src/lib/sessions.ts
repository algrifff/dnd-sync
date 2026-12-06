// Session index derivation.
//
// A session note is any note whose frontmatter declares
// `kind: session`. The sessions table mirrors a subset of the
// session sheet (date / number / title / attendees) so /sessions
// can show a chronological list per campaign without scanning
// every note's JSON.
//
// Derivation mirrors the character pipeline (lib/characters.ts):
// on every note save we upsert or delete the row based on
// frontmatter. Campaign slug is inferred from the note's path when
// not explicit in frontmatter.

import { getDb } from './db';
import { hiddenNotesSql, type Visibility } from './notes';
import { compareOrdered, nextSessionName } from './session-order';
import { slugify } from './slugify';

export type SessionStatus = 'open' | 'closed';

export function getSessionStatus(groupId: string, notePath: string): SessionStatus {
  const row = getDb()
    .query<{ status: string }, [string, string]>(
      `SELECT status FROM session_notes WHERE group_id=? AND note_path=?`,
    )
    .get(groupId, notePath);
  return row?.status === 'closed' ? 'closed' : 'open';
}

/** The pending Wrap-up proposal stored for a Session, as raw JSON
 *  text. `lib/wrap-up.ts` owns its shape. */
export function readPendingWrapUpJson(groupId: string, notePath: string): string | null {
  const row = getDb()
    .query<{ wrap_up_json: string | null }, [string, string]>(
      `SELECT wrap_up_json FROM session_notes WHERE group_id=? AND note_path=?`,
    )
    .get(groupId, notePath);
  return row?.wrap_up_json ?? null;
}

export function writePendingWrapUpJson(
  groupId: string,
  notePath: string,
  json: string | null,
): void {
  getDb()
    .query(
      `INSERT INTO session_notes (group_id, note_path, updated_at, wrap_up_json)
       VALUES (?, ?, ?, ?)
       ON CONFLICT (group_id, note_path) DO UPDATE SET wrap_up_json = excluded.wrap_up_json`,
    )
    .run(groupId, notePath, Date.now(), json);
}

/** Marks the Session Closed and drops any pending proposal. Closing an
 *  already Closed Session only refreshes closed_at / closed_by. The row
 *  write only: callers go through lib/wrap-up.ts (`endSession`,
 *  `applyWrapUp`), which checks the Session is visible first. */
export function closeSession(groupId: string, notePath: string, closedBy: string): void {
  const now = Date.now();
  getDb()
    .query(
      `INSERT INTO session_notes (group_id, note_path, updated_at, status, closed_at, closed_by, wrap_up_json)
       VALUES (?, ?, ?, 'closed', ?, ?, NULL)
       ON CONFLICT (group_id, note_path)
       DO UPDATE SET status='closed', closed_at=excluded.closed_at,
                     closed_by=excluded.closed_by, wrap_up_json=NULL`,
    )
    .run(groupId, notePath, now, now, closedBy);
}

export function deriveSessionFromFrontmatter(opts: {
  groupId: string;
  notePath: string;
  frontmatterJson: string;
}): void {
  const db = getDb();
  let fm: Record<string, unknown>;
  try {
    fm = JSON.parse(opts.frontmatterJson) as Record<string, unknown>;
  } catch {
    fm = {};
  }
  // A folder's index.md is that folder's page, never a Session.
  if (fm.kind !== 'session' || /(^|\/)index\.md$/i.test(opts.notePath)) {
    db.query(
      'DELETE FROM session_notes WHERE group_id = ? AND note_path = ?',
    ).run(opts.groupId, opts.notePath);
    return;
  }

  const sheet =
    fm.sheet && typeof fm.sheet === 'object'
      ? (fm.sheet as Record<string, unknown>)
      : {};
  const campaignSlug = resolveCampaignSlug(fm, opts.notePath);
  const sessionDate = strOrNull(sheet.date);
  const sessionNumber = intOrNull(sheet.session_number);
  const title = strOrNull(sheet.title);
  const attendees = Array.isArray(sheet.attendees)
    ? sheet.attendees.filter((v): v is string => typeof v === 'string')
    : [];

  db.query(
    `INSERT INTO session_notes
       (group_id, note_path, campaign_slug, session_date, session_number,
        title, attendees_json, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (group_id, note_path) DO UPDATE SET
       campaign_slug  = excluded.campaign_slug,
       session_date   = excluded.session_date,
       session_number = excluded.session_number,
       title          = excluded.title,
       attendees_json = excluded.attendees_json,
       updated_at     = excluded.updated_at`,
  ).run(
    opts.groupId,
    opts.notePath,
    campaignSlug,
    sessionDate,
    sessionNumber,
    title,
    JSON.stringify(attendees),
    Date.now(),
  );
}

/** One past the highest Session # in a campaign, among the Sessions the
 *  caller can see. Older Sessions may carry no number, so the count is a
 *  floor: five unnumbered Sessions make the next one 6, not 1.
 *
 *  Hidden Sessions are left out on purpose: counting them would let a
 *  Player infer Secret Sessions from the number on their own. The cost
 *  is that a Player's Session can share a number with a hidden one.
 *
 *  A Session belongs to the campaign by slug or by living under its
 *  folder: imported notes often name the campaign in `campaigns:` by
 *  display name, which slugifies to something other than the slug. */
export function nextSessionNumber(opts: {
  groupId: string;
  campaignSlug: string;
  folderPath: string;
  vis: Visibility;
}): number {
  const underFolder = `${escapeLike(opts.folderPath)}/%`;
  const row = getDb()
    .query<{ n: number }, [string, string, string]>(
      `SELECT MAX(COALESCE(MAX(s.session_number), 0), COUNT(*)) AS n
         FROM session_notes s
         JOIN notes n ON n.group_id = s.group_id AND n.path = s.note_path
        WHERE s.group_id = ?
          AND (s.campaign_slug = ? OR s.note_path LIKE ? ESCAPE '\\')
          ${hiddenNotesSql('n', opts.vis)}`,
    )
    .get(opts.groupId, opts.campaignSlug, underFolder);
  return (row?.n ?? 0) + 1;
}

/** Title and number for the next Session in a campaign: one past the
 *  highest-numbered title the caller can see, in that title's style
 *  ("Episode 25 — The Maze" → "Episode 26"), never below
 *  `nextSessionNumber`. */
export function nextSession(opts: {
  groupId: string;
  campaignSlug: string;
  folderPath: string;
  vis: Visibility;
}): { title: string; number: number } {
  const underFolder = `${escapeLike(opts.folderPath)}/%`;
  const titles = getDb()
    .query<{ title: string }, [string, string, string]>(
      `SELECT n.title FROM session_notes s
         JOIN notes n ON n.group_id = s.group_id AND n.path = s.note_path
        WHERE s.group_id = ?
          AND (s.campaign_slug = ? OR s.note_path LIKE ? ESCAPE '\\')
          ${hiddenNotesSql('n', opts.vis)}`,
    )
    .all(opts.groupId, opts.campaignSlug, underFolder)
    .map((r) => r.title);
  return nextSessionName(titles, nextSessionNumber(opts));
}

type LogEntry = { path: string; sortOrder: number | null };

/** The Sessions directly inside `folder`, in sidebar order. Hidden ones
 *  are included: positions are shared by everyone in the World. */
function listLog(groupId: string, folder: string): LogEntry[] {
  const prefix = escapeLike(folder);
  return getDb()
    .query<{ path: string; title: string; sort_order: number | null }, [string, string, string]>(
      `SELECT n.path, n.title, s.sort_order FROM session_notes s
         JOIN notes n ON n.group_id = s.group_id AND n.path = s.note_path
        WHERE s.group_id = ?
          AND s.note_path LIKE ? ESCAPE '\\' AND s.note_path NOT LIKE ? ESCAPE '\\'`,
    )
    .all(groupId, `${prefix}/%`, `${prefix}/%/%`)
    .map((r) => {
      const name = r.path.slice(folder.length + 1);
      return { path: r.path, sortOrder: r.sort_order, ordered: { sortOrder: r.sort_order, label: r.title || name, name } };
    })
    .sort((a, b) => compareOrdered(a.ordered, b.ordered))
    .map(({ path, sortOrder }) => ({ path, sortOrder }));
}

/** Moves the Session at `path` to just above `beforePath` in its own
 *  Adventure Log (`null` = the bottom), and pins the whole log to that
 *  order. False when either Session is not in that log. */
export function moveSessionBefore(groupId: string, path: string, beforePath: string | null): boolean {
  const folder = parentFolder(path);
  const db = getDb();
  let moved = false;
  db.transaction(() => {
    const log = listLog(groupId, folder);
    if (!log.some((e) => e.path === path)) return;
    const rest = log.filter((e) => e.path !== path);
    const at = beforePath === null ? rest.length : rest.findIndex((e) => e.path === beforePath);
    if (at < 0) return;
    rest.splice(at, 0, { path, sortOrder: null });
    const update = db.query('UPDATE session_notes SET sort_order = ? WHERE group_id = ? AND note_path = ?');
    rest.forEach((e, i) => update.run((i + 1) * 100, groupId, e.path));
    moved = true;
  })();
  return moved;
}

/** A new Session lands at the bottom of its log. Only a log someone has
 *  reordered needs a position for that; elsewhere the next number in the
 *  title already sorts last. */
export function placeSessionLast(groupId: string, path: string): void {
  const log = listLog(groupId, parentFolder(path));
  const last = Math.max(...log.filter((e) => e.path !== path).map((e) => e.sortOrder ?? -Infinity));
  if (last === -Infinity) return;
  getDb()
    .query('UPDATE session_notes SET sort_order = ? WHERE group_id = ? AND note_path = ?')
    .run(last + 100, groupId, path);
}

// ── Helpers ────────────────────────────────────────────────────────────

function parentFolder(path: string): string {
  return path.slice(0, path.lastIndexOf('/'));
}

function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export function resolveCampaignSlug(
  fm: Record<string, unknown>,
  notePath: string,
): string | null {
  if (Array.isArray(fm.campaigns)) {
    const first = fm.campaigns.find((c): c is string => typeof c === 'string');
    if (first) return slugify(first);
  }
  const m = /^(?:[^/]+\/)?Campaigns\/([^/]+)(?:\/|$)/i.exec(notePath);
  return m ? slugify(m[1]!) : null;
}

function strOrNull(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
}

function intOrNull(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.trunc(v);
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return Math.trunc(n);
  }
  return null;
}
