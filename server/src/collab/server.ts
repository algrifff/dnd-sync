// Hocuspocus WebSocket server — handles live collaborative editing.
// Instantiated with `new Hocuspocus({...})` and mounted into the
// existing http server's upgrade path at /collab; we handle the
// WS handshake ourselves so session-cookie auth can run BEFORE
// hocuspocus loads the document.

import type { IncomingMessage } from 'node:http';
import type { WebSocket } from 'ws';
import type * as Y from 'yjs';
import { Hocuspocus } from '@hocuspocus/server';
import { Database } from '@hocuspocus/extension-database';
import { Logger } from '@hocuspocus/extension-logger';
import { getDb } from '@/lib/db';
import { readSessionFromIncoming } from '@/lib/session';
import { canEditDoc, isNonNoteDoc } from '@/lib/note-permissions';
import { isHiddenFrom, visibilityFor, type Visibility } from '@/lib/notes';
import { writeNoteState, deriveIndexesFor } from './derive';
import { captureServer } from '@/lib/analytics/capture';
import { EVENTS } from '@/lib/analytics/events';
import { graphStateDocName, parseDocName, qualifiedDocName } from '@/lib/collab-doc-name';

/** Per-connection bookkeeping so disconnect events can report a duration
 *  without hitting the DB. Keyed by `${socketId}::${documentName}`, not
 *  socketId alone: Hocuspocus 3 multiplexes documents over one socket and
 *  fires onAuthenticate/onDisconnect once per document. */
type ConnectionInfo = {
  userId: string;
  groupId: string;
  /** BARE note path (no group prefix) — for analytics only. */
  path: string;
  connectedAt: number;
  readOnly: boolean;
};
const connectionInfo = new Map<string, ConnectionInfo>();

function connectionKey(socketId: string, documentName: string): string {
  return `${socketId}::${documentName}`;
}

/** Throttle NOTE_EDITED events to once per note per 60s window. */
const lastEditCapture = new Map<string, number>();
const NOTE_EDIT_THROTTLE_MS = 60_000;

/** Hard cap on `lastEditCapture` so it cannot grow without bound. */
const LAST_EDIT_CAPTURE_MAX = 5_000;

/** True when a NOTE_EDITED capture is due for `key`, recording the
 *  decision. Sweeping stale entries cannot change behaviour: an entry older
 *  than the window answers "allowed", exactly like a missing one. */
function noteEditCaptureDue(key: string, now: number): boolean {
  if (now - (lastEditCapture.get(key) ?? 0) < NOTE_EDIT_THROTTLE_MS) return false;

  if (lastEditCapture.size >= LAST_EDIT_CAPTURE_MAX) {
    for (const [k, ts] of lastEditCapture) {
      if (now - ts >= NOTE_EDIT_THROTTLE_MS) lastEditCapture.delete(k);
    }
    if (lastEditCapture.size >= LAST_EDIT_CAPTURE_MAX) lastEditCapture.clear();
  }

  lastEditCapture.set(key, now);
  return true;
}

type AuthContext = {
  userId: string;
  username: string;
  displayName: string;
  accentColor: string;
  groupId: string;
};

function isAuthContext(x: unknown): x is AuthContext {
  return (
    typeof x === 'object' &&
    x !== null &&
    typeof (x as AuthContext).groupId === 'string' &&
    typeof (x as AuthContext).userId === 'string'
  );
}

// ── Document naming: `${groupId}:${path}` ──────────────────────────────
//
// Hocuspocus keys `documents` by name alone, so unqualified names would make
// two worlds sharing a path (`World Lore/index.md` exists in every group)
// collaborate on one Y.Doc. The prefix is only a key: the name comes from the
// CLIENT, so `onAuthenticate` asserting `parsed.groupId ===
// session.currentGroupId` is what makes it a tenant boundary.
// `qualifiedDocName` / `parseDocName` live in `@/lib/collab-doc-name` so
// browser clients build the same wire names.

/** Meta docs are graph-wide state (currently only groups). Bare path is
 *  `graph-groups:<groupId>`; the group id appears twice (also in the wire
 *  prefix) so storage hooks get a free consistency check. Non-null means the
 *  doc goes to the graph_groups table, not notes. */
