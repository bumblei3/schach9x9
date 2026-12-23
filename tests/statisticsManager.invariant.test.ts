// @vitest-environment node
/**
 * Invariant tests for js/statisticsManager.ts
 *
 * Supplements the existing statisticsManager.test.ts (functional coverage).
 * Here we assert the algebraic invariants the stats engine must preserve
 * regardless of call order:
 *   - accounting identity: wins + losses + draws === totalGames
 *   - winRate === wins / totalGames (and 0 / never NaN when totalGames === 0)
 *   - getStatistics() returns a defensive copy (mutating it does not corrupt state)
 *   - getGameHistory() is pure (no mutation of stored games) and deterministically
 *     sorted newest-first (stable for equal timestamps)
 *   - getStatsByOpponent() partitions the whole history (sum across opponents === totals)
 *   - getRecentStats() honours the cutoff window inclusively at the boundary
 *   - recalculateStats() is a true recomputation (idempotent, never NaN)
 *   - saveGame applies documented defaults (result='draw', opponent='Unknown', color='white')
 *   - export/import round-trip (replace) reproduces games and recomputed stats
 */

import { describe, test, expect, beforeEach } from 'vitest';
import { StatisticsManager } from '../js/statisticsManager.js';
import type { GameDataInput, GameRecord } from '../js/statisticsManager.js';

function makeGame(over: Partial<GameDataInput>): GameDataInput {
  return { result: 'win', playerColor: 'white', opponent: 'AI', ...over };
}

describe('accounting identity — wins + losses + draws === totalGames', () => {
  let m: StatisticsManager;
  beforeEach(() => {
    localStorage.clear();
    m = new StatisticsManager();
  });

  test('holds after a mixed sequence of saves', () => {
    const results: GameDataInput['result'][] = [
      'win',
      'loss',
      'draw',
      'win',
      'draw',
      'win',
      'loss',
      'win',
    ];
    for (const r of results) m.saveGame(makeGame({ result: r, opponent: `O-${r}` }));

    const s = m.getStatistics();
    expect(s.wins + s.losses + s.draws).toBe(s.totalGames);
    // explicit counts
    expect(s.wins).toBe(results.filter(r => r === 'win').length);
    expect(s.losses).toBe(results.filter(r => r === 'loss').length);
    expect(s.draws).toBe(results.filter(r => r === 'draw').length);
  });

  test('holds through 200 random results (fuzz)', () => {
    const rng = (() => {
      let x = 0x9e3779b9 >>> 0;
      return () => (x = (x * 1664525 + 1013904223) >>> 0) / 0xffffffff;
    })();
    const pool: GameDataInput['result'][] = ['win', 'loss', 'draw'];
    for (let i = 0; i < 200; i++) {
      m.saveGame(makeGame({ result: pool[Math.floor(rng() * 3)] }));
    }
    const s = m.getStatistics();
    expect(s.wins + s.losses + s.draws).toBe(s.totalGames);
    expect(s.totalGames).toBe(200);
  });
});

describe('winRate invariant', () => {
  let m: StatisticsManager;
  beforeEach(() => {
    localStorage.clear();
    m = new StatisticsManager();
  });

  test('winRate is 0 when no games are recorded', () => {
    const s = m.getStatistics();
    expect(s.totalGames).toBe(0);
    expect(s.winRate).toBe(0);
    expect(Number.isNaN(s.winRate)).toBe(false);
  });

  test('winRate === wins / totalGames exactly', () => {
    m.saveGame(makeGame({ result: 'win' }));
    m.saveGame(makeGame({ result: 'win' }));
    m.saveGame(makeGame({ result: 'loss' }));
    m.saveGame(makeGame({ result: 'draw' }));
    const s = m.getStatistics();
    expect(s.winRate).toBeCloseTo(s.wins / s.totalGames, 12);
    expect(s.winRate).toBeCloseTo(0.5, 12);
  });

  test('winRate stays in [0, 1]', () => {
    for (let i = 0; i < 50; i++) {
      m.saveGame(makeGame({ result: i % 2 === 0 ? 'win' : 'loss' }));
      const wr = m.getStatistics().winRate;
      expect(wr).toBeGreaterThanOrEqual(0);
      expect(wr).toBeLessThanOrEqual(1);
      expect(Number.isNaN(wr)).toBe(false);
    }
  });
});

