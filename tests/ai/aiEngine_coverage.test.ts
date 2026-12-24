// @vitest-environment node
import { describe, test, expect, beforeEach, vi } from 'vitest';
import * as aiEngine from '../../js/aiEngine.js';
import { createEmptyBoard } from '../../js/gameEngine.js';

import { COLOR_WHITE } from '../../js/ai/BoardDefinitions';
// Mock Worker for aiEngine
class MockWorker {
  onmessage: ((e: any) => void) | null = null;
  postMessage = vi.fn(msg => {
    // Automatically respond to requests with id
    if (msg.id !== undefined) {
      setTimeout(() => {
        if (this.onmessage) {
          this.onmessage({
            data: {
              type: msg.type === 'getBestMove' ? 'bestMove' : 'payload',
              id: msg.id,
              data: { move: { from: { r: 1, c: 1 }, to: { r: 1, c: 2 } }, score: 100 },
            },
          } as any);
        }
      }, 0);
    }
  });
  terminate = vi.fn();
  addEventListener = vi.fn((type, handler) => {
    if (type === 'message') this.onmessage = handler;
  });
}

// @ts-ignore
global.Worker = MockWorker;
// @ts-ignore
global.window = global;

describe('AIEngine Coverage Boost', () => {
  let board: any;

  beforeEach(() => {
    board = createEmptyBoard();
    vi.clearAllMocks();
  });

  test('convertBoardToInt handles Int8Array input', () => {
    const intArray = new Int8Array(81);
    const result = aiEngine.convertBoardToInt(intArray as any);
    expect(result).toBe(intArray);
  });

  test('makeMove and undoMove should maintain board state', () => {
    board[1][1] = { type: 'p', color: 'white' };
    board[1][2] = { type: 'n', color: 'black' };

    const move = { from: { r: 1, c: 1 }, to: { r: 1, c: 2 } };
    const undoInfo = aiEngine.makeMove(board, move);

    expect(board[1][1]).toBeNull();
    expect(board[1][2]).toEqual({ type: 'p', color: 'white', hasMoved: true });

    aiEngine.undoMove(board, undoInfo);

    expect(board[1][1]).toEqual({ type: 'p', color: 'white', hasMoved: true });
    expect(board[1][2]).toEqual({ type: 'n', color: 'black' });
  });

  test('getParamsForElo coverage', () => {
    expect(aiEngine.getParamsForElo(800).maxDepth).toBe(3);
    expect(aiEngine.getParamsForElo(1200).maxDepth).toBe(4);
    expect(aiEngine.getParamsForElo(1600).maxDepth).toBe(5);
    expect(aiEngine.getParamsForElo(2000).maxDepth).toBe(6);
    expect(aiEngine.getParamsForElo(2400).maxDepth).toBe(7);
  });

  test('getBestMove - success path', async () => {
    board[0][0] = { type: 'k', color: 'white' };
    board[8][8] = { type: 'k', color: 'black' };
    const result = await aiEngine.getBestMove(board, 'white', 1, 'hard', { elo: 2500 });
    expect(result).toBeDefined();
  }, 30000);

  test('getBestMoveDetailed with Elo config', async () => {
    board[0][0] = { type: 'k', color: 'white' };
    board[8][8] = { type: 'k', color: 'black' };
    const result = await aiEngine.getBestMoveDetailed(board, 'white', 1, { elo: 2500 });
    expect(result).toBeDefined();
  }, 30000);

  test('isInCheck and isSquareAttacked', () => {
    board[4][4] = { type: 'k', color: 'white' };
    board[4][3] = { type: 'r', color: 'black' }; // Attacking on same rank

    expect(aiEngine.isInCheck(board, 'white')).toBe(true);
    expect(aiEngine.isSquareAttacked(board, 4, 4, 'black')).toBe(true);

    // Test non-attacked square
    expect(aiEngine.isSquareAttacked(board, 0, 0, 'black')).toBe(false);
  });

  test('findKing edge cases', () => {
    board[0][0] = { type: 'k', color: 'white' };
    expect(aiEngine.findKing(board, 'white')).toEqual({ r: 0, c: 0 });
    expect(aiEngine.findKing(board, 'black')).toBeNull(); // King not found
  });

  test('setProgressCallback coverage', () => {
    aiEngine.setProgressCallback(null as any);
    const cb = () => {};
    aiEngine.setProgressCallback(cb as any);
    expect(() => aiEngine.setProgressCallback(cb as any)).not.toThrow();
  });

  test('computeZobristHash coverage', () => {
    expect(aiEngine.computeZobristHash(board, COLOR_WHITE)).toEqual({ low: 0, high: 0 });
  });
});

describe('AIEngine: Züge der Feenfiguren', () => {
  test('getAllLegalMoves for special pieces (Knight jumps)', () => {
    const board = Array(9)
      .fill(null)
      .map(() => Array(9).fill(null));
    // Archbishop at center
    board[4][4] = { type: 'a', color: 'white' } as any;
    // Place king so moves are legal
    board[8][0] = { type: 'k', color: 'white' } as any;

    // Place some enemies and friends at knight jump distances
    board[2][3] = { type: 'p', color: 'black' } as any; // Enemy
    board[2][5] = { type: 'p', color: 'white' } as any; // Friend

    const moves = aiEngine.getAllLegalMoves(board as any, 'white');
    const toPositions = moves.map(m => `${m.to.r},${m.to.c}`);

    expect(toPositions).toContain('2,3'); // Knight jump capture
    expect(toPositions).not.toContain('2,5'); // Knight jump blocked by friend
    expect(toPositions).toContain('3,2'); // Empty square jump
  });

  test('pawn double jump (hasMoved: false)', () => {
    const board = Array(9)
      .fill(null)
      .map(() => Array(9).fill(null));
    board[6][0] = { type: 'p', color: 'white', hasMoved: false } as any;
    board[8][4] = { type: 'k', color: 'white' } as any;
    const moves = aiEngine.getAllLegalMoves(board as any, 'white');
    const toPositions = moves.map(m => `${m.to.r},${m.to.c}`);
    expect(toPositions).toContain('4,0'); // Double jump
  });

  test('Angel (E) moves (Queen + Knight)', () => {
    const board = Array(9)
      .fill(null)
      .map(() => Array(9).fill(null));
    board[4][4] = { type: 'e', color: 'white' } as any;
    board[8][4] = { type: 'k', color: 'white' } as any;
    const moves = aiEngine.getAllLegalMoves(board as any, 'white');
    const toPositions = moves.map(m => `${m.to.r},${m.to.c}`);
    // Diagonals (Bishop-like)
    expect(toPositions).toContain('0,0');
    // Orthogonals (Rook-like)
    expect(toPositions).toContain('4,0');
    // Knight jumps
    expect(toPositions).toContain('6,5');
  });

  test('evaluatePosition for various pieces', () => {
    const board = Array(9)
      .fill(null)
      .map(() => Array(9).fill(null));
    board[4][4] = { type: 'q', color: 'white' } as any;
    board[0][0] = { type: 'r', color: 'black' } as any;
    const score = aiEngine.evaluatePosition(board as any, 'white');
    expect(score).toBeDefined();
  });
});
