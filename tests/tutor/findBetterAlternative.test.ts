/**
 * findBetterAlternative guards: no board, occupied from-square, empty
 * candidate list, same-as-played fallthrough to the second candidate,
 * engine failure — with the board restored in every outcome.
 */
import { describe, test, expect, vi } from 'vitest';
import * as MoveAnalyzer from '../../js/tutor/MoveAnalyzer.js';
import * as aiEngine from '../../js/aiEngine.js';

vi.mock('../../js/tutor/TacticsDetector.js', () => ({
  detectThreatsAfterMove: vi.fn().mockReturnValue([]),
  isTactical: vi.fn().mockReturnValue(false),
  detectTacticalPatterns: vi.fn().mockReturnValue([]),
  detectFairyPatterns: vi.fn().mockReturnValue([]),
}));

vi.mock('../../js/aiEngine.js', () => ({
  evaluatePosition: vi.fn().mockResolvedValue(0),
  getAllThreats: vi.fn().mockReturnValue([]),
  getTopMoves: vi.fn().mockResolvedValue([]),
  see: vi.fn().mockReturnValue(0),
  convertBoardToInt: vi.fn(() => new Int8Array(81)),
  COLOR_WHITE: 16,
  COLOR_BLACK: 32,
}));

function emptyBoard() {
  return Array(9)
    .fill(null)
    .map(() => Array(9).fill(null));
}

const PLAYED = { from: { r: 6, c: 4 }, to: { r: 5, c: 4 } };
const PAWN = { type: 'p', color: 'white', hasMoved: true } as any;

describe('findBetterAlternative guards', () => {
  test('returns null without a board', async () => {
    const result = await MoveAnalyzer.findBetterAlternative(
      { board: undefined } as never,
      PLAYED as never,
      'white',
      null
    );
    expect(result).toBeNull();
  });

  test('returns null when the from-square is still occupied', async () => {
    const board = emptyBoard();
    board[5][4] = PAWN;
    board[6][4] = { type: 'p', color: 'white', hasMoved: false } as any;

    const result = await MoveAnalyzer.findBetterAlternative(
      { board } as never,
      PLAYED as never,
      'white',
      null
    );

    expect(result).toBeNull();
    expect(board[5][4]).toBe(PAWN);
  });

  test('returns null and restores the board when no candidate comes back', async () => {
    const board = emptyBoard();
    board[5][4] = PAWN;
    vi.mocked(aiEngine.getTopMoves).mockResolvedValueOnce([]);

    const result = await MoveAnalyzer.findBetterAlternative(
      { board } as never,
      PLAYED as never,
      'white',
      null
    );

    expect(result).toBeNull();
    expect(board[5][4]).toBe(PAWN);
    expect(board[6][4]).toBeNull();
  });

  test('falls through to the second candidate when the top move is the played one', async () => {
    const board = emptyBoard();
    board[5][4] = PAWN;
    board[6][3] = { type: 'p', color: 'white', hasMoved: false } as any;
    vi.mocked(aiEngine.getTopMoves).mockResolvedValueOnce([
      { move: { from: { r: 6, c: 4 }, to: { r: 5, c: 4 } }, score: 10 },
      { move: { from: { r: 6, c: 3 }, to: { r: 4, c: 3 } }, score: 5 },
    ] as never);

    const result = await MoveAnalyzer.findBetterAlternative(
      { board } as never,
      PLAYED as never,
      'white',
      null
    );

    expect(result).not.toBeNull();
    expect(result!.from).toEqual({ r: 6, c: 3 });
    expect(result!.to).toEqual({ r: 4, c: 3 });
    expect(result!.score).toBe(5);
    expect(result!.notation).toContain('d3');
    expect(board[5][4]).toBe(PAWN);
    expect(board[6][4]).toBeNull();
  });

  test('returns null when the top move is the played one and no second exists', async () => {
    const board = emptyBoard();
    board[5][4] = PAWN;
    vi.mocked(aiEngine.getTopMoves).mockResolvedValueOnce([
      { move: { from: { r: 6, c: 4 }, to: { r: 5, c: 4 } }, score: 10 },
    ] as never);

    const result = await MoveAnalyzer.findBetterAlternative(
      { board } as never,
      PLAYED as never,
      'white',
      null
    );

    expect(result).toBeNull();
    expect(board[5][4]).toBe(PAWN);
    expect(board[6][4]).toBeNull();
  });

  test('returns null and restores the board when the engine throws', async () => {
    const board = emptyBoard();
    board[5][4] = PAWN;
    vi.mocked(aiEngine.getTopMoves).mockRejectedValueOnce(new Error('engine down'));

    const result = await MoveAnalyzer.findBetterAlternative(
      { board } as never,
      PLAYED as never,
      'white',
      null
    );

    expect(result).toBeNull();
    expect(board[5][4]).toBe(PAWN);
    expect(board[6][4]).toBeNull();
  });
});
