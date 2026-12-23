// @vitest-environment node
import { describe, test, expect, vi } from 'vitest';
import {
  findMistakes,
  isInstructive,
  reviewGame,
  type ReviewBoard,
  type ReviewedMove,
  type ReviewRequest,
} from '../js/tutor/gameReview.js';
import { getTopMoves, type SearchResult } from '../js/aiEngine.js';
import type { MoveHistoryEntry } from '../js/gameEngine.js';
import type { Piece } from '../js/types/core.js';

const sq = (r: number, c: number) => ({ r, c });
const move = (a: number[], b: number[]) => ({ from: sq(a[0], a[1]), to: sq(b[0], b[1]) });
const empty = (): ReviewBoard => Array.from({ length: 9 }, () => Array(9).fill(null));
const put = (b: ReviewBoard, r: number, c: number, type: string, color: string): void => {
  b[r][c] = { type, color, hasMoved: true } as Piece;
};
const entry = (color: string, m: ReturnType<typeof move>, type = 'q'): MoveHistoryEntry => ({
  ...m,
  piece: { type, color } as Piece,
});
const result = (m: ReturnType<typeof move>, score: number): SearchResult => ({
  move: m as SearchResult['move'],
  score,
  depth: 3,
  nodes: 1,
});

const GOOD = move([8, 0], [0, 0]);
const BAD = move([8, 0], [4, 4]);

function reviewed(over: Partial<ReviewedMove> = {}): ReviewedMove {
  return {
    index: 0,
    board: empty(),
    rules: { castling: 0, ep: -1 },
    lastMove: null,
    played: BAD,
    best: GOOD,
    accepted: [GOOD],
    bestScore: 100,
    playedScore: -400,
    loss: 500,
    ...over,
  };
}

describe('reviewGame', () => {
  test('bewertet nur die gewünschte Farbe und trägt die Einstufung ein', async () => {
    const history = [entry('white', BAD), entry('black', GOOD), entry('white', GOOD)];
    const search = vi.fn(async (_r: ReviewRequest) => [result(GOOD, 100), result(BAD, -400)]);
    const onProgress = vi.fn();
    const out = await reviewGame({
      history,
      states: [empty(), empty(), empty()],
      colors: ['white'],
      search,
      parallel: 2,
      onProgress,
    });
    expect(search).toHaveBeenCalledTimes(2);
    expect(out.map(m => m.loss)).toEqual([500, 0]);
    expect(history.map(m => m.classification)).toEqual(['blunder', undefined, 'best']);
    expect(onProgress).toHaveBeenLastCalledWith(2, 2);
  });

  test('gibt das en-passant-Recht aus dem Zug davor weiter', async () => {
    const search = vi.fn(async (_r: ReviewRequest) => [] as SearchResult[]);
    await reviewGame({
      history: [entry('black', move([1, 3], [3, 3]), 'p'), entry('white', BAD)],
      states: [empty(), empty()],
      colors: ['white'],
      search,
    });
    expect(search.mock.calls[0][0].rules.ep).toBe(2 * 9 + 3);
  });

  test('gescheiterte Suche und Abbruch lassen den Zug unbewertet', async () => {
    const history = [entry('white', BAD)];
    const base = { history, states: [empty()], colors: ['white' as const] };
    expect(await reviewGame({ ...base, search: async () => [] })).toEqual([]);
    expect(
      await reviewGame({
        ...base,
        search: async () => [result(GOOD, 1), result(BAD, 0)],
        isCancelled: () => true,
      })
    ).toEqual([]);
    expect(history[0].classification).toBeUndefined();
  });
});

describe('findMistakes', () => {
  test('nur klare Fehler in noch offener Stellung mit wenigen Lösungen', () => {
    expect(isInstructive(reviewed())).toBe(true);
    expect(isInstructive(reviewed({ loss: 150 }))).toBe(false);
    expect(isInstructive(reviewed({ bestScore: -1500 }))).toBe(false);
    expect(isInstructive(reviewed({ playedScore: 1500 }))).toBe(false);
    expect(isInstructive(reviewed({ accepted: [GOOD, GOOD, GOOD, GOOD] }))).toBe(false);
  });

  test('verwirft, was die tiefere Suche nicht bestätigt, und behält höchstens drei', async () => {
    const denied = async () => [result(GOOD, 100), result(BAD, 80)];
    expect(await findMistakes([reviewed()], 'white', denied)).toEqual([]);
    const confirmed = async () => [result(GOOD, 100), result(BAD, -400)];
    const five = Array.from({ length: 5 }, (_, index) => reviewed({ index }));
    expect(await findMistakes(five, 'white', confirmed, 2)).toHaveLength(3);
  });
});

describe('mit der echten Engine', () => {
  // Weiß kann die Dame h8 schlagen; Kg1 lässt sie stehen.
  const position = (): ReviewBoard => {
    const b = empty();
    put(b, 8, 4, 'k', 'white');
    put(b, 8, 7, 'r', 'white');
    put(b, 0, 0, 'k', 'black');
    put(b, 1, 7, 'q', 'black');
    return b;
  };

  test('getTopMoves bewertet den gespielten Zug immer mit', async () => {
    const quiet = move([8, 4], [8, 3]);
    const rules = { castling: 0, ep: -1 };
    const out = await getTopMoves(position(), 'white', 99, 3, 1000, undefined, rules, quiet);
    expect(out[0].move).toMatchObject(move([8, 7], [1, 7]));
    const own = out.find(r => r.move!.from.c === 4 && r.move!.to.c === 3 && r.move!.to.r === 8);
    expect(own).toBeDefined();
    expect(out[0].score - own!.score).toBeGreaterThan(500);
  });

  test('bewertet den gespielten Zug auch, wenn die Zeit schon um ist', async () => {
    const rules = { castling: 0, ep: -1 };
    // Jeder Blick auf die Uhr kostet gleich viel, unabhängig vom Rechner.
    let now = 0;
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => (now += 120));
    try {
      const played = [
        move([8, 4], [8, 3]),
        move([8, 4], [7, 4]),
        move([8, 7], [4, 7]),
        move([8, 7], [8, 8]),
      ];
      for (const own of played) {
        const out = await getTopMoves(position(), 'white', 99, 3, 1000, undefined, rules, own);
        expect(out.map(r => r.move)).toContainEqual(expect.objectContaining(own));
      }
    } finally {
      clock.mockRestore();
    }
  });

  test('erkennt den verpassten Damengewinn', async () => {
    const history = [entry('white', move([8, 4], [8, 3]), 'k')];
    const search = (r: ReviewRequest) =>
      getTopMoves(r.board, r.color, 99, 3, 1000, undefined, r.rules, r.include);
    const out = await reviewGame({ history, states: [position()], colors: ['white'], search });
    expect(history[0].classification).toBe('blunder');
    expect(out[0].best).toEqual(move([8, 7], [1, 7]));
  });
});
