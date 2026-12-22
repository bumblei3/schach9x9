import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest';
import { Game } from '../js/gameEngine.js';
import { PHASES } from '../js/config.js';
import * as MoveExecutor from '../js/move/MoveExecutor.js';
import * as UI from '../js/ui.js';
import { puzzleManager } from '../js/puzzleManager.js';
import { dailyPuzzle } from '../js/dailyPuzzle.js';
import { syncDailyPuzzleMenu } from '../js/ui/dailyPuzzleMenu.js';
import { soundManager } from '../js/sounds.js';

// Same harness shape as moveExecutor.unit.test.ts: real Game, mocked UI,
// engine evaluation, puzzle manager and sounds. dailyPuzzle/menu are mocked
// so the solved-branch side effects are observable without touching storage.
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
  showPromotionUI: vi.fn((g: any, r: number, c: number, _col: any, _mr: any, cb: any) => {
    if (g.board[r][c]) g.board[r][c].type = 'e';
    if (cb) cb();
  }),
}));

vi.mock('../js/puzzleManager.js', () => ({
  puzzleManager: {
    opponentReply: vi.fn(),
    checkMove: vi.fn(),
    getPuzzle: vi.fn(() => null),
  },
}));

vi.mock('../js/dailyPuzzle.js', () => ({
  dailyPuzzle: {
    markSolvedToday: vi.fn(),
    formatStreakLabel: vi.fn(() => '3 Tage'),
  },
}));

vi.mock('../js/ui/dailyPuzzleMenu.js', () => ({
  syncDailyPuzzleMenu: vi.fn(),
}));

vi.mock('../js/sounds.js', () => ({
  soundManager: {
    playMove: vi.fn(),
    playCapture: vi.fn(),
    playError: vi.fn(),
    playSuccess: vi.fn(),
    playGameOver: vi.fn(),
    playCheck: vi.fn(),
    playHint: vi.fn(),
  },
}));

vi.mock('../js/effects.js', () => ({
  confettiSystem: { spawn: vi.fn() },
  shakeScreen: vi.fn(),
  triggerVibration: vi.fn(),
  particleSystem: { spawn: vi.fn() },
  floatingTextManager: { show: vi.fn() },
}));

if (typeof window !== 'undefined') {
  (window as any).battleChess3D = undefined;
}

