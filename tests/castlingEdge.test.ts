import { describe, expect, test } from 'vitest';
import { Game } from '../js/gameEngine.js';
import { analyzeMoveWithExplanation } from '../js/tutor/MoveAnalyzer.js';

/** Leeres Brett mit Königen und unbewegten Türmen in den Ecken der untersten Reihe. */
function rooksInCorners(mode: string, kingCol: number): any {
  const game = new Game(0, mode as any) as any;
  const last = game.boardSize - 1;
  game.board = game.board.map((row: unknown[]) => row.map(() => null));
  game.board[last][kingCol] = { type: 'k', color: 'white', hasMoved: false };
  game.board[last][0] = { type: 'r', color: 'white', hasMoved: false };
  game.board[last][last] = { type: 'r', color: 'white', hasMoved: false };
  game.board[0][4] = { type: 'k', color: 'black', hasMoved: true };
  return game;
}

describe('Rochade am Brettrand', () => {
  test.each([
    ['standard8x8', 5],
    ['standard8x8', 3],
    ['classic', 5],
    ['classic', 3],
  ])('die Erklärung eines Königszugs lässt die Türme stehen (%s, Spalte %i)', (mode, col) => {
    const game = rooksInCorners(mode, 4);
    const last = game.boardSize - 1;
    const before = JSON.stringify(game.board);
    analyzeMoveWithExplanation(game, { from: { r: last, c: 4 }, to: { r: last, c: col } }, 0, 0);
    expect(JSON.stringify(game.board)).toBe(before);
  });

  test.each([
    ['standard8x8', 1],
    ['standard8x8', 5],
    ['standard8x8', 6],
    ['classic', 1],
    ['classic', 2],
    ['classic', 6],
    ['classic', 7],
  ])('kein Zug auf den Turm oder vom Brett (%s, König auf Spalte %i)', (mode, col) => {
    const game = rooksInCorners(mode, col);
    const last = game.boardSize - 1;
    const before = JSON.stringify(game.board);
    const moves = game.getValidMoves(last, col, game.board[last][col]);
    expect(moves.filter((m: any) => m.c < 0 || m.c > last || game.board[m.r][m.c])).toEqual([]);
    expect(JSON.stringify(game.board)).toBe(before);
  });

  test.each(['standard8x8', 'classic'])('von der Mitte bleiben beide Rochaden (%s)', mode => {
    const game = rooksInCorners(mode, 4);
    const last = game.boardSize - 1;
    const cols = game.getValidMoves(last, 4, game.board[last][4]).map((m: any) => m.c);
    expect(cols).toEqual(expect.arrayContaining([2, 6]));
  });
});
