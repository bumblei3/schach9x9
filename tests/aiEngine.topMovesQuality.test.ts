// @vitest-environment node
/**
 * Ein Tipp muss den vorgeschlagenen Zug bewerten. Vorher wurde für jeden
 * Kandidaten die unveränderte Stellung durchsucht: Alle bekamen denselben Wert,
 * und oben stand, was am meisten schlägt, auch mit Verlust der Dame.
 */
import { describe, expect, test } from 'vitest';
import { getTopMoves } from '../js/aiEngine.js';
import { createEmptyBoard } from '../js/gameEngine.js';
import type { Board, PieceType, Player } from '../js/types/core.js';

type Placement = [number, number, PieceType, Player];
function boardWith(...pieces: Placement[]): Board {
  const board = createEmptyBoard();
  for (const [r, c, type, color] of pieces) {
    board[r][c] = { type, color, hasMoved: true } as Board[number][number];
  }
  return board;
}
const KINGS: Placement[] = [
  [8, 4, 'k', 'white'],
  [0, 4, 'k', 'black'],
];

describe('getTopMoves bewertet die Stellung nach dem Zug', () => {
  test.each([2, 4, 6])('gibt die Dame nicht für einen gedeckten Bauern (Tiefe %i)', async depth => {
    const board = boardWith(
      ...KINGS,
      [4, 3, 'q', 'white'],
      [2, 3, 'p', 'black'],
      [1, 2, 'p', 'black'],
      [1, 3, 'r', 'black']
    );
    const before = JSON.stringify(board);
    const top = await getTopMoves(board, 'white', 8, depth, 8000);
    const losing = top.findIndex(m => m.move!.to.r === 2 && m.move!.to.c === 3);
    expect(top[0].score - (losing < 0 ? -Infinity : top[losing].score)).toBeGreaterThan(400);
    expect(new Set(top.map(m => m.score)).size).toBeGreaterThan(1);
    expect(JSON.stringify(board)).toBe(before);
  });

  test('nimmt eine ungedeckte Dame', async () => {
    const board = boardWith(...KINGS, [4, 3, 'r', 'white'], [4, 7, 'q', 'black']);
    const [best, second] = await getTopMoves(board, 'white', 3, 4, 8000);
    expect(best.move).toMatchObject({ from: { r: 4, c: 3 }, to: { r: 4, c: 7 } });
    expect(best.score).toBeGreaterThan(second.score);
  });

  test('setzt matt, auch wenn der Mattzug still ist', async () => {
    const board = boardWith(
      [8, 4, 'k', 'white'],
      [0, 8, 'k', 'black'],
      [1, 0, 'r', 'white'],
      [7, 1, 'r', 'white']
    );
    const [best] = await getTopMoves(board, 'white', 3, 4, 8000);
    expect(best.move).toMatchObject({ from: { r: 7, c: 1 }, to: { r: 0, c: 1 } });
  });

  test('gilt auch für Schwarz', async () => {
    const board = boardWith(...KINGS, [4, 3, 'r', 'black'], [4, 7, 'q', 'white']);
    const [best] = await getTopMoves(board, 'black', 3, 4, 8000);
    expect(best.move).toMatchObject({ from: { r: 4, c: 3 }, to: { r: 4, c: 7 } });
  });
});
