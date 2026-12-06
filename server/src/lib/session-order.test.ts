import { describe, expect, it } from 'bun:test';
import { compareOrdered, nextSessionName, type Ordered } from './session-order';

function order(entries: Ordered[]): string[] {
  return [...entries].sort(compareOrdered).map((e) => e.label);
}

const at = (label: string, sortOrder: number | null = null): Ordered => ({ label, sortOrder, name: label });

describe('compareOrdered', () => {
  it('should sort titles by their numbers, not character by character', () => {
    expect(order([at('Episode 10'), at('Episode 2'), at('Episode 1')])).toEqual([
      'Episode 1',
      'Episode 2',
      'Episode 10',
    ]);
  });

  it('should put dragged Sessions first in their dragged order, then the rest by title', () => {
    expect(order([at('Episode 1'), at('Episode 3', 200), at('Episode 2'), at('Episode 4', 100)])).toEqual([
      'Episode 4',
      'Episode 3',
      'Episode 1',
      'Episode 2',
    ]);
  });
});

describe('nextSessionName', () => {
  it('should count on from the highest-numbered title in its own style', () => {
    expect(nextSessionName(['Episode 24 — The Maze', 'Episode 25 — God’s Brawl', 'Episode 3'], 1)).toEqual({
      title: 'Episode 26',
      number: 26,
    });
  });

  it('should keep zero padding', () => {
    expect(nextSessionName(['Session 01 — 28 April', 'Session 07 — 21 July'], 1).title).toBe('Session 08');
  });

  it('should ignore titles that start with a date', () => {
    expect(nextSessionName(['28 April 2024', 'Session 2_Alex_2026-01-01'], 1).title).toBe('Session 3');
  });

  it('should fall back to "Session N" from the floor when no title is numbered', () => {
    expect(nextSessionName(['The Heist', 'Arrival'], 3)).toEqual({ title: 'Session 3', number: 3 });
    expect(nextSessionName([], 1)).toEqual({ title: 'Session 1', number: 1 });
  });

  it('should never go below the floor', () => {
    expect(nextSessionName(['Episode 2'], 9)).toEqual({ title: 'Episode 9', number: 9 });
  });
});