function parseMetaDocName(
  documentName: string,
): { kind: 'groups'; groupId: string } | null {
  const m = documentName.match(/^graph-groups:(.+)$/);
  if (!m) return null;
  return { kind: 'groups', groupId: m[1]! };
}

/** Why `vis` hides the note at `path`, or null when it exists and is
 *  visible or does not exist yet (a new doc is created on connect). The
 *  Secret flag is reported first, so a viewer refused a note carrying
 *  both flags logs `dm_only_blocked`. Exported for tests. */
export function hiddenReason(
  groupId: string,
  path: string,
  vis: Visibility,
): 'gm_only_blocked' | 'dm_only_blocked' | null {
  const row = getDb()
    .query<{ dm_only: number; gm_only: number }, [string, string]>(
      'SELECT dm_only, gm_only FROM notes WHERE group_id = ? AND path = ?',
    )
    .get(groupId, path);
  if (!row || !isHiddenFrom(row, vis)) return null;
  return row.dm_only === 1 && vis.hideDmOnly ? 'dm_only_blocked' : 'gm_only_blocked';
}

/** The DB-writing half of the Hocuspocus `store()` hook for a real note
 *  document, extracted so tests can drive it without a WebSocket.
 *
 *  Everything, including `computeDerived`, sits inside the try/catch: a
 *  throw escaping here makes Hocuspocus skip clearing `runningExecutions`
 *  (pinning the doc loaded forever) and, because `run()` is called from a
 *  bare setTimeout, an unhandled rejection that kills the process. The CPU
 *  work must still run BEFORE the transaction opens so a long write lock
 *  doesn't stall route handlers on their own SQLite connection. */
export function storeNoteDocument(opts: {
  /** BARE note path, not the qualified wire name: derivation and the
   *  `WHERE path = ?` key off it. The group comes from the authenticated
   *  `context.groupId`. */
  path: string;
  state: Uint8Array;
  document: Y.Doc;
  context: { groupId: string; userId: string | null };
}): void {
  const { path, state, document, context } = opts;

  try {
    // yjs_state, derived caches and FTS triggers commit as one unit. Derivation
    // can throw on malformed input, so this must stay inside the try.
    writeNoteState({
      groupId: context.groupId,
      path,
      userId: context.userId,
      state,
      doc: document,
    });
  } catch (err) {
    // Atomic failure: nothing was written, the in-memory doc is untouched and
    // the next debounce retries. Loud on purpose: edits are not reaching disk.
    console.error(`[collab] store failed for ${context.groupId}:${path}:`, err);
    void captureServer({
      userId: context.userId,
      groupId: context.groupId,
      event: EVENTS.API_ERROR,
      // Bare path: groupId is already a field on the event.
      properties: { route: 'collab.store', documentName: path },
    });
    return;
  }

  // Index projection of frontmatter_json. Outside the transaction on purpose:
  // the store path never writes frontmatter_json, and the derive opens its own.
  deriveIndexesFor(context.groupId, path);

  // Signal graph clients to re-fetch (links may have changed), after the
  // commit. `documents` is keyed by the qualified name.
  try {
    const graphStateDoc = collabServer.documents.get(
      graphStateDocName(context.groupId),
    );
    if (graphStateDoc) {
      (graphStateDoc.getMap('meta') as Y.Map<number>).set(
        'graphDirty',
        Date.now(),
      );
    }
  } catch (err) {
    console.error(`[collab] graphDirty signal failed for ${path}:`, err);
  }

  // Key keeps the group: `path` is bare and repeats across worlds.
  if (noteEditCaptureDue(`${context.groupId}::${path}`, Date.now())) {
    void captureServer({
      userId: context.userId,
      groupId: context.groupId,
      event: EVENTS.NOTE_EDITED,
      properties: { documentName: path, byte_size: state.byteLength },
    });
  }
}

