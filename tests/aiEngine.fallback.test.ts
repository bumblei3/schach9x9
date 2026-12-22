// @vitest-environment node
import { describe, test, expect } from 'vitest';
import { createEmptyBoard } from '../js/gameEngine.js';
import { getBestMove, getBestMoveDetailed, getTopMoves } from '../js/aiEngine.js';
import { rulesFromPosition } from '../js/ai/ruleState.js';
import type { Board } from '../js/types/core.js';

function stalemateBoard(): Board {
  const board = createEmptyBoard();
  board[0][0] = { type: 'k', color: 'white', hasMoved: false };
  board[8][4] = { type: 'k', color: 'black', hasMoved: false };
  board[1][2] = { type: 'q', color: 'black', hasMoved: true };
  return board;
}

function sparseBoard(): Board {
  const board = createEmptyBoard();
  board[8][4] = { type: 'k', color: 'white', hasMoved: false };
  board[0][4] = { type: 'k', color: 'black', hasMoved: false };
  board[4][4] = { type: 'r', color: 'white', hasMoved: true };
  board[2][2] = { type: 'q', color: 'white', hasMoved: true };
  return board;
}

describe('aiEngine — no-move position', () => {
  test('detailed search returns a null move and getBestMove maps it to null', async () => {
    const board = stalemateBoard();

    const detailed = await getBestMoveDetailed(board, 'white', 2, {});
    expect(detailed).not.toBeNull();
    expect(detailed!.move).toBeNull();

    await expect(getBestMove(board, 'white')).resolves.toBeNull();
  });
});

describe('aiEngine — explicit rule state', () => {
  test('getBestMoveDetailed installs the caller-provided rules and searches', async () => {
    const board = sparseBoard();
    const rules = rulesFromPosition(board, null);

    const result = await getBestMoveDetailed(board, 'white', 2, {}, undefined, rules);

    expect(result).not.toBeNull();
    expect(result!.move).not.toBeNull();
    expect(result!.move!.from).toBeDefined();
    expect(result!.move!.to).toBeDefined();
  });
});

describe('aiEngine.getTopMoves — guaranteed quick-eval fallback', () => {
  test('a budget below the 50ms candidate threshold falls back to quick-eval scores', async () => {
    const board = sparseBoard();

    const top = await getTopMoves(board, 'white', 3, 2, 40);

    expect(top).toHaveLength(3);
    for (const entry of top) {
      expect(entry.move).not.toBeNull();
      expect(Number.isFinite(entry.score)).toBe(true);
      expect(entry.nodes).toBe(0);
      expect(entry.depth).toBe(2);
    }
    expect(top[0].score).toBeGreaterThanOrEqual(top[1].score);
    expect(top[1].score).toBeGreaterThanOrEqual(top[2].score);
  });
});
