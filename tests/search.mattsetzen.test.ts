// @vitest-environment node
import { beforeEach, describe, expect, test } from 'vitest';
import { getBestMoveDetailed } from '../js/aiEngine.js';
import { getAllLegalMoves, isInCheck, makeMove, resetRules } from '../js/ai/MoveGenerator.js';
import {
  COLOR_BLACK,
  COLOR_WHITE,
  PIECE_BISHOP,
  PIECE_KING,
  PIECE_PAWN,
  PIECE_QUEEN,
  PIECE_ROOK,
} from '../js/ai/BoardDefinitions.js';
import { BOARD_VARIANTS, setBoardVariant } from '../js/config.js';
import { clearTranspositionTable } from '../js/ai/transpositionTable.js';
import { evaluate } from '../js/evaluate.js';

function place(pieces: [number, number, number][]): Int8Array {
  const board = new Int8Array(81);
  for (const [row, col, piece] of pieces) board[row * 9 + col] = piece;
  return board;
}

/** Weiß gewinnt, Schwarz wehrt sich mit derselben Suche. Züge bis zum Matt. */
async function movesToMate(board: Int8Array, depth: number, limit: number): Promise<number> {
  let side: 'white' | 'black' = 'white';
  for (let ply = 0; ply < limit * 2; ply++) {
    const legal = getAllLegalMoves(board, side);
    if (legal.length === 0) {
      const mated = side === 'black' && isInCheck(board, COLOR_BLACK);
      return mated ? Math.ceil(ply / 2) : Infinity;
    }
    const { move } = (await getBestMoveDetailed(board as never, side, depth, {}))!;
    const from = move!.from.r * 9 + move!.from.c;
    const to = move!.to.r * 9 + move!.to.c;
    makeMove(
      board,
      legal.find(m => m.from === from && m.to === to)!
    );
    side = side === 'white' ? 'black' : 'white';
  }
  return Infinity;
}

describe('Mattsetzen', () => {
  beforeEach(() => {
    setBoardVariant(BOARD_VARIANTS.SCHACH9X9);
    resetRules();
  });

  test('Dame und Turm setzen auch auf Tiefe 2 matt', async () => {
    const board = place([
      [4, 1, COLOR_WHITE | PIECE_KING],
      [8, 7, COLOR_WHITE | PIECE_QUEEN],
      [3, 2, COLOR_WHITE | PIECE_ROOK],
      [4, 5, COLOR_BLACK | PIECE_KING],
    ]);
    expect(await movesToMate(board, 2, 20)).toBeLessThanOrEqual(20);
  }, 30000);

  test('Dame allein setzt auf Tiefe 2 matt', async () => {
    const board = place([
      [3, 1, COLOR_WHITE | PIECE_KING],
      [7, 7, COLOR_WHITE | PIECE_QUEEN],
      [5, 4, COLOR_BLACK | PIECE_KING],
    ]);
    expect(await movesToMate(board, 2, 40)).toBeLessThanOrEqual(40);
  }, 30000);

  test('die Bewertung bleibt bei großem Vorsprung nicht an einer Grenze hängen', async () => {
    // Früher: genau 500 je Tiefe, egal wie viel Material da ist.
    const board = place([
      [8, 4, COLOR_WHITE | PIECE_KING],
      [8, 0, COLOR_WHITE | PIECE_QUEEN],
      [8, 8, COLOR_WHITE | PIECE_QUEEN],
      [7, 1, COLOR_WHITE | PIECE_ROOK],
      [0, 4, COLOR_BLACK | PIECE_KING],
      [1, 4, COLOR_BLACK | PIECE_PAWN],
    ]);
    const result = await getBestMoveDetailed(board as never, 'white', 2, {});
    expect(result!.score).toBeGreaterThan(1000);
  });

  test('frühere Suchen ändern das Ergebnis nicht', async () => {
    // Der Suchspeicher überlebte: Werte aus Sicht der anderen Seite, dazu deren Züge.
    const board = place([
      [8, 4, COLOR_WHITE | PIECE_KING],
      [6, 3, COLOR_WHITE | PIECE_ROOK],
      [6, 6, COLOR_WHITE | PIECE_PAWN],
      [0, 4, COLOR_BLACK | PIECE_KING],
      [2, 5, COLOR_BLACK | PIECE_ROOK],
      [2, 2, COLOR_BLACK | PIECE_PAWN],
    ]);
    clearTranspositionTable();
    const fresh = await getBestMoveDetailed(board as never, 'white', 3, {});
    for (const side of ['black', 'white', 'black'] as const) {
      await getBestMoveDetailed(board as never, side, 5, {});
    }
    const again = await getBestMoveDetailed(board as never, 'white', 3, {});
    expect(again!.score).toBe(fresh!.score);
    expect(again!.move).toEqual(fresh!.move);
    expect(again!.nodes).toBe(fresh!.nodes);
  });

  describe('evaluate im gewonnenen Endspiel', () => {
    const withKing = (row: number, col: number, extra: [number, number, number][] = []) =>
      evaluate(
        place([
          [4, 2, COLOR_WHITE | PIECE_KING],
          [8, 8, COLOR_WHITE | PIECE_QUEEN],
          [row, col, COLOR_BLACK | PIECE_KING],
          ...extra,
        ]),
        COLOR_WHITE
      );

    test('der gegnerische König am Rand ist besser als in der Mitte', () => {
      expect(withKing(0, 2)).toBeGreaterThan(withKing(4, 6));
    });

    test('Läufer beim eigenen König sind besser als weit weg', () => {
      const withBishops = (a: [number, number], b: [number, number]) =>
        evaluate(
          place([
            [4, 4, COLOR_WHITE | PIECE_KING],
            [...a, COLOR_WHITE | PIECE_BISHOP],
            [...b, COLOR_WHITE | PIECE_BISHOP],
            [1, 4, COLOR_BLACK | PIECE_KING],
          ]),
          COLOR_WHITE
        );
      expect(withBishops([4, 3], [4, 5])).toBeGreaterThan(withBishops([8, 0], [8, 7]));
    });

    test('beide Farben sehen dieselbe Stellung mit umgekehrtem Vorzeichen', () => {
      const board = place([
        [4, 2, COLOR_BLACK | PIECE_KING],
        [8, 8, COLOR_BLACK | PIECE_ROOK],
        [0, 2, COLOR_WHITE | PIECE_KING],
      ]);
      expect(evaluate(board, COLOR_BLACK)).toBe(-evaluate(board, COLOR_WHITE));
      expect(evaluate(board, COLOR_BLACK)).toBeGreaterThan(500);
    });
  });
});
