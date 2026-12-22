import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { createJsSearch } from '../js/search.js';
import { getBestMoveDetailed, positionKey } from '../js/aiEngine.js';
import { getBoardHash } from '../js/move/MoveValidator.js';
import { getAllLegalMoves, makeMove, resetRules } from '../js/ai/MoveGenerator.js';
import {
  COLOR_BLACK,
  COLOR_WHITE,
  PIECE_ARCHBISHOP,
  PIECE_BISHOP,
  PIECE_KING,
  PIECE_KNIGHT,
  PIECE_PAWN,
  PIECE_QUEEN,
  PIECE_ROOK,
} from '../js/ai/BoardDefinitions.js';
import { BOARD_VARIANTS, setBoardVariant } from '../js/config.js';

/** Die Engine nimmt auch Zahlenbretter, so schickt sie der Controller. */
const bestMove = (board: Int8Array, seen?: string[]) =>
  getBestMoveDetailed(board as never, 'white', 3, {}, undefined, undefined, seen);

function place(pieces: [number, number, number][]): Int8Array {
  const board = new Int8Array(81);
  for (const [row, col, piece] of pieces) board[row * 9 + col] = piece;
  return board;
}

const LETTERS: Record<string, number> = {
  p: PIECE_PAWN,
  n: PIECE_KNIGHT,
  b: PIECE_BISHOP,
  r: PIECE_ROOK,
  q: PIECE_QUEEN,
  k: PIECE_KING,
  a: PIECE_ARCHBISHOP,
};

/** Ausgeglichene Stellung aus der Messung, Weiß am Zug. Großbuchstaben sind Weiß. */
function openPosition(): Int8Array {
  const rows = [
    'rnbqkb.ra',
    '..ppnp..p',
    'p...p..p.',
    '.p....p..',
    'P........',
    '.......P.',
    'N.....A..',
    'RPPPPPP.P',
    '..BQKBNR.',
  ];
  return Int8Array.from(rows.join(''), ch => {
    if (ch === '.') return 0;
    const color = ch === ch.toLowerCase() ? COLOR_BLACK : COLOR_WHITE;
    return color | LETTERS[ch.toLowerCase()];
  });
}

describe('Engine-Fehler aus der Stufenmessung', () => {
  beforeEach(() => {
    setBoardVariant(BOARD_VARIANTS.SCHACH9X9);
    resetRules();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('Tiefe 6 meldet keinen Gewinn, den es nicht gibt', async () => {
    // Früher: ProbCut brach ab und gab den Startwert 30000 zurück.
    const result = await createJsSearch().run(openPosition(), 'white', 6);
    expect(result.move).not.toBeNull();
    expect(Math.abs(result.score)).toBeLessThan(1000);
  }, 30000);

  test('nach Ablauf der Zeit endet die Suche sofort, auch in Schlagfolgen', async () => {
    // Die Uhr steht zehn Abfragen lang und springt dann über das Limit.
    let calls = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (++calls <= 10 ? 0 : 1e6));
    const board = openPosition();
    const before = board.slice();
    const result = await createJsSearch().run(board, 'white', 5, undefined, 1000);
    // Die erste Abfrage nach dem Sprung beendet alles. Früher lief die Iteration weiter.
    expect(calls).toBe(11);
    expect(board).toEqual(before);
    expect(getAllLegalMoves(board, 'white')).toContainEqual(result.move);
  });

  test('läuft die Zeit vor der ersten Bewertung ab, gibt es trotzdem einen Zug', async () => {
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (now += 1000));
    const result = await createJsSearch().run(openPosition(), 'white', 4, undefined, 1);
    expect(result.move).not.toBeNull();
  });

  describe('Stellungswiederholung', () => {
    // Weiß hat einen Turm mehr.
    const winning = (): Int8Array =>
      place([
        [8, 4, COLOR_WHITE | PIECE_KING],
        [5, 0, COLOR_WHITE | PIECE_ROOK],
        [6, 7, COLOR_WHITE | PIECE_PAWN],
        [0, 4, COLOR_BLACK | PIECE_KING],
        [2, 7, COLOR_BLACK | PIECE_PAWN],
      ]);
    const after = (
      board: Int8Array,
      move: { from: { r: number; c: number }; to: { r: number; c: number } }
    ) => {
      const next = board.slice();
      const legal = getAllLegalMoves(next, 'white').find(
        m => m.from === move.from.r * 9 + move.from.c && m.to === move.to.r * 9 + move.to.c
      )!;
      makeMove(next, legal);
      return positionKey(next);
    };

    test('die bessere Seite weicht einer schon gespielten Stellung aus', async () => {
      const board = winning();
      const first = await bestMove(board);
      const seen = after(board, first!.move!);
      const second = await bestMove(board, [seen]);
      expect(after(board, second!.move!)).not.toBe(seen);
      expect(second!.score).toBeGreaterThan(200);
    });

    test('die schlechtere Seite nimmt das Remis', async () => {
      const board = winning();
      for (let i = 0; i < 81; i++) if (board[i]) board[i] ^= COLOR_WHITE | COLOR_BLACK;
      const kingMove = getAllLegalMoves(board, 'white').at(-1)!;
      const next = board.slice();
      makeMove(next, kingMove);
      const seen = positionKey(next);
      const result = await bestMove(board, [seen]);
      expect(after(board, result!.move!)).toBe(seen);
      expect(result!.score).toBe(0);
    });

    test('positionKey und getBoardHash stimmen überein', () => {
      const board = Array.from({ length: 9 }, () => Array(9).fill(null));
      board[0][4] = { type: 'k', color: 'black' };
      board[3][2] = { type: 'j', color: 'white' };
      board[8][8] = { type: 'a', color: 'white' };
      const ints = place([
        [0, 4, COLOR_BLACK | PIECE_KING],
        [8, 8, COLOR_WHITE | PIECE_ARCHBISHOP],
      ]);
      const withoutRider = board.map(row => row.map(p => (p?.type === 'j' ? null : p)));
      expect(positionKey(ints)).toBe(getBoardHash({ board: withoutRider, boardSize: 9 } as never));
    });
  });
});