// Next.js route chunks and server.ts are separate webpack module graphs, so a
// module-scope `new Hocuspocus()` would build one instance per bundle and a
// route's copy would never see live documents. Pin it on globalThis. Dev:
// hot reload does not rebuild it; restart the server after hook changes.
const globalForCollab = globalThis as typeof globalThis & {
  __compendiumCollabServer?: Hocuspocus;
  __compendiumIssuedTokens?: WeakSet<ServerWriteToken>;
};

export const collabServer: Hocuspocus =
  globalForCollab.__compendiumCollabServer ??
  (globalForCollab.__compendiumCollabServer = new Hocuspocus({
  // Debounce disk writes (200 ms after the last edit, 1.5 s max); peer
  // broadcasts are unaffected.
  debounce: 200,
  maxDebounce: 1500,
  async onAuthenticate(data): Promise<AuthContext> {
    const session = readSessionFromIncoming({
      headers: { cookie: data.request.headers.cookie },
    });
    if (!session) {
      void captureServer({
        event: EVENTS.COLLAB_AUTH_REJECTED,
        properties: { reason: 'no_session', documentName: data.documentName },
      });
      throw new Error('Unauthorized');
    }

    // ── THE TENANT BOUNDARY ─────────────────────────────────────────
    // The document name is client-supplied and Hocuspocus keys `documents`
    // by it alone, so without this check an attacker could send
    // `<victim-group-uuid>:World Lore/index.md` and join the victim's Y.Doc.
    // A bare path (stale pre-deploy tab) is rejected too: any fallback to
    // bare names would keep the collision reachable.
    const parsed = parseDocName(data.documentName);
    if (!parsed || parsed.groupId !== session.currentGroupId) {
      void captureServer({
        userId: session.userId,
        groupId: session.currentGroupId,
        event: EVENTS.COLLAB_AUTH_REJECTED,
        // Raw wire name: the prefix actually sent is the useful signal.
        properties: { reason: 'group_mismatch', documentName: data.documentName },
      });
      throw new Error('Unauthorized');
    }
    // Below, `session.currentGroupId` is the group of record; use the bare path.
    const path = parsed.path;

    // Visibility gate: a note the caller can't see (a Secret Note for a
    // viewer, a Private Note for anyone but admin) gets no connection,
    // so no body, no live updates and no awareness.
    const hidden = isNonNoteDoc(path)
      ? null
      : hiddenReason(session.currentGroupId, path, visibilityFor(session.role));
    if (hidden) {
      void captureServer({
        userId: session.userId,
        groupId: session.currentGroupId,
        event: EVENTS.COLLAB_AUTH_REJECTED,
        properties: { reason: hidden, documentName: path },
      });
      throw new Error('Unauthorized');
    }

    // Read-only viewers still connect and receive updates but cannot broadcast
    // document updates. Awareness (cursors) is unaffected.
    const readOnly = !canEditDoc(path, session);
    if (readOnly) {
      data.connectionConfig.readOnly = true;
      void captureServer({
        userId: session.userId,
        groupId: session.currentGroupId,
        event: EVENTS.COLLAB_READONLY,
        properties: { documentName: path, role: session.role },
      });
    }

    // Keyed by socket AND document (see `connectionKey`).
    connectionInfo.set(connectionKey(data.socketId, data.documentName), {
      userId: session.userId,
      groupId: session.currentGroupId,
      path,
      connectedAt: Date.now(),
      readOnly,
    });

    return {
      userId: session.userId,
      username: session.username,
      displayName: session.displayName,
      accentColor: session.accentColor,
      groupId: session.currentGroupId,
    };
  },

  async onConnect(data): Promise<void> {
    const info = connectionInfo.get(connectionKey(data.socketId, data.documentName));
    if (!info) return;
    // `documents` is keyed by the qualified wire name; report the bare path.
    const doc = collabServer.documents.get(data.documentName);
    const peerCount = doc ? doc.getConnectionsCount() : 1;
    void captureServer({
      userId: info.userId,
      groupId: info.groupId,
      event: EVENTS.COLLAB_CONNECTED,
      properties: {
        documentName: info.path,
        peer_count: peerCount,
        is_ephemeral: isNonNoteDoc(info.path),
      },
    });
  },

  async onDisconnect(data): Promise<void> {
    const key = connectionKey(data.socketId, data.documentName);
    const info = connectionInfo.get(key);
    connectionInfo.delete(key);
    if (!info) return;
    void captureServer({
      userId: info.userId,
      groupId: info.groupId,
      event: EVENTS.COLLAB_DISCONNECTED,
      properties: {
        documentName: info.path,
        duration_ms: Date.now() - info.connectedAt,
        read_only: info.readOnly,
        remaining_peers: data.clientsCount,
      },
    });
  },

  extensions: [
    new Logger({
      onLoadDocument: false,
      onStoreDocument: false,
      onConnect: true,
      onDisconnect: true,
      onUpgrade: false,
    }),
    new Database({
      fetch: async ({ documentName, context }): Promise<Uint8Array | null> => {
        if (!isAuthContext(context)) return null;
        // Defence in depth: onAuthenticate already refused foreign prefixes.
        const parsed = parseDocName(documentName);
        if (!parsed || parsed.groupId !== context.groupId) return null;
        const path = parsed.path;
        // "."-prefixed paths are awareness-only channels with no backing row.
        if (path.startsWith('.')) return null;
        const meta = parseMetaDocName(path);
        if (meta) {
          if (meta.groupId !== context.groupId) return null;
          const row = getDb()
            .query<{ yjs_state: Uint8Array | null }, [string]>(
              'SELECT yjs_state FROM graph_groups WHERE group_id = ?',
            )
            .get(meta.groupId);
          return row?.yjs_state ? new Uint8Array(row.yjs_state) : null;
        }
        const row = getDb()
          .query<{ yjs_state: Uint8Array | null }, [string, string]>(
            'SELECT yjs_state FROM notes WHERE group_id = ? AND path = ?',
          )
          .get(context.groupId, path);
        if (!row?.yjs_state) return null;
        return new Uint8Array(row.yjs_state);
      },
      store: async ({ documentName, state, document, context }): Promise<void> => {
        if (!isAuthContext(context)) return;
        // Same re-assertion as `fetch`; here it also guards the write side.
        const parsed = parseDocName(documentName);
        if (!parsed || parsed.groupId !== context.groupId) return;
        const path = parsed.path;
        if (path.startsWith('.')) return;
        const meta = parseMetaDocName(path);
        if (meta) {
          if (meta.groupId !== context.groupId) return;
          getDb()
            .query(
              `INSERT INTO graph_groups (group_id, yjs_state, updated_at)
               VALUES (?, ?, ?)
               ON CONFLICT(group_id) DO UPDATE SET
                 yjs_state = excluded.yjs_state,
                 updated_at = excluded.updated_at`,
            )
            .run(meta.groupId, state, Date.now());
          return;
        }
        // Takes the BARE path.
        storeNoteDocument({
          path,
          state,
          document,
          context: { groupId: context.groupId, userId: context.userId },
        });
      },
    }),
  ],
}));

