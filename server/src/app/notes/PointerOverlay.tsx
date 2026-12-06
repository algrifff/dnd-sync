'use client';

// Remote mouse pointers layered over collaborative content.
//
// Pointers are stored in virtual pixels: pass `virtualWidth` and the fixed-
// width content column id. The coord scope is the column (same width on
// every peer), so pointer x/y line up exactly with drawing strokes stored in
// the same space. Dots portal into the column and inherit its CSS zoom so
// they scale with the drawings.
//
// The outer viewport scope is used to listen for moves (so the
// whole main column is active) and to anchor edge chips when a peer
// has scrolled out of view.

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { HocuspocusProvider } from '@hocuspocus/provider';

type VirtualPointer = { x: number; y: number };

type Remote = {
  clientId: number;
  userId: string;
  name: string;
  color: string;
  // Virtual-px.
  x: number;
  y: number;
  cursorMode: 'color' | 'image';
  avatarVersion: number;
};

export function PointerOverlay({
  provider,
  user,
  coordScopeId,
  viewportScopeId,
  virtualWidth,
}: {
  provider: HocuspocusProvider;
  user: {
    userId: string;
    name: string;
    color: string;
    cursorMode?: 'color' | 'image';
    avatarVersion?: number;
  };
  /** Element whose local coord space we broadcast in. Defaults to the
   *  fixed-width note column in virtual mode. */
  coordScopeId?: string;
  /** Element that scrolls around the coord scope. Defaults to the
   *  note's `note-main`. */
  viewportScopeId?: string;
  /** Width of the fixed-width content column, in virtual px. */
  virtualWidth: number;
}): React.JSX.Element | null {
  const resolvedCoordId = coordScopeId ?? 'note-scroll-body';
  const resolvedViewportId =
    viewportScopeId ?? 'note-main';

  const [remotes, setRemotes] = useState<Remote[]>([]);
  const [coordScope, setCoordScope] = useState<HTMLElement | null>(null);
  const [viewportScope, setViewportScope] = useState<HTMLElement | null>(null);
  const [, bumpTick] = useState<number>(0);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    let raf = 0;
    const tryResolve = (): void => {
      const cs = document.getElementById(resolvedCoordId) as HTMLElement | null;
      const vs = document.getElementById(resolvedViewportId) as HTMLElement | null;
      if (cs) {
        setCoordScope(cs);
        setViewportScope(vs ?? cs);
        return;
      }
      raf = requestAnimationFrame(tryResolve);
    };
    tryResolve();
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [resolvedCoordId, resolvedViewportId]);

  useEffect(() => {
    const aw = provider.awareness;
    if (!aw) return;
    aw.setLocalStateField('user', {
      userId: user.userId,
      name: user.name,
      color: user.color,
      cursorMode: user.cursorMode ?? 'color',
      avatarVersion: user.avatarVersion ?? 0,
    });
  }, [
    provider,
    user.userId,
    user.name,
    user.color,
    user.cursorMode,
    user.avatarVersion,
  ]);

  // Broadcast local pointer. Listen on the viewport scope so moves
  // anywhere in the column register, but convert into the coord
  // scope's local space.
  useEffect(() => {
    const listenEl = viewportScope ?? coordScope;
    if (!listenEl || !coordScope) return;
    const aw = provider.awareness;
    if (!aw) return;

    let rafHandle = 0;
    let last: VirtualPointer | null = null;
    // Last pointer actually broadcast to peers. We gate updates on a
    // small virtual-px threshold (≈3 screen-px at default zoom) so
    // micro-jitter and RAF ticks on a still mouse don't spray awareness
    // messages across the WS.
    let sent: VirtualPointer | null = null;
    const MIN_VIRTUAL_DELTA = 3;

    const distanceChanged = (a: VirtualPointer | null, b: VirtualPointer): boolean =>
      !a ||
      Math.abs(a.x - b.x) >= MIN_VIRTUAL_DELTA ||
      Math.abs(a.y - b.y) >= MIN_VIRTUAL_DELTA;

    const flush = (): void => {
      rafHandle = 0;
      if (!last) return;
      if (!distanceChanged(sent, last)) return;
      sent = last;
      aw.setLocalStateField('pointer', last);
    };
    const onMove = (e: MouseEvent): void => {
      const rect = coordScope.getBoundingClientRect();
      if (rect.width <= 0) return;
      const scale = rect.width / virtualWidth;
      last = {
        x: (e.clientX - rect.left) / scale,
        y: (e.clientY - rect.top) / scale,
      };
      if (!rafHandle) rafHandle = requestAnimationFrame(flush);
    };
    const onLeave = (): void => {
      last = null;
      aw.setLocalStateField('pointer', null);
    };
    listenEl.addEventListener('mousemove', onMove);
    listenEl.addEventListener('mouseleave', onLeave);
    return () => {
      listenEl.removeEventListener('mousemove', onMove);
      listenEl.removeEventListener('mouseleave', onLeave);
      if (rafHandle) cancelAnimationFrame(rafHandle);
      aw.setLocalStateField('pointer', null);
    };
  }, [provider, coordScope, viewportScope, virtualWidth]);

  // Read remote awareness (virtual-px shape).
  useEffect(() => {
    const aw = provider.awareness;
    if (!aw) return;
    const selfClientId = aw.clientID;
    // Awareness change payload from y-protocols: `{ added, updated,
    // removed }` arrays of client IDs. Skip the recompute entirely if
    // the only client that changed is us — our own pointer broadcasts
    // would otherwise trigger a remotes-list rebuild + re-render on
    // every mousemove.
    const onChange = (
      changes?: { added: number[]; updated: number[]; removed: number[] },
    ): void => {
      if (changes) {
        const peerTouched =
          changes.added.some((id) => id !== selfClientId) ||
          changes.updated.some((id) => id !== selfClientId) ||
          changes.removed.some((id) => id !== selfClientId);
        if (!peerTouched) return;
      }
      recompute();
    };
    const recompute = (): void => {
      if (!coordScope) return;
      const states = aw.getStates();
      const list: Remote[] = [];
      for (const [clientId, state] of states.entries()) {
        if (clientId === aw.clientID) continue;
        const s = state as Partial<PeerState> | undefined;
        if (!s?.user || !s.pointer) continue;
        const p = s.pointer;
        if (typeof p.x !== 'number' || typeof p.y !== 'number') continue;
        list.push({
          clientId,
          userId: s.user.userId ?? '',
          name: s.user.name ?? 'Anonymous',
          color: s.user.color ?? 'var(--ink-soft)',
          x: p.x,
          y: p.y,
          cursorMode: s.user.cursorMode === 'image' ? 'image' : 'color',
          avatarVersion:
            typeof s.user.avatarVersion === 'number'
              ? s.user.avatarVersion
              : 0,
        });
      }
      setRemotes(list);
    };
    aw.on('change', onChange);
    recompute();
    return () => aw.off('change', onChange);
  }, [provider, coordScope, virtualWidth]);

  // Cache viewport + coord rects for edge-chip positioning. Bump on
  // scroll / resize / content change.
  const viewportRectRef = useRef<DOMRect | null>(null);
  const coordRectRef = useRef<DOMRect | null>(null);
  useEffect(() => {
    if (!viewportScope || !coordScope) return;
    const bump = (): void => {
      viewportRectRef.current = viewportScope.getBoundingClientRect();
      coordRectRef.current = coordScope.getBoundingClientRect();
      bumpTick((t) => t + 1);
    };
    bump();
    viewportScope.addEventListener('scroll', bump);
    window.addEventListener('resize', bump);
    const ro = new ResizeObserver(bump);
    ro.observe(coordScope);
    return () => {
      viewportScope.removeEventListener('scroll', bump);
      window.removeEventListener('resize', bump);
      ro.disconnect();
    };
  }, [viewportScope, coordScope]);

  if (!coordScope || !viewportScope) return null;

  const coordRect = coordRectRef.current;
  const viewportRect = viewportRectRef.current;
  // Effective scale between virtual px and coord scope screen pixels.
  const yScale =
    coordRect && coordRect.width > 0 ? coordRect.width / virtualWidth : 1;

  // Dots sit inside the coord scope so they scroll with content and
  // inherit any CSS zoom applied there.
  const dotsPortal = createPortal(
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{ zIndex: 5 }}
    >
      {remotes.map((r) => (
        <PointerDot
          key={r.clientId}
          x={r.x}
          y={r.y}
          color={r.color}
          name={r.name}
          avatarUrl={
            r.cursorMode === 'image' && r.avatarVersion > 0 && r.userId
              ? `/api/users/${r.userId}/avatar?v=${r.avatarVersion}`
              : null
          }
        />
      ))}
    </div>,
    coordScope,
  );

  // Edge chips live on the viewport scope. We compute each peer's
  // screen y by translating virtual-px through the coord scope's
  // bounding rect.
  const edgeChips =
    viewportRect && coordRect
      ? remotes
          .map((r) => {
            const screenY = coordRect.top + r.y * yScale;
            if (screenY < viewportRect.top + 4) {
              return (
                <EdgeChip
                  key={r.clientId}
                  direction="above"
                  color={r.color}
                  name={r.name}
                  onClick={() => {
                    viewportScope.scrollBy({
                      top: screenY - viewportRect.top - viewportRect.height * 0.3,
                      behavior: 'smooth',
                    });
                  }}
                  top={8}
                />
              );
            }
            if (screenY > viewportRect.bottom - 18) {
              return (
                <EdgeChip
                  key={r.clientId}
                  direction="below"
                  color={r.color}
                  name={r.name}
                  onClick={() => {
                    viewportScope.scrollBy({
                      top: screenY - viewportRect.bottom + viewportRect.height * 0.3,
                      behavior: 'smooth',
                    });
                  }}
                  top={viewportRect.height - 22}
                />
              );
            }
            return null;
          })
          .filter(Boolean)
      : [];

  const edgePortal = createPortal(
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{ zIndex: 6 }}
    >
      {edgeChips}
    </div>,
    viewportScope,
  );

  return (
    <>
      {dotsPortal}
      {edgePortal}
    </>
  );
}

