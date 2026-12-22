import { describe, expect, test, beforeEach, vi, type Mock } from 'vitest';
import { Game } from '../js/gameEngine.js';
import { PHASES } from '../js/config.js';
import * as MoveExecutor from '../js/move/MoveExecutor.js';
// Import dependencies to mock

import * as UI from '../js/ui.js';
import { puzzleManager } from '../js/puzzleManager.js';
import { soundManager } from '../js/sounds.js';

// Mocks
vi.mock('../js/aiEngine.js', () => ({
  evaluatePosition: vi.fn(() => Promise.resolve(0)),
}));

vi.mock('../js/ui.js', () => ({
  renderBoard: vi.fn(),
  animateMove: vi.fn(() => Promise.resolve()),
  updateCapturedUI: vi.fn(),
  updateMoveHistoryUI: vi.fn(),
  updatePuzzleStatus: vi.fn(),
  updateStatus: vi.fn(),
  updateStatistics: vi.fn(),
  updateClockDisplay: vi.fn(),
  updateClockUI: vi.fn(),
  renderEvalGraph: vi.fn(),
  animateCheckmate: vi.fn(),
  animateCheck: vi.fn(),
  showToast: vi.fn(),
  showShop: vi.fn(),
  showTutorSuggestions: vi.fn(),
  showPromotionUI: vi.fn((g, r, c, _col, _mr, cb) => {
    // Manually mutate board for mock promotion to execute
    if (g.board[r][c]) g.board[r][c].type = 'e';
    if (cb) cb();
  }),
}));

vi.mock('../js/puzzleManager.js', () => ({
  puzzleManager: {
    checkMove: vi.fn(),
    getPuzzle: vi.fn(() => ({ solution: [] })),
  },
}));

vi.mock('../js/sounds.js', () => ({
  soundManager: {
    playMove: vi.fn(),
    playCapture: vi.fn(),
    playError: vi.fn(),
    playSuccess: vi.fn(),
    playGameOver: vi.fn(),
    playCheck: vi.fn(),
  },
}));

vi.mock('../js/effects.js', () => ({
  confettiSystem: { spawn: vi.fn() },
  shakeScreen: vi.fn(),
  triggerVibration: vi.fn(),
  particleSystem: { spawn: vi.fn() },
  floatingTextManager: { show: vi.fn() },
}));

// Global Window Mocks
if (typeof window !== 'undefined') {
  (window as any).battleChess3D = undefined;
}