/** Hand an established WebSocket to hocuspocus. Called from the
 *  upgrade handler in server.ts after the ws handshake completes. */
export function handleCollabConnection(ws: WebSocket, req: IncomingMessage): void {
  // Hocuspocus types this against its own WebSocket shape; the ws package's
  // socket satisfies it at runtime.
  collabServer.handleConnection(ws as unknown as Parameters<typeof collabServer.handleConnection>[0], req);
}

// ── Server-side write coordination ─────────────────────────────────────
//
// Depends on internals of `@hocuspocus/server` (3.4.4); re-check on upgrade:
//   • `documents` is the loaded map, `loadingDocuments` the in-flight
//     `createDocument()` promises. `closeConnections(name)` iterates
//     `documents` only, so a mid-load doc is invisible to it.
//   • `Connection.close()` removes the connection synchronously, but the
//     store/unload runs behind `await hooks('onDisconnect')`, hence polling.
//   • That onClose flushes (`debouncer.executeNow`) if a store is pending,
//     else unloads without writing. Which branch runs is the difference
//     between clobbering the caller's write and discarding the stale doc.

/** Hocuspocus's debounce id for a document's pending `onStoreDocument`.
 *  Mirrors `Hocuspocus.storeDocumentHooks`. */
function storeDebounceId(documentName: string): string {
  return `onStoreDocument-${documentName}`;
}

