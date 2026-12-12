// How Sessions are ordered and named inside an Adventure Log. Shared by
// the sidebar tree, the reorder route and "+ New Session", so all three
// agree on which Session is last.

export type Ordered = {
  /** Manual position from a drag in the sidebar; null until dragged. */
  sortOrder: number | null;
  /** What the sidebar shows: the note's title, else its file name. */
  label: string;
  /** Tie-break so two equal labels keep a stable order. */
  name: string;
};

/** Dragged Sessions first, by position. Everything else follows in
 *  natural title order, so "Episode 9" sits above "Episode 10". */
export function compareOrdered(a: Ordered, b: Ordered): number {
  if (a.sortOrder !== null && b.sortOrder !== null && a.sortOrder !== b.sortOrder) {
    return a.sortOrder - b.sortOrder;
  }
  if ((a.sortOrder === null) !== (b.sortOrder === null)) return a.sortOrder === null ? 1 : -1;
  return (
    a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' }) ||
    a.name.localeCompare(b.name)
  );
}

/** A title that starts with words and then a number: "Episode 25 — The
 *  Maze" reads as prefix "Episode ", number 25. A title that starts
 *  with a digit ("28 April") is a date, not a count, and never matches. */
const NUMBERED_TITLE = /^(\p{L}[^\d]*)(\d+)/u;

/** The title for the next Session: the highest-numbered existing title,
 *  plus one, in the same style ("Episode 25 — The Maze" → "Episode 26",
 *  "Session 07" → "Session 08"). `floor` is the lowest number allowed,
 *  so a log whose titles carry no numbers still counts up. */
export function nextSessionName(titles: readonly string[], floor: number): { title: string; number: number } {
  let best: { prefix: string; n: number; width: number } | null = null;
  for (const title of titles) {
    const m = NUMBERED_TITLE.exec(title.trim());
    if (!m) continue;
    const digits = m[2]!;
    const n = Number(digits);
    if (best && n <= best.n) continue;
    best = { prefix: m[1]!, n, width: digits.startsWith('0') ? digits.length : 0 };
  }
  const number = Math.max(floor, (best?.n ?? 0) + 1);
  const prefix = best?.prefix ?? 'Session ';
  return { title: `${prefix}${String(number).padStart(best?.width ?? 0, '0')}`, number };
}