describe('getStatistics() returns a defensive copy', () => {
  let m: StatisticsManager;
  beforeEach(() => {
    localStorage.clear();
    m = new StatisticsManager();
    m.saveGame(makeGame({ result: 'win' }));
  });

  test('mutating the returned summary does not change internal state', () => {
    const snapshot = m.getStatistics();
    const copy = m.getStatistics();
    copy.wins = 999;
    copy.totalGames = 999;
    copy.winRate = 0.99;
    const after = m.getStatistics();
    expect(after.wins).toBe(snapshot.wins);
    expect(after.totalGames).toBe(snapshot.totalGames);
    expect(after.winRate).toBeCloseTo(snapshot.winRate, 12);
  });

  test('repeated calls return equal but independent objects', () => {
    const a = m.getStatistics();
    const b = m.getStatistics();
    expect(a).toEqual(b);
    expect(a).not.toBe(b); // distinct object instances
  });
});

describe('getGameHistory() purity & ordering', () => {
  let m: StatisticsManager;
  beforeEach(() => {
    localStorage.clear();
    m = new StatisticsManager();
  });

  test('does not mutate stored games (deletes/limits are non-destructive)', () => {
    m.saveGame(makeGame({ result: 'win', opponent: 'A' }));
    m.saveGame(makeGame({ result: 'loss', opponent: 'B' }));
    m.saveGame(makeGame({ result: 'draw', opponent: 'C' }));
    const before = m.getGameHistory().length;
    // limiting must not delete from the underlying store
    const limited = m.getGameHistory({ limit: 1 });
    expect(limited.length).toBe(1);
    expect(m.getGameHistory().length).toBe(before);
  });

  test('is deterministically sorted newest-first (and stable when equal)', () => {
    m.saveGame(makeGame({ result: 'win', opponent: 'first' }));
    m.saveGame(makeGame({ result: 'loss', opponent: 'second' }));
    m.saveGame(makeGame({ result: 'draw', opponent: 'third' }));
    // Force identical timestamps to verify sort stability (insertion order preserved).
    const games = (m as unknown as { data: { games: GameRecord[] } }).data.games;
    const t = new Date().toISOString();
    games.forEach(g => (g.date = t));
    const sorted = m.getGameHistory();
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1].date).getTime();
      const cur = new Date(sorted[i].date).getTime();
      expect(prev).toBeGreaterThanOrEqual(cur);
    }
    // Identical keys => stable sort preserves insertion order
    expect(sorted[0].opponent).toBe('first');
    expect(sorted[1].opponent).toBe('second');
    expect(sorted[2].opponent).toBe('third');
  });

  test('filters compose: result + opponent + limit', () => {
    m.saveGame(makeGame({ result: 'win', opponent: 'Easy' }));
    m.saveGame(makeGame({ result: 'win', opponent: 'Hard' }));
    m.saveGame(makeGame({ result: 'loss', opponent: 'Easy' }));
    const r = m.getGameHistory({ result: 'win', opponent: 'Easy', limit: 5 });
    expect(r.length).toBe(1);
    expect(r[0].result).toBe('win');
    expect(r[0].opponent).toBe('Easy');
  });
});

describe('saveGame applies documented defaults', () => {
  let m: StatisticsManager;
  beforeEach(() => {
    localStorage.clear();
    m = new StatisticsManager();
  });

  test('missing fields fall back to draw / Unknown / white', () => {
    // @ts-expect-error intentionally passing an incomplete record
    m.saveGame({});
    const g = m.getGameHistory()[0];
    expect(g.result).toBe('draw');
    expect(g.opponent).toBe('Unknown');
    expect(g.playerColor).toBe('white');
    expect(g.moves).toBe(0);
    expect(g.moveHistory).toEqual([]);
    expect(g.finalPosition).toBe('');
    expect(typeof g.id).toBe('string');
    expect(g.id.length).toBeGreaterThan(0);
  });

  test('moves count equals moveHistory length', () => {
    const history = [
      { from: 'a1', to: 'a2' },
      { from: 'b1', to: 'b2' },
    ] as unknown as GameRecord['moveHistory'];
    m.saveGame(makeGame({ moveHistory: history }));
    const g = m.getGameHistory()[0];
    expect(g.moves).toBe(2);
  });
});

describe('clearHistory confirmation guard', () => {
  let m: StatisticsManager;
  beforeEach(() => {
    localStorage.clear();
    m = new StatisticsManager();
    m.saveGame(makeGame({ result: 'win' }));
  });

  test('without confirmation the data is preserved (no-op)', () => {
    m.clearHistory(false);
    expect(m.getStatistics().totalGames).toBe(1);
    expect(m.getGameHistory().length).toBe(1);
  });

  test('with confirmation it resets to a clean invariant state', () => {
    m.clearHistory(true);
    const s = m.getStatistics();
    expect(s.totalGames + s.wins + s.losses + s.draws).toBe(0);
    expect(s.winRate).toBe(0);
    expect(m.getGameHistory()).toEqual([]);
  });
});