/** Close event the client recognises as a server-initiated reset
 *  (`provider-cache.ts` checks `reason === 'Reset Connection'`). Copied from
 *  `@hocuspocus/common`, a transitive dependency we don't declare. */
const RESET_CONNECTION = { code: 4205, reason: 'Reset Connection' } as const;

/** Opaque capability handle issued by `closeDocumentForWrite()` and consumed
 *  by the matching `closeDocumentConnections()`. Validity is membership of
 *  `issuedTokens`; `documentName` is for logging and assertions. */
export type ServerWriteToken = {
  readonly documentName: string;
};

/** Tokens issued and not yet consumed or released.
 *
 *  `closeDocumentConnections(path, token)` takes the destructive path
 *  (discard the in-memory doc without storing) only when handed a live token
 *  issued for that same path; otherwise it evicts and lets Hocuspocus flush,
 *  which is right for callers that did not replace the body (discarding would
 *  throw away up to `maxDebounce` of real keystrokes) and wrong after a body
 *  write (the in-memory doc is stale).
 *
 *  Per-call tokens replace a per-path flag with a TTL, which leaked on early
 *  returns, mis-paired concurrent operations on one path, and expired inside
 *  long operations (import-apply's LLM merge). A WeakSet means an abandoned
 *  token cannot grow the structure. Pinned on globalThis for the same
 *  per-bundle reason as `collabServer`. */
const issuedTokens = (globalForCollab.__compendiumIssuedTokens ??=
  new WeakSet<ServerWriteToken>());

/** Poll budget for the pre-write drain and the post-write discard. */
const DRAIN_BUDGET_MS = 500;

