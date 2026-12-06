// POST /api/sessions/reorder — drag a Session within its Adventure Log.
//
// Body: { path, beforePath } — beforePath is the Session it should sit
// above, or null for the bottom. Both must be Sessions in the same log.
// Once a log is dragged, its order is pinned for everyone in the World.

import { z } from 'zod';
import type { NextRequest } from 'next/server';
import { requireSession } from '@/lib/session';
import { verifyCsrf } from '@/lib/csrf';
import { logAudit } from '@/lib/audit';
import { isNoteVisible } from '@/lib/notes';
import { moveSessionBefore } from '@/lib/sessions';

export const dynamic = 'force-dynamic';

const Body = z.object({
  path: z.string().min(1).max(1024),
  beforePath: z.string().min(1).max(1024).nullable(),
});

export async function POST(req: NextRequest): Promise<Response> {
  const session = requireSession(req);
  if (session instanceof Response) return session;
  if (session.role === 'viewer') {
    return json({ error: 'forbidden', reason: 'players cannot reorder the Adventure Log' }, 403);
  }
  const csrf = verifyCsrf(req, session);
  if (csrf) return csrf;

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch (err) {
    return json({ error: 'invalid_body', reason: err instanceof Error ? err.message : 'bad' }, 400);
  }

  const { path, beforePath } = body;
  const groupId = session.currentGroupId;
  const visible = (p: string): boolean => isNoteVisible(groupId, session.role, p);
  if (!visible(path) || (beforePath !== null && !visible(beforePath))) {
    return json({ error: 'not_found' }, 404);
  }
  if (path === beforePath) return json({ ok: true });
  if (!moveSessionBefore(groupId, path, beforePath)) return json({ error: 'not_found' }, 404);

  logAudit({
    action: 'session.reorder',
    actorId: session.userId,
    groupId,
    target: path,
    details: { beforePath },
  });

  return json({ ok: true });
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