describe('MoveExecutor Integration Tests', () => {
  let game: Game;
  let moveController: any;

  beforeEach(() => {
    vi.clearAllMocks();

    // Robust DOM Mock for all tests
    const mockElement = {
      textContent: '',
      classList: { remove: vi.fn(), add: vi.fn(), contains: vi.fn() },
      appendChild: vi.fn(),
      scrollTop: 0,
      scrollHeight: 100,
      style: {},
    };

    document.getElementById = vi.fn((id: string) => {
      if (id === 'winner-text') return mockElement as any;
      if (id === 'game-log') return mockElement as any;
      return mockElement as any;
    });

    // REAL Game Instance
    game = new Game(15, 'classic');

    // Manual Board Setup (Clear board for precise testing)
    game.board = Array(9)
      .fill(null)
      .map(() => Array(9).fill(null)) as any;

    // Basic Kings (Required for validation/check logic)
    game.board[0][4] = { type: 'k', color: 'black', hasMoved: false };
    game.board[8][4] = { type: 'k', color: 'white', hasMoved: false };

    moveController = {
      redoStack: [],
      updateUndoRedoButtons: vi.fn(),
      undoMove: vi.fn(),
    };
  });

  test('Normal Move: Updates real board state and turn', async () => {
    // Setup: White Pawn at 6,4
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: false };

    const from = { r: 6, c: 4 };
    const to = { r: 5, c: 4 };

    // Execute Real Move
    await MoveExecutor.executeMove(game, moveController, from, to);

    // Verify State
    expect(game.board[6][4]).toBeNull();
    expect(game.board[5][4]).toEqual(expect.objectContaining({ type: 'p', color: 'white' }));
    expect(game.turn).toBe('black');

    // Verify I/O Side Effects
    expect(UI.renderBoard).toHaveBeenCalled();
    expect(soundManager.playMove).toHaveBeenCalled();
  });

  test('Capture: Updates captured pieces logic', async () => {
    game.board[6][4] = { type: 'r', color: 'white', hasMoved: true };
    game.board[5][4] = { type: 'p', color: 'black', hasMoved: true };

    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });

    // Logical Assertions
    expect(game.board[6][4]).toBeNull();
    expect(game.board[5][4]!.type).toBe('r');
    expect(game.capturedPieces.white).toHaveLength(1);
    expect(game.capturedPieces.white[0].type).toBe('p');

    // Side Effect Assertions
    expect(soundManager.playCapture).toHaveBeenCalled();
  });

  test('Promotion: Pawn promotes to Angel at row 0', async () => {
    game.board[1][0] = { type: 'p', color: 'white', hasMoved: true };

    await MoveExecutor.executeMove(game, moveController, { r: 1, c: 0 }, { r: 0, c: 0 });
    await new Promise(resolve => setTimeout(resolve, 0)); // Allow completeMoveExecution to finish

    expect(game.board[0][0]!.type).toBe('e'); // Angel
    expect(game.turn).toBe('black');
  });

  test('Castling: Moves King and Rook logic', async () => {
    // White King at 8,4. Rook at 8,0.
    game.board[8][0] = { type: 'r', color: 'white', hasMoved: false };

    // Real castling logic relies on "specialMove" flag often passed from Validator
    // For MoveExecutor, it often *constructs* the special move OR receives it?
    // Looking at code: MoveExecutor constructs `moveRecord`.
    // It detects castling by `piece.type === 'k' && Math.abs(to.c - from.c) > 1`.

    await MoveExecutor.executeMove(game, moveController, { r: 8, c: 4 }, { r: 8, c: 2 });

    expect(game.board[8][4]).toBeNull();
    expect(game.board[8][2]!.type).toBe('k'); // King moved
    expect(game.board[8][0]).toBeNull(); // Rook moved from 0
    expect(game.board[8][3]!.type).toBe('r'); // Rook moved to 3
  });

  test('Check Detection: Integration with MoveValidator', async () => {
    // Setup Check scenario: White Rook attacks Black King
    game.board[0][4] = { type: 'k', color: 'black', hasMoved: true };
    game.board[8][4] = { type: 'r', color: 'white', hasMoved: true }; // On same file

    // Check Detection
    // Use a simple Rook check.
    // Board is cleared.
    // Place Black King at 3,3.
    game.board[0][4] = null;
    game.board[3][3] = { type: 'k', color: 'black', hasMoved: true };

    // White Rook at 3,0.
    game.board[3][0] = { type: 'r', color: 'white', hasMoved: true };

    // Add White King to prevent Insufficient Material draw!
    game.board[8][8] = { type: 'k', color: 'white', hasMoved: true };

    // Move Rook from 3,0 to 3,1. Should check 3,3.
    await MoveExecutor.executeMove(game, moveController, { r: 3, c: 0 }, { r: 3, c: 1 });

    // Assertions
    expect(UI.animateCheck).toHaveBeenCalledWith(expect.anything(), 'black');
    expect(soundManager.playCheck).toHaveBeenCalled();
  });

  test('Checkmate: Real Checkmate Scenario', async () => {
    // Fool's Mate equivalent or simple Rook mate.
    // Black King at 0,0. White Rooks at 0,1 and 1,0?
    // Let's trap Black King at 0,0.
    game.board[0][0] = { type: 'k', color: 'black', hasMoved: true };
    game.board[0][4] = null; // Removing original king

    // White Rook 1 cuts off row 1.
    game.board[1][8] = { type: 'r', color: 'white', hasMoved: true };

    // White Rook 2 moves to row 0 to mate.
    game.board[6][8] = { type: 'r', color: 'white', hasMoved: true };

    // Move White Rook 2 to 0,8
    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 8 }, { r: 0, c: 8 });

    expect(game.phase).toBe(PHASES.GAME_OVER);
    expect(UI.animateCheckmate).toHaveBeenCalled();
    expect(soundManager.playGameOver).toHaveBeenCalledWith(true); // Player won
  });

  test('Insufficient Material: Real Logic', async () => {
    // Redefine getElementById behavior for this test
    const winnerText = { textContent: '' };

    // We must preserve the 'game-log' behavior!
    const logMock = {
      appendChild: vi.fn(),
      scrollTop: 0,
      scrollHeight: 100,
    };

    document.getElementById = vi.fn((id: string) => {
      if (id === 'winner-text') return winnerText as any;
      if (id === 'game-log') return logMock as any;
      // Fallback for everything else
      return {
        textContent: '',
        classList: { remove: vi.fn(), add: vi.fn(), contains: vi.fn() },
        appendChild: vi.fn(), // Safety net
        style: {},
      } as any;
    });

    // Only Kings left
    // Ensure board is clear for safety (though beforeEach does it)
    game.board = Array(9)
      .fill(null)
      .map(() => Array(9).fill(null)) as any;
    game.board[0][4] = { type: 'k', color: 'black', hasMoved: true };
    game.board[8][4] = { type: 'k', color: 'white', hasMoved: true };

    // Create a dummy move (King step)
    await MoveExecutor.executeMove(game, moveController, { r: 8, c: 4 }, { r: 7, c: 4 });

    expect(game.phase).toBe(PHASES.GAME_OVER); // Draw by insufficient material
    expect(winnerText.textContent).toMatch(/Mattsetzen/);
  });

  test('3D Battle: Integration with window.battleChess3D', async () => {
    (window as any).battleChess3D = {
      enabled: true,
      playBattleSequence: vi.fn(() => Promise.resolve()),
      removePiece: vi.fn(),
      animateMove: vi.fn(),
    };

    game.board[6][0] = { type: 'r', color: 'white', hasMoved: true };
    game.board[5][0] = { type: 'p', color: 'black', hasMoved: true };
    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 0 }, { r: 5, c: 0 });
    expect((window as any).battleChess3D.playBattleSequence).toHaveBeenCalled();
    (window as any).battleChess3D = undefined;
  });

  test('AI Move Trigger: Verified via timeout', async () => {
    vi.useFakeTimers();
    game.isAI = true;
    game.turn = 'white'; // Will become black
    // Mock on prototype since finishMove now calls proto.aiMove directly
    const proto = Object.getPrototypeOf(game);
    const origAiMove = proto.aiMove;
    proto.aiMove = vi.fn();

    game.board[6][4] = { type: 'p', color: 'white', hasMoved: true };
    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });

    vi.advanceTimersByTime(1500);
    expect(proto.aiMove).toHaveBeenCalled();
    proto.aiMove = origAiMove;
    vi.useRealTimers();
  });

  test('Puzzle Mode: Correct Move', async () => {
    game.mode = 'puzzle';
    game.puzzleState = { currentMoveIndex: 0, puzzleId: 'test-puzzle' } as any;
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: true };
    (puzzleManager.checkMove as Mock).mockReturnValue('continue');

    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });

    expect(UI.updatePuzzleStatus).toHaveBeenCalledWith('neutral', expect.any(String));
  });

  test('Puzzle Mode: Solved', async () => {
    game.mode = 'puzzle';
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: true };
    (puzzleManager.checkMove as Mock).mockReturnValue('solved');

    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });

    expect(UI.updatePuzzleStatus).toHaveBeenCalledWith('success', expect.any(String));
    expect(soundManager.playSuccess).toHaveBeenCalled();
  });

  test('Puzzle Mode: Matt löst die Aufgabe, zählt aber nicht als gewonnene Partie', async () => {
    const handleGameEnd = vi.fn();
    (game as any).gameController = { handleGameEnd };
    game.mode = 'puzzle';
    game.isAI = true;
    game.board = Array.from({ length: 9 }, () => Array(9).fill(null)) as any;
    game.board[0][0] = { type: 'k', color: 'black', hasMoved: true };
    game.board[1][8] = { type: 'r', color: 'white', hasMoved: true };
    game.board[2][7] = { type: 'r', color: 'white', hasMoved: true };
    game.board[8][8] = { type: 'k', color: 'white', hasMoved: true };
    (puzzleManager.checkMove as Mock).mockReturnValue('solved');

    await MoveExecutor.executeMove(game, moveController, { r: 2, c: 7 }, { r: 0, c: 7 });

    expect(game.isCheckmate('black')).toBe(true);
    expect(game.phase).toBe(PHASES.PLAY);
    expect(handleGameEnd).not.toHaveBeenCalled();
  });

  test('Puzzle Wrong: Triggers error UI and sound', async () => {
    // Setup Puzzle Mode
    game.mode = 'puzzle';
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: true };

    (puzzleManager.checkMove as Mock).mockReturnValue('wrong');

    vi.useFakeTimers();
    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });
    vi.advanceTimersByTime(500);

    expect(UI.updatePuzzleStatus).toHaveBeenCalledWith('error', expect.any(String));
    expect(soundManager.playError).toHaveBeenCalled();
    vi.useRealTimers();
  });

  test('Auto-save: Triggers saveGame after a move', async () => {
    // game.settings might not exist on Game class based on view_file.
    // MoveExecutor checks: if (game.moveHistory.length % 5 === 0)
    // AND checks game.gameController.saveGame.

    // Setup
    game.moveHistory = [1, 2, 3, 4] as any; // 4 moves already
    (game as any).gameController = {
      saveGame: vi.fn(),
      saveGameToStatistics: vi.fn(),
    };
    // Ensure no error thrown
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: true };

    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });

    expect((game as any).gameController.saveGame).toHaveBeenCalledWith(true);
  });
});