function sleep(ms: number): Promise<void> {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/** Await `p`, but give up at `deadline`; true when `p` settled. Bounds the
 *  `loadingDocuments` await so a wedged load can't hang the caller. `p` keeps
 *  running; pass an already-`.catch()`-ed promise. */
async function settledByDeadline(p: Promise<unknown>, deadline: number): Promise<boolean> {
  const remaining = deadline - Date.now();
  if (remaining <= 0) return false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = Symbol('timeout');
  try {
    const outcome = await Promise.race([
      p,
      new Promise<symbol>((resolve) => {
        timer = setTimeout(() => resolve(timedOut), remaining);
      }),
    ]);
    return outcome !== timedOut;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Plain eviction: kick every client; Hocuspocus flushes any pending store. */
async function evictConnections(documentName: string): Promise<void> {
  try {
    collabServer.closeConnections(documentName);
  } catch (err) {
    console.warn('[collab] closeConnections failed:', err);
    void captureServer({
      event: EVENTS.API_ERROR,
      properties: { route: 'collab.closeConnections', documentName },
    });
  }
}

/** Cancel the pending debounced `onStoreDocument` WITHOUT executing it.
 *
 *  The debouncer has no cancel primitive (`executeNow()` runs the store).
 *  Re-arming the same id with a no-op and 0 ms delay clears the real timer,
 *  runs the no-op at once, leaves `isDebounced()` false, and awaits any
 *  in-flight execution. If Hocuspocus changes those semantics the store still
 *  fires (today's behaviour), so this warns rather than throws. */
async function cancelPendingStore(documentName: string): Promise<void> {
  const id = storeDebounceId(documentName);
  try {
    await collabServer.debouncer.debounce(id, () => undefined, 0, 0);
  } catch (err) {
    console.warn(`[collab] cancelling pending store for ${documentName} failed:`, err);
  }
  if (collabServer.debouncer.isDebounced(id)) {
    console.warn(
      `[collab] pending store for ${documentName} survived cancellation — ` +
        'Hocuspocus debouncer internals may have changed',
    );
  }
}

/** Post-write teardown: unload the in-memory document WITHOUT letting its
 *  pre-write state reach the DB.
 *
 *  If `closeDocumentForWrite()` timed out, the doc is still loaded with
 *  pre-write state and a pending store; a plain eviction would flush it over
 *  the caller's UPDATE. So cancel the pending store first, then onClose takes
 *  the unload branch and the next reader loads the row just written.
 *
 *  Accepted data loss: up to `maxDebounce` (1.5 s) of un-flushed keystrokes
 *  from a user already force-evicted; the server write is the newer intent.
 *  Only runs when the pre-write drain failed.
 *
 *  Residual risk: a store already executing when the caller ran its UPDATE
 *  still lands on top of it; `cancelPendingStore()` waits it out and logs. */
async function discardDocumentAfterWrite(documentName: string): Promise<void> {
  const deadline = Date.now() + DRAIN_BUDGET_MS;

  while (Date.now() < deadline) {
    // A doc in `loadingDocuments` is invisible to `documents` and
    // `closeConnections()`; if its fetch ran before the caller's UPDATE it
    // will land holding pre-write state. Wait for it, then treat it as stale.
    const loading = collabServer.loadingDocuments.get(documentName);
    if (loading) {
      // Bounded so a wedged load can't hang the caller.
      const settled = await settledByDeadline(loading.catch(() => undefined), deadline);
      if (!settled) {
        console.warn(
          `[collab] ${documentName} was still loading ${DRAIN_BUDGET_MS}ms after a server write; ` +
            'abandoning the discard — the load will finish against the post-write row',
        );
        break;
      }
      // `documents` insert and Connection attach land a microtask later.
      await sleep(0);
      continue;
    }

    const doc = collabServer.documents.get(documentName);
    if (!doc) return; // quiesced — anything loading from here reads post-write state

    await cancelPendingStore(documentName);
    await evictConnections(documentName);
    await sleep(10); // let onDisconnect → unloadDocument run
  }

  // Last resort: take the doc out of the map by hand so the next reader loads
  // the new row, then kick the stragglers (unreachable via closeConnections()).
  const stuck = collabServer.documents.get(documentName);
  if (!stuck) return;
  console.warn(
    `[collab] ${documentName} still loaded ${DRAIN_BUDGET_MS}ms after a server write; ` +
      'force-dropping the in-memory document (its unsaved edits are discarded)',
  );
  void captureServer({
    event: EVENTS.API_ERROR,
    properties: { route: 'collab.forceDropAfterWrite', documentName },
  });
  collabServer.documents.delete(documentName);
  for (const connection of stuck.getConnections()) {
    try {
      connection.close(RESET_CONNECTION);
    } catch {
      /* already gone */
    }
  }
  // Those closes may have scheduled another store; cancel before destroying.
  // A destroyed Y.Doc makes straggler updates throw, which closes the
  // connection (a safe failure) instead of writing stale state.
  await cancelPendingStore(documentName);
  try {
    stuck.destroy();
  } catch {
    /* already destroyed */
  }
}

/** Force-close every live client on a path and evict the in-memory doc, so
 *  clients reload fresh state instead of overwriting the new server state.
 *
 *  - no token, or one for another path/group: plain eviction; Hocuspocus
 *    flushes any pending store so keystrokes are not lost. The default, so a
 *    forgotten token costs freshness rather than data.
 *  - this path's token: discard the in-memory doc without storing (see
 *    `discardDocumentAfterWrite()`). Matching is on the QUALIFIED name, so
 *    one world's write can never authorise discarding another's document.
 *
 *  The token is consumed; re-presenting it (or a released one) falls back to
 *  the plain path with a warning.
 *
 *  KNOWN GAP: some callers replace a body yet evict without a token, so they
 *  stay exposed to the stale-flush clobber: `lib/move-rewrite.ts#
 *  rewriteWikilinksForLinkers` (via `api/notes/move` and
 *  `lib/move-folder.ts`) and `lib/campaign-index.ts#deriveFolderIndex`.
 *  Closing it means threading a token through those modules. */
export async function closeDocumentConnections(
  groupId: string,
  path: string,
  token?: ServerWriteToken,
): Promise<void> {
  // `documents` is keyed by the QUALIFIED name; an unqualified key would
  // evict the same path in every world.
  const documentName = qualifiedDocName(groupId, path);
  if (token !== undefined) {
    if (token.documentName !== documentName) {
      // Check the path before touching `issuedTokens`: a wrong-path
      // presentation must not burn the token's real one shot.
      console.warn(
        `[collab] server-write token for ${token.documentName} presented on ${documentName}; ` +
          'evicting with a flush instead',
      );
    } else if (!issuedTokens.delete(token)) {
      console.warn(
        `[collab] server-write token for ${token.documentName} was already consumed or ` +
          `released when presented on ${documentName}; evicting with a flush instead`,
      );
    } else {
      await discardDocumentAfterWrite(documentName);
      return;
    }
  }
  await evictConnections(documentName);
}

/** Discard a token without evicting anything. Call from a `finally` on every
 *  path that took one. Idempotent, and a no-op after
 *  `closeDocumentConnections()` consumed it. Releasing (rather than
 *  evicting) is right when the write did not happen: nothing is stale and
 *  eviction would cost every open editor a "Reconnecting…" panel. */
export function releaseServerWrite(token: ServerWriteToken): void {
  issuedTokens.delete(token);
}

/** Evict every live client on `documentName` AND wait until Hocuspocus has
 *  drained it, including the debounced `store()` fired when the last
 *  connection drops.
 *
 *  Call BEFORE any server-side write that replaces a note's body or
 *  `yjs_state`, and `closeDocumentConnections()` with the returned token
 *  AFTER it. Without the drain the flush can land after your UPDATE and
 *  clobber it. Wrap the pair in `try { … } finally {
 *  releaseServerWrite(token) }` so an early return can't strand the token
 *  (inert, but the stale doc then stays in memory until the next eviction).
 *
 *  "No longer in `documents`" is the observable proxy for fully drained
 *  (the delete runs in a `setTimeout(…, 0)` in storeDocumentHooks). The
 *  500 ms cap does not stop a returning client from racing us: the client
 *  builds a brand-new provider that dials immediately. `provider-cache.ts`
 *  (`RESET_REACQUIRE_DELAY_MS`) keeps well-behaved clients out of the window;
 *  the post-write discard makes a badly-behaved one harmless. */
export async function closeDocumentForWrite(
  groupId: string,
  path: string,
): Promise<ServerWriteToken> {
  // The token carries the QUALIFIED name, so the identity check in
  // `closeDocumentConnections()` scopes tokens per world.
  const documentName = qualifiedDocName(groupId, path);
  // Issue before the early return: a client can attach before the caller's
  // UPDATE and the post-write call must still discard it.
  const token: ServerWriteToken = { documentName };
  issuedTokens.add(token);

  if (
    !collabServer.documents.has(documentName) &&
    !collabServer.loadingDocuments.has(documentName)
  ) {
    return token;
  }
  await evictConnections(documentName);
  const deadline = Date.now() + DRAIN_BUDGET_MS;
  while (collabServer.documents.has(documentName) && Date.now() < deadline) {
    await sleep(10);
  }
  if (collabServer.documents.has(documentName)) {
    // Not fatal: the post-write call discards the stale doc.
    console.warn(
      `[collab] ${documentName} still loaded ${DRAIN_BUDGET_MS}ms after close; ` +
        'writing anyway — the post-write discard will drop the stale doc',
    );
  }
  return token;
}

/** Tell every client with `path` open in `groupId` that its frontmatter
 *  (sheet) changed server-side, so they re-fetch. Frontmatter is a SQLite
 *  column, not part of the Y.Doc, so a write doesn't reach clients on its own.
 *
 *  A server-side Y.Map write broadcasts to peers but does not trigger
 *  store(): Hocuspocus skips persistence when the transaction origin is null
 *  (same as graphDirty). No-op when nobody has the note open. */
export function signalSheetChanged(groupId: string, path: string): void {
  try {
    const doc = collabServer.documents.get(qualifiedDocName(groupId, path));
    if (!doc) return;
    (doc.getMap('sheetMeta') as Y.Map<number>).set('rev', Date.now());
  } catch (err) {
    console.warn('[collab] signalSheetChanged failed:', err);
  }
}
