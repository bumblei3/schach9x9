import { expect, test } from 'vitest';
import { detectPins } from '../../js/tutor/TacticsDetector.js';

function pins(from: [number, number], target: [number, number], king: [number, number], size = 9) {
  const board: any[][] = Array.from({ length: size }, () => Array(size).fill(null));
  board[from[0]][from[1]] = { type: 'c', color: 'white' };
  board[target[0]][target[1]] = { type: 'p', color: 'black' };
  board[king[0]][king[1]] = { type: 'k', color: 'black' };
  const game = { board, getValidMoves: () => [{ r: target[0], c: target[1] }] } as any;
  const analyzer = { getPieceName: (type: string) => type } as any;
  return detectPins(game, analyzer, { r: from[0], c: from[1] }, 'white').length;
}

test('ein Turmzug des Kanzlers fesselt, ein Springersprung nicht', () => {
  expect(pins([6, 4], [1, 4], [0, 4])).toBe(1);
  expect(pins([6, 4], [4, 5], [3, 6])).toBe(0);
});

test('die Linie endet auch auf 8×8 am Brettrand', () => {
  expect(pins([2, 4], [6, 4], [0, 0], 8)).toBe(0);
});
