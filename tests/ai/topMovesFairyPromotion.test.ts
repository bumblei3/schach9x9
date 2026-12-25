import { afterEach, describe, expect, test } from 'vitest';
import { getTopMoves } from '../../js/aiEngine.js';
import { setBoardVariant } from '../../js/config.js';

// Der Spieler darf in Engel, Kanzler und Erzbischof umwandeln, der Zuggenerator
// kennt nur Dame, Turm, Läufer und Springer. Die Bewertung stürzte dann ab.
afterEach(() => setBoardVariant('9x9'));

type Board = Parameters<typeof getTopMoves>[0];

function promotionBoard(size: number): Board {
  const board: ({ type: string; color: string; hasMoved?: boolean } | null)[][] = Array.from(
    { length: size },
    () => Array(size).fill(null)
  );
  board[1][4] = { type: 'p', color: 'white', hasMoved: true };
  board[3][0] = { type: 'k', color: 'black' };
  board[size - 1][size - 1] = { type: 'k', color: 'white' };
  return board as Board;
}

describe('getTopMoves bewertet die gespielte Umwandlung', () => {
  for (const [variant, size] of [
    ['9x9', 9],
    ['8x8', 8],
  ] as const) {
    test.each(['q', 'e', 'c', 'a', 'r', 'b', 'n'])(`${variant}: %s`, async promotion => {
      setBoardVariant(variant);
      const from = { r: 1, c: 4 };
      const to = { r: 0, c: 4 };
      const moves = await getTopMoves(
        promotionBoard(size),
        'white',
        99,
        2,
        400,
        undefined,
        undefined,
        { from, to, promotion }
      );
      const own = moves.find(m => m.move?.promotion === promotion);
      expect(own?.move).toMatchObject({ from, to });
      expect(Number.isFinite(own?.score)).toBe(true);
    });
  }

  test('Der Engel zählt mehr als der Springer', async () => {
    const from = { r: 1, c: 4 };
    const to = { r: 0, c: 4 };
    const score = async (promotion: string) =>
      (
        await getTopMoves(promotionBoard(9), 'white', 99, 2, 400, undefined, undefined, {
          from,
          to,
          promotion,
        })
      ).find(m => m.move?.promotion === promotion)!.score;
    expect(await score('e')).toBeGreaterThan(await score('n'));
  });

  test('ein unmöglicher Zug führt nicht zum Absturz', async () => {
    const include = { from: { r: 5, c: 5 }, to: { r: 4, c: 5 }, promotion: 'e' };
    const moves = await getTopMoves(
      promotionBoard(9),
      'white',
      3,
      2,
      300,
      undefined,
      undefined,
      include
    );
    expect(moves.length).toBeGreaterThan(0);
  });
});
