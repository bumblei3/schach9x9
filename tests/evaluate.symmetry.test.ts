import { afterEach, describe, expect, test } from 'vitest';
import { BOARD_VARIANTS, setBoardVariant } from '../js/config.js';
import { evaluate } from '../js/evaluate.js';
import { getAllLegalMoves, makeMove, setRules } from '../js/ai/MoveGenerator.js';
import {
  COLOR_BLACK,
  COLOR_MASK,
  COLOR_WHITE,
  PIECE_ANGEL,
  PIECE_ARCHBISHOP,
  PIECE_BISHOP,
  PIECE_CHANCELLOR,
  PIECE_KING,
  PIECE_KNIGHT,
  PIECE_NIGHTRIDER,
  PIECE_PAWN,
  PIECE_QUEEN,
  PIECE_ROOK,
  TYPE_MASK,
} from '../js/ai/BoardDefinitions.js';
import { computeZobristHash } from '../js/ai/transpositionTable.js';

/** Die Suche fragt mal für Weiß, mal für Schwarz. Beide müssen dasselbe Maß bekommen. */

const TEMPO = 10;
const BACK_8 = [
  PIECE_ROOK,
  PIECE_KNIGHT,
  PIECE_BISHOP,
  PIECE_QUEEN,
  PIECE_KING,
  PIECE_BISHOP,
  PIECE_CHANCELLOR,
  PIECE_ROOK,
];
const BACK_9 = [...BACK_8.slice(0, 7), PIECE_NIGHTRIDER, PIECE_ARCHBISHOP];

function randomGames(size: number, back: number[], check: (board: Int8Array) => void): void {
  let seed = 7;
  const random = (n: number): number => (seed = (seed * 48271) % 2147483647) % n;
  for (let game = 0; game < 25; game++) {
    const board = new Int8Array(size * size);
    back.forEach((piece, col) => {
      board[col] = COLOR_BLACK | piece;
      board[size + col] = COLOR_BLACK | PIECE_PAWN;
      board[size * (size - 2) + col] = COLOR_WHITE | PIECE_PAWN;
      board[size * (size - 1) + col] = COLOR_WHITE | piece;
    });
    for (let ply = 0; ply < 60; ply++) {
      setRules({ castling: 0, ep: -1, thirdRank: 0 });
      const moves = getAllLegalMoves(board, ply % 2 ? 'black' : 'white');
      if (moves.length === 0) break;
      makeMove(board, moves[random(moves.length)]);
      check(board);
    }
  }
}

function swapColors(board: Int8Array, size: number): Int8Array {
  const out = new Int8Array(board.length);
  board.forEach((piece, sq) => {
    if (!piece) return;
    const color = (piece & COLOR_MASK) === COLOR_WHITE ? COLOR_BLACK : COLOR_WHITE;
    out[(size - 1 - Math.floor(sq / size)) * size + (sq % size)] = (piece & TYPE_MASK) | color;
  });
  return out;
}

afterEach(() => setBoardVariant(BOARD_VARIANTS.SCHACH9X9));

describe.each([
  ['8×8', BOARD_VARIANTS.STANDARD_8X8, 8, BACK_8],
  ['9×9', BOARD_VARIANTS.SCHACH9X9, 9, BACK_9],
] as const)('Bewertung auf %s', (_name, variant, size, back) => {
  test('ist für beide Farben gleich', () => {
    setBoardVariant(variant);
    randomGames(size, [...back], board => {
      const white = evaluate(board, COLOR_WHITE);
      expect(evaluate(swapColors(board, size), COLOR_BLACK)).toBe(white);
      // Klar gewonnene Endspiele kennen keinen Bonus für den, der am Zug ist.
      expect([0, 2 * TEMPO]).toContain(white + evaluate(board, COLOR_BLACK));
    });
  });

  test('ein weiter Freibauer hilft dem, dem er gehört', () => {
    setBoardVariant(variant);
    const board = new Int8Array(size * size);
    board[0] = COLOR_BLACK | PIECE_KING;
    board[size * size - 1] = COLOR_WHITE | PIECE_KING;
    board[size * 5 + 3] = COLOR_BLACK | PIECE_PAWN;
    const far = evaluate(board, COLOR_BLACK);
    board[size * 5 + 3] = 0;
    board[size * 2 + 3] = COLOR_BLACK | PIECE_PAWN;
    expect(far).toBeGreaterThan(evaluate(board, COLOR_BLACK));
  });
});

test('der Suchspeicher unterscheidet jede Figur und ihren Platz', () => {
  const pieces = [...new Set([...BACK_9, PIECE_PAWN, PIECE_ANGEL])];
  const hashes = pieces.flatMap(piece =>
    [30, 31].map(sq => {
      const board = new Int8Array(81);
      board[sq] = COLOR_WHITE | piece;
      const { low, high } = computeZobristHash(board, COLOR_WHITE);
      return `${low}:${high}`;
    })
  );
  expect(new Set(hashes).size).toBe(pieces.length * 2);
});