describe('MoveExecutor coverage gaps', () => {
  let game: Game;
  let moveController: any;

  beforeEach(() => {
    vi.clearAllMocks();
    (puzzleManager.getPuzzle as any).mockImplementation(() => null);
    (dailyPuzzle.formatStreakLabel as any).mockImplementation(() => '3 Tage');

    const mockElement = {
      textContent: '',
      classList: { remove: vi.fn(), add: vi.fn(), contains: vi.fn() },
      appendChild: vi.fn(),
      scrollTop: 0,
      scrollHeight: 100,
      style: {},
    };
    document.getElementById = vi.fn(() => mockElement as any);

    game = new Game(15, 'classic');
    game.board = Array(9)
      .fill(null)
      .map(() => Array(9).fill(null)) as any;
    game.board[0][4] = { type: 'k', color: 'black', hasMoved: false };
    game.board[8][4] = { type: 'k', color: 'white', hasMoved: false };

    moveController = {
      redoStack: [] as any[],
      updateUndoRedoButtons: vi.fn(),
      undoMove: vi.fn(),
      executeMove: vi.fn(),
    };
  });

  afterEach(() => {
    vi.useRealTimers();
    delete (Game.prototype as any).updateBestMoves;
    document.body.innerHTML = '';
  });

  test('clears stale better-move highlight cells on a new move', async () => {
    document.body.innerHTML =
      '<div class="cell better-move-from better-move-to" data-r="5" data-c="4"></div>';
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: false };

    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });

    const cell = document.querySelector('.cell')!;
    expect(cell.classList.contains('better-move-from')).toBe(false);
    expect(cell.classList.contains('better-move-to')).toBe(false);
  });

  test('feeds the evaluation score to the evaluation bar when present', async () => {
    const update = vi.fn();
    (game as any).evaluationBar = { update };
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: false };

    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });

    expect(update).toHaveBeenCalledWith(0);
  });

  test('daily puzzle solved: marks today solved, syncs menu, plays success sound', async () => {
    (game as any).mode = 'daily-puzzle';
    (puzzleManager.checkMove as any).mockReturnValue('solved');
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: false };

    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });

    expect(dailyPuzzle.markSolvedToday).toHaveBeenCalledTimes(1);
    expect(syncDailyPuzzleMenu).toHaveBeenCalledTimes(1);
    expect(dailyPuzzle.formatStreakLabel).toHaveBeenCalledTimes(1);
    expect(soundManager.playSuccess).toHaveBeenCalled();
    expect(UI.updatePuzzleStatus).toHaveBeenCalledWith(
      'success',
      expect.stringContaining('3'),
      false
    );
  });

  test('puzzle correct move: der Gegner antwortet nach der Pause', async () => {
    (game as any).mode = 'puzzle';
    game.phase = PHASES.PLAY;
    (game as any).puzzleState = { id: 'p1', currentMoveIndex: 0 };
    (puzzleManager.checkMove as any).mockReturnValue('continue');
    (puzzleManager.opponentReply as any).mockReturnValue({
      from: { r: 1, c: 4 },
      to: { r: 3, c: 4 },
    });
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: false };

    vi.useFakeTimers();
    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });
    await vi.advanceTimersByTimeAsync(600);

    expect(moveController.executeMove).toHaveBeenCalledWith({ r: 1, c: 4 }, { r: 3, c: 4 });
  });

  test('clock: black mover receives the increment (previousPlayer black branch)', async () => {
    game.turn = 'black';
    game.clockEnabled = true;
    game.timeControl.increment = 3;
    const blackBefore = game.blackTime;
    const whiteBefore = game.whiteTime;
    game.board[2][4] = { type: 'p', color: 'black', hasMoved: false };

    await MoveExecutor.executeMove(game, moveController, { r: 2, c: 4 }, { r: 3, c: 4 });

    expect(game.turn).toBe('white');
    expect(game.blackTime).toBe(blackBefore + 3);
    expect(game.whiteTime).toBe(whiteBefore);
  });

  test('stalemate after the move ends the game via the game controller', async () => {
    const handleGameEnd = vi.fn();
    (game as any).gameController = { handleGameEnd };
    game.board[0][0] = { type: 'k', color: 'black', hasMoved: false };
    game.board[0][4] = null;
    game.board[2][2] = { type: 'q', color: 'white', hasMoved: true };

    // Q(2,2) -> (1,2): covers (0,1), (1,0), (1,1) without checking (0,0).
    await MoveExecutor.executeMove(game, moveController, { r: 2, c: 2 }, { r: 1, c: 2 });

    expect(game.phase).toBe(PHASES.GAME_OVER);
    expect(game.winner).toBe('draw');
    expect(handleGameEnd).toHaveBeenCalledWith('draw', null);
  });

  test('hotseat move triggers prototype updateBestMoves after the short delay', async () => {
    // Mirrors App.ts wiring, which assigns GP.updateBestMoves on the prototype.
    const updateBestMoves = vi.fn();
    (Game.prototype as any).updateBestMoves = updateBestMoves;
    game.isAI = false;
    game.board[6][4] = { type: 'p', color: 'white', hasMoved: false };

    vi.useFakeTimers();
    await MoveExecutor.executeMove(game, moveController, { r: 6, c: 4 }, { r: 5, c: 4 });
    await vi.advanceTimersByTimeAsync(50);

    // Nur Aufrufe für diese Partie zählen: Auf langsamen CI-Runnern feuert hier
    // noch der echte Timer einer früheren Partie auf demselben Prototyp.
    expect(updateBestMoves.mock.contexts.filter(ctx => ctx === game)).toHaveLength(1);
  });
});
