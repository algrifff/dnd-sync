// POST /api/sessions/create — seed a new session note.
//
// Body: { campaignSlug, date, title?, sessionNumber? }
//
// Without a title the Session is named after the campaign's last one
// ("Episode 25 — The Maze" → "Episode 26") and filed at
// Campaigns/<folder>/Adventure Log/<title-slug>.md with frontmatter:
//
//   kind: session
//   template: session
//   campaigns: [<slug>]
//   sheet: { date, session_number, title?, ...template defaults }
//
// It lands at the bottom of the Adventure Log. Any member of the World
// can open a Session, Players included.

import { z } from 'zod';
import type { NextRequest } from 'next/server';
import { requireSession } from '@/lib/session';
import { verifyCsrf } from '@/lib/csrf';
import { getDb } from '@/lib/db';
import { logAudit } from '@/lib/audit';
import { createNote } from '@/lib/create-note';
import { nextSession, placeSessionLast } from '@/lib/sessions';
import { nextSessionName } from '@/lib/session-order';
import { loadNote, visibilityFor } from '@/lib/notes';
import { slugify } from '@/lib/slugify';

export const dynamic = 'force-dynamic';

const Body = z.object({
  campaignSlug: z.string().min(1).max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
  title: z.string().min(1).max(200).optional(),
  sessionNumber: z.number().int().min(1).max(9999).optional(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const session = requireSession(req);
  if (session instanceof Response) return session;
  const csrf = verifyCsrf(req, session);
  if (csrf) return csrf;

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (err) {
    return json(
      { error: 'invalid_body', detail: err instanceof Error ? err.message : 'bad' },
      400,
    );
  }

  const db = getDb();
  const campaign = db
    .query<{ folder_path: string }, [string, string]>(
      'SELECT folder_path FROM campaigns WHERE group_id = ? AND slug = ?',
    )
    .get(session.currentGroupId, body.campaignSlug);
  if (!campaign) return json({ error: 'unknown_campaign' }, 404);

  // createNote runs synchronously through deriveAllIndexes, so on the
  // single server process no other create can read session_notes between
  // this number and the row that records it.
  let next = nextSession({
    groupId: session.currentGroupId,
    campaignSlug: body.campaignSlug,
    folderPath: campaign.folder_path,
    vis: visibilityFor(session.role),
  });
  const pathFor = (title: string): string =>
    `${campaign.folder_path}/Adventure Log/${slugify(title) || body.date}.md`;
  // The next title only counts Sessions the caller can see, so a GM's
  // Secret "Episode 26" can already hold its path. A name we picked moves
  // on to the next free number instead of a 409 naming the hidden note.
  if (!body.title) {
    while (loadNote(session.currentGroupId, pathFor(next.title))) {
      next = nextSessionName([next.title], next.number + 1);
    }
  }
  const sessionNumber = body.sessionNumber ?? next.number;
  const titleText = body.title ?? next.title;
  const path = pathFor(titleText);

  // The caller's picks win over the template defaults.
  const sheet: Record<string, unknown> = { date: body.date, session_number: sessionNumber };
  if (body.title) sheet.title = body.title;

  // A lost creation race (a rapid double-click on "New session") is the
  // same 409 as a taken path.
  const created = await createNote(session.currentGroupId, {
    userId: session.userId,
    path,
    kind: 'session',
    title: titleText,
    sheet,
    frontmatter: { campaigns: [body.campaignSlug] },
  });
  if (created.status === 'exists') return json({ error: 'exists', path }, 409);
  placeSessionLast(session.currentGroupId, path);

  logAudit({
    action: 'note.create',
    actorId: session.userId,
    groupId: session.currentGroupId,
    target: path,
    details: { kind: 'session', campaign: body.campaignSlug, date: body.date },
  });

  return json({ ok: true, path }, 201);
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
