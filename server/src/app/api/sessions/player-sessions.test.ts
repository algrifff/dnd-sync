import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { canEditDoc } from '@/lib/note-permissions';
import { getDb } from '@/lib/db';
import { deriveAllIndexes } from '@/lib/derive-indexes';
import { visibilityFor } from '@/lib/notes';
import { getSessionStatus } from '@/lib/sessions';
import { buildTree, type TreeDir, type TreeFile } from '@/lib/tree';
import { slugify } from '@/lib/slugify';
import { setupTestDb, teardownTestDb } from '@/lib/test-utils';
import { createUser, DEFAULT_GROUP_ID } from '@/lib/users';
import { buildSessionCookies, createSession, type Session } from '@/lib/session';
import { POST as createSessionNote } from './create/route';
import { POST as markClosed } from './mark-closed/route';
import { POST as reorderSession } from './reorder/route';

let gm: Session;
let player: Session;
let otherPlayer: Session;

async function sessionFor(username: string, role: 'editor' | 'viewer'): Promise<Session> {
  const user = await createUser({
    username,
    displayName: username,
    password: 'correct-horse-battery',
    role,
  });
  return createSession({ userId: user.id, groupId: DEFAULT_GROUP_ID, userAgent: null, ip: null });
}

function post(url: string, as: Session, body: unknown): NextRequest {
  const cookie = buildSessionCookies(as)
    .map((c) => `${c.name}=${c.value}`)
    .join('; ');
  return new Request(url, {
    method: 'POST',
    headers: { cookie, 'x-csrf-token': as.csrfToken, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

function seedNote(
  path: string,
  createdBy: string,
  frontmatter: Record<string, unknown>,
  hidden: { dmOnly?: boolean; gmOnly?: boolean } = {},
): void {
  const now = Date.now();
  getDb()
    .query(
      `INSERT INTO notes (id, group_id, path, title, content_json, content_text,
                          content_md, yjs_state, frontmatter_json, byte_size,
                          updated_at, updated_by, created_at, created_by, dm_only, gm_only)
       VALUES (?, ?, ?, ?, '{"type":"doc","content":[]}', '', '', NULL, ?, 0, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      randomUUID(),
      DEFAULT_GROUP_ID,
      path,
      path,
      JSON.stringify(frontmatter),
      now,
      createdBy,
      now,
      createdBy,
      hidden.dmOnly ? 1 : 0,
      hidden.gmOnly ? 1 : 0,
    );
}

beforeAll(async () => {
  setupTestDb();
  gm = await sessionFor('cogm', 'editor');
  player = await sessionFor('player-one', 'viewer');
  otherPlayer = await sessionFor('player-two', 'viewer');
  getDb()
    .query('INSERT INTO campaigns (group_id, slug, name, folder_path, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(DEFAULT_GROUP_ID, 'ashfall', 'Ashfall', 'Campaigns/Ashfall', Date.now());
});
afterAll(() => teardownTestDb());

describe('Players run Sessions', () => {
  it('a Player opens a Session another Player can co-write and close', async () => {
    const created = await createSessionNote(
      post('http://localhost/api/sessions/create', player, {
        campaignSlug: 'ashfall',
        date: '2026-10-11',
        title: 'The Mill',
      }),
    );
    expect(created.status).toBe(201);
    const { path } = (await created.json()) as { path: string };

    expect(canEditDoc(path, otherPlayer)).toBe(true);

    const closed = await markClosed(
      post('http://localhost/api/sessions/mark-closed', otherPlayer, { sessionPath: path }),
    );
    expect(closed.status).toBe(200);
    expect(getSessionStatus(DEFAULT_GROUP_ID, path)).toBe('closed');
  });

  it('names an untitled Session "Session <N>" and counts up per campaign', async () => {
    getDb()
      .query('INSERT INTO campaigns (group_id, slug, name, folder_path, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(DEFAULT_GROUP_ID, 'brindle', 'Brindle', 'Campaigns/Brindle', Date.now());

    const titles: string[] = [];
    for (const date of ['2026-10-01', '2026-10-08']) {
      const res = await createSessionNote(
        post('http://localhost/api/sessions/create', player, { campaignSlug: 'brindle', date }),
      );
      expect(res.status).toBe(201);
      const { path } = (await res.json()) as { path: string };
      titles.push(
        getDb()
          .query<{ title: string }, [string, string]>(
            'SELECT title FROM notes WHERE group_id = ? AND path = ?',
          )
          .get(DEFAULT_GROUP_ID, path)!.title,
      );
    }

    expect(titles).toEqual([
      'Session 1',
      'Session 2',
    ]);
  });

  it('counts an imported Session filed under the campaign folder by display name', async () => {
    getDb()
      .query('INSERT INTO campaigns (group_id, slug, name, folder_path, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(DEFAULT_GROUP_ID, 'cinder', 'Cinder', 'Campaigns/Cinder', Date.now());
    const imported = { kind: 'session', campaigns: ['Cinder Campaign'], sheet: { date: '2026-09-01' } };
    seedNote('Campaigns/Cinder/Adventure Log/imported.md', gm.userId, imported);
    deriveAllIndexes({
      groupId: DEFAULT_GROUP_ID,
      notePath: 'Campaigns/Cinder/Adventure Log/imported.md',
      frontmatterJson: JSON.stringify(imported),
    });

    const res = await createSessionNote(
      post('http://localhost/api/sessions/create', player, { campaignSlug: 'cinder', date: '2026-10-01' }),
    );
    const { path } = (await res.json()) as { path: string };

    expect(
      getDb()
        .query<{ title: string }, [string, string]>('SELECT title FROM notes WHERE group_id = ? AND path = ?')
        .get(DEFAULT_GROUP_ID, path)!.title,
    ).toBe('Session 2');
  });

  it("a Player still cannot edit another member's non-session Note", () => {
    seedNote('Campaigns/Ashfall/People/Innkeeper.md', gm.userId, { kind: 'person' });

    expect(canEditDoc('Campaigns/Ashfall/People/Innkeeper.md', player)).toBe(false);
  });

  it('closing a Secret or Private Session 404s for a Player and leaves it open', async () => {
    seedNote('Campaigns/Ashfall/Adventure Log/secret.md', gm.userId, { kind: 'session' }, { dmOnly: true });
    seedNote('Campaigns/Ashfall/Adventure Log/private.md', gm.userId, { kind: 'session' }, { gmOnly: true });

    for (const sessionPath of [
      'Campaigns/Ashfall/Adventure Log/secret.md',
      'Campaigns/Ashfall/Adventure Log/private.md',
    ]) {
      const res = await markClosed(
        post('http://localhost/api/sessions/mark-closed', player, { sessionPath }),
      );
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'not_found' });
      expect(getSessionStatus(DEFAULT_GROUP_ID, sessionPath)).toBe('open');
    }
  });

  it('closing a Secret Session still works for a Co-GM', async () => {
    seedNote('Campaigns/Ashfall/Adventure Log/gm-secret.md', gm.userId, { kind: 'session' }, { dmOnly: true });

    const res = await markClosed(
      post('http://localhost/api/sessions/mark-closed', gm, {
        sessionPath: 'Campaigns/Ashfall/Adventure Log/gm-secret.md',
      }),
    );

    expect(res.status).toBe(200);
  });
});

describe('the Adventure Log order', () => {
  const LOG = 'Campaigns/Dunmere/Adventure Log';

  function seedLogSession(name: string): void {
    const fm = { kind: 'session', campaigns: ['dunmere'] };
    seedNote(`${LOG}/${name}.md`, gm.userId, fm);
    getDb().query('UPDATE notes SET title = ? WHERE path = ?').run(name, `${LOG}/${name}.md`);
    deriveAllIndexes({ groupId: DEFAULT_GROUP_ID, notePath: `${LOG}/${name}.md`, frontmatterJson: JSON.stringify(fm) });
  }

  function logFiles(): TreeFile[] {
    let dir: TreeDir = buildTree(DEFAULT_GROUP_ID, { vis: visibilityFor('admin') }).root;
    for (const name of ['Campaigns', 'Dunmere', 'Adventure Log']) {
      dir = dir.children.find((c): c is TreeDir => c.kind === 'dir' && c.name === name)!;
    }
    return dir.children.filter((c): c is TreeFile => c.kind === 'file' && c.name !== 'index.md');
  }

  function titles(): string[] {
    return logFiles().map((f) => f.title);
  }

  async function reorder(as: Session, name: string, before: string | null): Promise<Response> {
    return reorderSession(
      post('http://localhost/api/sessions/reorder', as, {
        path: `${LOG}/${name}.md`,
        beforePath: before && `${LOG}/${before}.md`,
      }),
    );
  }

  beforeAll(() => {
    getDb()
      .query('INSERT INTO campaigns (group_id, slug, name, folder_path, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(DEFAULT_GROUP_ID, 'dunmere', 'Dunmere', 'Campaigns/Dunmere', Date.now());
    for (const n of ['Episode 1 — Arrival', 'Episode 2 — The Mill', 'Episode 10 — Ashes']) seedLogSession(n);
  });

  it('lets a GM drag a Session, and a new Session continues the numbering at the bottom', async () => {
    expect(titles()).toEqual(['Episode 1 — Arrival', 'Episode 2 — The Mill', 'Episode 10 — Ashes']);

    expect((await reorder(gm, 'Episode 10 — Ashes', 'Episode 1 — Arrival')).status).toBe(200);
    expect(titles()).toEqual(['Episode 10 — Ashes', 'Episode 1 — Arrival', 'Episode 2 — The Mill']);

    const res = await createSessionNote(
      post('http://localhost/api/sessions/create', player, { campaignSlug: 'dunmere', date: '2026-12-06' }),
    );
    expect(res.status).toBe(201);
    expect(titles()).toEqual(['Episode 10 — Ashes', 'Episode 1 — Arrival', 'Episode 2 — The Mill', 'Episode 11']);
  });

  it('shows every later drag too, not just the first', async () => {
    const order = titles();
    const paths = logFiles().map((f) => f.path);

    const res = await reorderSession(
      post('http://localhost/api/sessions/reorder', gm, { path: paths.at(-1), beforePath: paths[0] }),
    );

    expect(res.status).toBe(200);
    expect(titles()).toEqual([order.at(-1)!, ...order.slice(0, -1)]);
  });

  it('does not let a Player reorder the log', async () => {
    const before = titles();

    expect((await reorder(player, 'Episode 2 — The Mill', null)).status).toBe(403);
    expect(titles()).toEqual(before);
  });

  it('404s a Session that is not in the same log', async () => {
    seedNote('Campaigns/Dunmere/Places/Mill.md', gm.userId, { kind: 'location' });

    const res = await reorderSession(
      post('http://localhost/api/sessions/reorder', gm, {
        path: `${LOG}/Episode 1 — Arrival.md`,
        beforePath: 'Campaigns/Dunmere/Places/Mill.md',
      }),
    );

    expect(res.status).toBe(404);
  });

  it('drops a Session above a recap onto the Session after it, here the bottom', async () => {
    seedNote(`${LOG}/Recap.md`, gm.userId, { kind: 'note' });
    const [first, ...others] = logFiles().filter((f) => f.name !== 'Recap.md');

    const res = await reorderSession(
      post('http://localhost/api/sessions/reorder', gm, { path: first!.path, beforePath: `${LOG}/Recap.md` }),
    );

    expect(res.status).toBe(200);
    expect(titles()).toEqual([...others.map((f) => f.title), first!.title, `${LOG}/Recap.md`]);
  });

  it("skips a number a GM's Secret Session already holds instead of a 409", async () => {
    // The log the Player can see ends at Episode 11, so they would get 12.
    seedNote(`${LOG}/${slugify('Episode 12')}.md`, gm.userId, { kind: 'session' }, { dmOnly: true });

    const res = await createSessionNote(
      post('http://localhost/api/sessions/create', player, { campaignSlug: 'dunmere', date: '2026-12-13' }),
    );

    expect(res.status).toBe(201);
    const { path } = (await res.json()) as { path: string };
    expect(path).toBe(`${LOG}/${slugify('Episode 13')}.md`);
  });
});
