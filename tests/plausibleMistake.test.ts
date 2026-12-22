// @vitest-environment node
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { getPlausibleMistake, getTopMoves } from '../js/aiEngine.js';
import { resetRules } from '../js/ai/MoveGenerator.js';
import {
  COLOR_BLACK,
  COLOR_WHITE,
  PIECE_KING,
  PIECE_PAWN,
  PIECE_QUEEN,
  PIECE_ROOK,
} from '../js/ai/BoardDefinitions.js';
import { BOARD_VARIANTS, setBoardVariant } from '../js/config.js';

function place(pieces: [number, number, number][]): never {
  const board = new Int8Array(81);
  for (const [row, col, piece] of pieces) board[row * 9 + col] = piece;
  return board as never;
}

describe('getPlausibleMistake', () => {
  beforeEach(() => {
    setBoardVariant(BOARD_VARIANTS.SCHACH9X9);
    resetRules();
    // Uhr anhalten: Unter Last brach die Suche früher ab und bewertete anders als
    // der Vergleichswert unten. So rechnet sie immer bis zur vollen Tiefe.
    const now = performance.now();
    vi.spyOn(performance, 'now').mockReturnValue(now);
  });

  afterEach(() => vi.restoreAllMocks());

  // Die Dame kann einen freien Turm nehmen oder einen gedeckten Bauern.
  const board = place([
    [8, 4, COLOR_WHITE | PIECE_KING],
    [4, 4, COLOR_WHITE | PIECE_QUEEN],
    [4, 0, COLOR_BLACK | PIECE_ROOK],
    [2, 4, COLOR_BLACK | PIECE_PAWN],
    [1, 3, COLOR_BLACK | PIECE_PAWN],
    [0, 8, COLOR_BLACK | PIECE_KING],
  ]);

  test('kostet mindestens einen halben Bauern und höchstens maxLoss', async () => {
    const top = await getTopMoves(board, 'white', 8, 3);
    for (const maxLoss of [600, 2000]) {
      for (let i = 0; i < 10; i++) {
        const mistake = await getPlausibleMistake(board, 'white', maxLoss);
        if (!mistake) continue;
        const loss = top[0].score - mistake.score;
        expect(loss).toBeGreaterThanOrEqual(50);
        expect(loss).toBeLessThanOrEqual(maxLoss);
      }
    }
    expect(await getPlausibleMistake(board, 'white', 2000)).not.toBeNull();
  });

  test('ohne passenden Fehler kommt null', async () => {
    expect(await getPlausibleMistake(board, 'white', 40)).toBeNull();
  });
});