type PeerState = {
  user: {
    userId: string;
    name: string;
    color: string;
    cursorMode?: 'color' | 'image';
    avatarVersion?: number;
  };
  pointer?: Partial<VirtualPointer> | null;
};

function PointerDot({
  x,
  y,
  color,
  name,
  avatarUrl,
}: {
  x: number;
  y: number;
  color: string;
  name: string;
  avatarUrl: string | null;
}): React.JSX.Element {
  // The triangle pointer is always rendered so peers can tell where
  // the actual cursor tip is. The avatar, when enabled, sits
  // directly above the name label in a second column — it's a badge,
  // not a replacement for the pointer.
  return (
    <div
      className="absolute flex items-start"
      style={{ left: x, top: y, color }}
    >
      <svg
        width="14"
        height="14"
        viewBox="0 0 14 14"
        fill={color}
        stroke="var(--vellum)"
        strokeWidth="1"
      >
        <path d="M1 1 L1 11 L4 8 L6.5 13 L8.5 12.2 L6 7.3 L11 7.3 Z" />
      </svg>
      <div className="flex flex-col items-center">
        {avatarUrl && (
          <img
            src={avatarUrl}
            alt=""
            className="h-10 w-10 rounded-full border-2 object-cover shadow-[0_2px_6px_rgb(var(--ink-rgb) / 0.3)]"
            style={{ borderColor: color }}
          />
        )}
        <span
          className="whitespace-nowrap rounded-[4px] px-1 text-[10px] font-medium text-[var(--ink)]"
          style={{ backgroundColor: color }}
        >
          {name}
        </span>
      </div>
    </div>
  );
}

function EdgeChip({
  direction,
  color,
  name,
  top,
  onClick,
}: {
  direction: 'above' | 'below';
  color: string;
  name: string;
  top: number;
  onClick: () => void;
}): React.JSX.Element {
  const arrow = direction === 'above' ? '↑' : '↓';
  return (
    <button
      type="button"
      onClick={onClick}
      className="pointer-events-auto absolute left-1/2 -translate-x-1/2 rounded-full border px-2 py-0.5 text-[10px] font-medium text-[var(--ink)] shadow-[0_4px_12px_rgb(var(--ink-rgb) / 0.12)] transition hover:scale-[1.03]"
      style={{ top, backgroundColor: 'var(--vellum)', borderColor: color }}
    >
      <span aria-hidden className="mr-1" style={{ color }}>
        {arrow}
      </span>
      {name}
    </button>
  );
}
