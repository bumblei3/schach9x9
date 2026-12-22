/**
 * Focused tests for js/gameController.ts — the game-end state machine and
 * king-placement validation.
 *
 * gameController is the largest uncovered logic module (75.6 % lines / 66 %
 * branches). Most of it is UI orchestration, but the game-end state machine
 * (resign / offer-draw / accept-draw / decline-draw) and placeKing validation
 * are pure logic worth locking. The heavy constructor (StatisticsManager,
 * TimeManager, ShopManager, AnalysisController, …) and all rendering/IO are
 * mocked so the tests exercise only the decision logic.
 */

import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { updateStatus, renderBoard, showPuzzleOverlay } from '../js/ui.js';
import { de } from '../js/i18n.js';
import { logger } from '../js/logger.js';
import { notificationUI } from '../js/ui/NotificationUI.js';
import { campaignManager } from '../js/campaign/CampaignManager.js';
import { openingBook } from '../js/ai/OpeningBook.js';
import { ClassicModeStrategy } from '../js/modes/strategies/ClassicMode.js';
import { SetupModeStrategy } from '../js/modes/strategies/SetupMode.js';
import { CampaignModeStrategy } from '../js/modes/strategies/CampaignMode.js';

// --- Mock all heavy / IO dependencies of the controller -------------------
vi.mock('../js/statisticsManager.js', () => ({
  StatisticsManager: class {
    constructor() {}
  },
}));
vi.mock('../js/TimeManager.js', () => ({
  TIME_CONTROLS: { blitz5: { base: 300, increment: 3 } },
  TimeManager: class {
    constructor() {}
    stopClock() {}
    startClock() {}
    tickClock() {}
    setTimeControl() {}
    updateClockVisibility() {}
  },
}));
vi.mock('../js/shop/ShopManager.js', () => ({
  ShopManager: class {
    constructor() {}
  },
}));
vi.mock('../js/AnalysisController.js', () => ({
  AnalysisController: class {
    constructor() {}
  },
}));
vi.mock('../js/ui/AnalysisUI.js', () => ({
  AnalysisUI: class {
    constructor() {}
  },
}));
vi.mock('../js/ui/PuzzleMenu.js', () => ({
  PuzzleMenu: class {
    hide = vi.fn();
    show = vi.fn();
  },
}));
vi.mock('../js/ui/OpeningTrainerMenu.js', () => ({
  OpeningTrainerMenu: class {
    destroy = vi.fn();
    updateProgress = vi.fn();
    cb: any;
    constructor(_el: any, _mgr: any, cb: any) {
      this.cb = cb;
    }
  },
}));
vi.mock('../js/ui/NotificationUI.js', () => ({
  notificationUI: { show: vi.fn() },
}));
vi.mock('../js/ui/PostGameAnalysisUI.js', () => ({
  hidePostGameStats: vi.fn(),
  showPostGameStats: vi.fn(),
}));
vi.mock('../js/ui.js', () => ({
  initBoardUI: vi.fn(),
  renderBoard: vi.fn(),
  updateStatus: vi.fn(),
  updateShopUI: vi.fn(),
  updateStatistics: vi.fn(),
  updateClockUI: vi.fn(),
  updateClockDisplay: vi.fn(),
  updateCapturedUI: vi.fn(),
  updateMoveHistoryUI: vi.fn(),
  showShop: vi.fn(),
  showPuzzleOverlay: vi.fn(),
  updatePuzzleStatus: vi.fn(),
  hidePuzzleOverlay: vi.fn(),
  showModal: vi.fn(),
}));
vi.mock('../js/sounds.js', () => ({
  soundManager: { init: vi.fn(), playGameOver: vi.fn(), playGameStart: vi.fn(), playMove: vi.fn() },
}));
vi.mock('../js/effects.js', () => ({ confettiSystem: { spawn: vi.fn() } }));
vi.mock('../js/logger.js', () => ({
  logger: {
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
    context: () => ({ debug: vi.fn(), warn: vi.fn(), info: vi.fn(), error: vi.fn() }),
  },
}));
// storage.js is exercised by saveGame / loadGame — give it a controllable mock.
const storageManager = {
  saveGame: vi.fn(() => true),
  loadGame: vi.fn(() => null),
  loadStateIntoGame: vi.fn(() => true),
};
vi.mock('../js/storage.js', () => ({ storageManager }));
// aiEngine is imported only for types/constants (PIECE_*) — auto-mock avoids
// pulling the real search engine into this logic suite.
vi.mock('../js/aiEngine.js', () => ({ PIECE_KING: 6, PIECE_QUEEN: 8 }));

// Minimal DOM + storage stubs so getElementById / localStorage never throw.
const noopEl = {
  textContent: '',
  classList: { add: vi.fn(), remove: vi.fn() },
  checked: false,
  value: '',
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  querySelector: () => noopEl,
  querySelectorAll: () => [] as any[],
  appendChild: vi.fn(),
  setAttribute: vi.fn(),
  getAttribute: () => null,
  style: {},
};
const noopSelect = { value: '', forEach: (cb: (e: any) => void) => cb(noopSelect) };
vi.stubGlobal('document', {
  getElementById: () => noopEl,
  querySelector: () => noopEl,
  querySelectorAll: () => [] as any[],
});
vi.stubGlobal('localStorage', {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
});

const { GameController } = await import('../js/gameController.js');
const { PHASES } = await import('../js/gameEngine.js');

// Build a minimal GameExtended stub with only the fields the tested methods touch.
function makeGame(over: any = {}): any {
  return {
    phase: PHASES.PLAY,
    turn: 'white',
    playerColor: 'white',
    isAI: false,
    drawOffered: false,
    drawOfferedBy: null,
    boardSize: 9,
    board: Array.from({ length: 9 }, () => Array(9).fill(null)),
    log: vi.fn(),
    campaignMode: false,
    initialPoints: 0,
    ...over,
  };
}

let controller: any;
let game: any;

beforeEach(() => {
  game = makeGame();
  controller = new GameController(game);
  // Isolate decision logic from downstream UI/stats side effects.
  vi.spyOn(controller, 'handleGameEnd').mockImplementation(() => {});
  vi.spyOn(controller, 'saveGameToStatistics').mockImplementation(() => {});
  vi.spyOn(controller as any, 'stopClock').mockImplementation(() => {});
});

describe('resign', () => {
  test('white resigning ends the game with black as winner', () => {
    controller.resign('white');
    expect(game.phase).toBe(PHASES.GAME_OVER);
    expect(controller.handleGameEnd).toHaveBeenCalledWith('win', 'black');
  });

  test('black resigning ends the game with white as winner', () => {
    game.turn = 'black';
    game.playerColor = 'black';
    controller.resign('black');
    expect(game.phase).toBe(PHASES.GAME_OVER);
    expect(controller.handleGameEnd).toHaveBeenCalledWith('win', 'white');
  });

  test('resigning the side to move (no explicit color) picks the current turn', () => {
    game.turn = 'black';
    controller.resign();
    expect(controller.handleGameEnd).toHaveBeenCalledWith('win', 'white');
  });

  test('no-op when not in PLAY phase', () => {
    game.phase = PHASES.GAME_OVER;
    controller.resign('white');
    expect(controller.handleGameEnd).not.toHaveBeenCalled();
  });
});

describe('offerDraw', () => {
  test('sets drawOffered and the offering side', () => {
    controller.offerDraw('black');
    expect(game.drawOffered).toBe(true);
    expect(game.drawOfferedBy).toBe('black');
  });

  test('no-op when a draw is already offered', () => {
    game.drawOffered = true;
    game.drawOfferedBy = 'white';
    controller.offerDraw('black');
    // stays as the original offer
    expect(game.drawOfferedBy).toBe('white');
  });

  test('no-op when not in PLAY phase', () => {
    game.phase = PHASES.GAME_OVER;
    controller.offerDraw('white');
    expect(game.drawOffered).toBe(false);
  });
});

describe('acceptDraw', () => {
  test('ends the game as a draw and clears the offer', () => {
    game.drawOffered = true;
    game.drawOfferedBy = 'white';
    controller.acceptDraw();
    expect(game.phase).toBe(PHASES.GAME_OVER);
    expect(game.drawOffered).toBe(false);
    expect(game.drawOfferedBy).toBeNull();
    expect(controller.handleGameEnd).toHaveBeenCalledWith('draw', null);
  });

  test('no-op when no draw is pending', () => {
    game.drawOffered = false;
    controller.acceptDraw();
    expect(game.phase).not.toBe(PHASES.GAME_OVER);
    expect(controller.saveGameToStatistics).not.toHaveBeenCalled();
  });
});

describe('restartCurrentMode', () => {
  test('re-inits the same mode instead of reloading', () => {
    game.mode = 'classic';
    game.initialPoints = 0;
    game.campaignMode = false;
    game.phase = PHASES.GAME_OVER;
    game._forceFullRender = false;
    game._previousBoardState = [[{ type: 'k', color: 'white' }]];
    game.moveHistory = [{ from: { r: 1, c: 0 }, to: { r: 2, c: 0 } }];
    vi.mocked(updateStatus).mockClear();
    const spy = vi.spyOn(controller, 'initGame').mockImplementation(() => {});
    controller.restartCurrentMode();
    expect(spy).toHaveBeenCalledWith(0, 'classic');
    expect(game.moveHistory).toEqual([]);
    expect(game.phase).toBe(PHASES.PLAY);
    expect(game._forceFullRender).toBe(true);
    expect(game._previousBoardState).toBeUndefined();
    expect(updateStatus).toHaveBeenCalledWith(game);
  });

  test('a campaign chapter returns to the menu', () => {
    game.mode = 'campaign';
    game.campaignMode = true;
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    const spy = vi.spyOn(controller, 'initGame').mockImplementation(() => {});
    controller.restartCurrentMode();
    expect(reload).toHaveBeenCalled();
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('declineDraw', () => {
  test('clears the pending offer', () => {
    game.drawOffered = true;
    game.drawOfferedBy = 'white';
    controller.declineDraw();
    expect(game.drawOffered).toBe(false);
    expect(game.drawOfferedBy).toBeNull();
  });

  test('no-op when no draw is pending', () => {
    game.drawOffered = false;
    controller.declineDraw();
    expect(game.log).not.toHaveBeenCalled();
  });
});

describe('placeKing', () => {
  test('places the white king at the correct fixed square (row 7, colStart+1)', () => {
    // c = 4 -> colBlock 1 -> colStart 3 -> kingC 4, kingR = 6+1 = 7
    controller.placeKing(7, 4, 'white');
    expect(game.board[7][4]).toEqual({ type: 'k', color: 'white', hasMoved: false });
  });

  test('rejects placement outside the valid 3-row band', () => {
    controller.placeKing(0, 4, 'white'); // white valid rows are 6..8
    const hasKing = game.board.some((row: any[]) => row.some((p: any) => p && p.type === 'k'));
    expect(hasKing).toBe(false);
    expect(game.log).toHaveBeenCalled();
  });

  test('shifts the Plünderer pawn off the king square', () => {
    game.board[7][4] = { type: 'p', color: 'white', gifted: true };
    game.board[8][4] = { type: 'n', color: 'white', gifted: true };
    controller.placeKing(7, 4, 'white');
    expect(game.board[7][4]).toEqual({ type: 'k', color: 'white', hasMoved: false });
    expect(game.board[7][3]).toMatchObject({ type: 'p', color: 'white', gifted: true });
    expect(game.board[8][4]).toMatchObject({ type: 'n', color: 'white', gifted: true });
    expect(game.log).toHaveBeenCalledWith(
      'Der Plünderer-Bauer rückt auf das nächste freie Feld.'
    );
  });

  test('leaves the Plünderer pawn when the king uses another corridor', () => {
    game.board[7][4] = { type: 'p', color: 'white', gifted: true };
    controller.placeKing(7, 7, 'white');
    expect(game.board[7][7]).toEqual({ type: 'k', color: 'white', hasMoved: false });
    expect(game.board[7][4]).toMatchObject({ type: 'p', color: 'white', gifted: true });
  });

  test('removes any pre-existing king of the same color before placing', () => {
    game.board[7][1] = { type: 'k', color: 'white', hasMoved: false };
    controller.placeKing(7, 7, 'white'); // colBlock 2 -> colStart 6 -> kingC 7
    // Old king gone, new king at (7,7)
    expect(game.board[7][1]).toBeNull();
    expect(game.board[7][7]).toEqual({ type: 'k', color: 'white', hasMoved: false });
  });
});

// Regression guard for the opening-trainer fix shipped in PR #124: a book hash
// may encode "black to move" (trailing 'b'). Without forcing the turn to the
// player's color, handleCellClick would reject every click as "AI turn" and
// the trainer would silently break (streak stuck at 0). loadTrainerPosition
// must override the decoded turn with game.playerColor.
describe('loadTrainerPosition — black-to-move book hash', () => {
  test('forces game.turn to playerColor even when the book hash says black', () => {
    // Valid 163-char hash: 81 empty cells (162 '.') + trailing 'b'.
    const blackHash = '.'.repeat(162) + 'b';
    const trainerPos = {
      hash: blackHash,
      expectedMove: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } },
    };

    // Inject a manager that returns this black-to-move position, bypassing
    // listPositions()' own black-skip filter (defense-in-depth at the load site).
    (controller as any).openingTrainerManager = {
      getNextPosition: () => trainerPos,
    };

    // Simulate the real broken state: game.turn was left at 'black' (e.g. from
    // the decoded book hash) before the trainer loads the position. Without
    // the fix, loadTrainerPosition never overrides it and handleCellClick
    // rejects every click as "AI turn".
    game.turn = 'black';

    controller.loadTrainerPosition();

    // The fix must override the stale 'black' turn with the player's color so
    // the human can actually move.
    expect((controller as any).currentTrainerPosition).toBe(trainerPos);
    expect(game.turn).toBe(game.playerColor);
    expect(game.turn).toBe('white');
    // The board must have been reconstructed (81 cells) and rendered.
    expect(game.board.length).toBe(9);
    expect(game.board[0].length).toBe(9);
  });
});

// --- Draw offer when the opponent is the AI ---------------------------------
// The human player offers a draw; gameController must schedule the AI's
// draw evaluation (aiEvaluateDrawOffer) after AI_DELAY_MS instead of showing
// the human dialog. This path was previously uncovered.
describe('offerDraw — AI opponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  test('schedules aiEvaluateDrawOffer when a human offers draw to the AI', () => {
    game = makeGame({ isAI: true, turn: 'white', drawOffered: false });
    game.aiEvaluateDrawOffer = vi.fn();
    controller = new GameController(game);

    controller.offerDraw('white');

    // Not yet called synchronously
    expect(game.aiEvaluateDrawOffer).not.toHaveBeenCalled();
    // After the delay it fires
    vi.advanceTimersByTime(1000);
    expect(game.aiEvaluateDrawOffer).toHaveBeenCalledTimes(1);
  });

  test('schedules aiEvaluateDrawOffer even when it is the AI turn (human offer wins)', () => {
    // In a real game only the human calls offerDraw(); regardless of whose
    // turn it is, an AI opponent must evaluate the pending offer.
    game = makeGame({ isAI: true, turn: 'black', drawOffered: false });
    game.aiEvaluateDrawOffer = vi.fn();
    controller = new GameController(game);

    controller.offerDraw('white');

    expect(game.aiEvaluateDrawOffer).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(game.aiEvaluateDrawOffer).toHaveBeenCalledTimes(1);
  });

  test('no-op when not in PLAY phase (no timer scheduled)', () => {
    game = makeGame({ isAI: true, phase: PHASES.GAME_OVER, drawOffered: false });
    game.aiEvaluateDrawOffer = vi.fn();
    controller = new GameController(game);

    controller.offerDraw('white');

    vi.advanceTimersByTime(1000);
    expect(game.aiEvaluateDrawOffer).not.toHaveBeenCalled();
  });
});

// --- saveGame / loadGame error + success branches ---------------------------
describe('saveGame / loadGame', () => {
  beforeEach(() => {
    // reset storage mock to a clean success-by-default state
    storageManager.saveGame.mockReturnValue(true);
    storageManager.loadGame.mockReturnValue(null);
    storageManager.loadStateIntoGame.mockReturnValue(true);
  });

  test('saveGame logs success when storageManager.saveGame returns true', () => {
    game = makeGame();
    controller = new GameController(game);
    (controller as any).saveGame();
    expect(game.log).toHaveBeenCalledWith('💾 Spiel erfolgreich gespeichert!');
  });

  test('saveGame logs error when storageManager.saveGame returns false', () => {
    storageManager.saveGame.mockReturnValue(false);
    game = makeGame();
    controller = new GameController(game);
    (controller as any).saveGame();
    expect(game.log).toHaveBeenCalledWith('❌ Fehler beim Speichern.');
  });

  test('loadGame no-ops with a warning when there is no saved game', () => {
    storageManager.loadGame.mockReturnValue(null);
    game = makeGame();
    controller = new GameController(game);
    (controller as any).loadGame();
    expect(game.log).toHaveBeenCalledWith('⚠️ Kein gespeichertes Spiel gefunden.');
    expect(storageManager.loadStateIntoGame).not.toHaveBeenCalled();
  });

  test('loadGame logs error and returns when storageManager.loadGame throws', () => {
    storageManager.loadGame.mockImplementation(() => {
      throw new Error('corrupt');
    });
    game = makeGame();
    controller = new GameController(game);
    (controller as any).loadGame();
    expect(game.log).toHaveBeenCalledWith('❌ Fehler beim Laden: corrupt');
    expect(storageManager.loadStateIntoGame).not.toHaveBeenCalled();
  });

  test('loadGame restores state via loadStateIntoGame on success', () => {
    const fakeState = { board: [], turn: 'white' } as any;
    storageManager.loadGame.mockReturnValue(fakeState);
    storageManager.loadStateIntoGame.mockReturnValue(true);
    game = makeGame();
    controller = new GameController(game);
    (controller as any).loadGame();
    expect(storageManager.loadStateIntoGame).toHaveBeenCalledWith(
      game,
      fakeState
    );
    expect(game.log).toHaveBeenCalledWith('📂 Spielstand geladen.');
  });
});

describe('mode starters & trainer moves', () => {
  test('randomPuzzle shows the picked puzzle overlay flow', async () => {
    const { puzzleManager } = await import('../js/puzzleManager.js');
    const puzzle = { id: 'p-random' } as any;
    vi.spyOn(puzzleManager, 'randomPuzzle').mockReturnValue(puzzle);

    controller.randomPuzzle();

    expect(showPuzzleOverlay).toHaveBeenCalledWith(puzzle);
    expect(renderBoard).toHaveBeenCalledWith(game);
    expect(updateStatus).toHaveBeenCalledWith(game);
  });

  test('randomPuzzle does nothing when no puzzle is left', async () => {
    const { puzzleManager } = await import('../js/puzzleManager.js');
    vi.spyOn(puzzleManager, 'randomPuzzle').mockReturnValue(true as any);

    controller.randomPuzzle();

    expect(showPuzzleOverlay).not.toHaveBeenCalled();
  });

  test('startDailyPuzzleMode restores daily-puzzle mode after loadPuzzle', async () => {
    const { dailyPuzzle } = await import('../js/dailyPuzzle.js');
    vi.spyOn(dailyPuzzle, 'getDailyPuzzleIndex').mockReturnValue(3);
    const loadSpy = vi
      .spyOn(controller, 'loadPuzzle')
      .mockImplementation(() => {
        game.mode = 'puzzle';
      });

    controller.startDailyPuzzleMode();

    expect(loadSpy).toHaveBeenCalledWith(3);
    expect(game.mode).toBe('daily-puzzle');
    expect((controller as any).puzzleMenu.hide).toHaveBeenCalled();
  });

  test('submitTrainerMove correct: feedback, arrow, then the next position', () => {
    vi.useFakeTimers();
    try {
      const manager = {
        submitMove: vi.fn(() => ({ feedback: 'Genau!', correct: true })),
        progress: { done: 1 },
        getNextPosition: vi.fn(() => null),
      };
      const highlightMoves = vi.fn();
      const updateProgress = vi.fn();
      const move = { from: { r: 6, c: 4 }, to: { r: 4, c: 4 } };
      (controller.game as any).arrowRenderer = { highlightMoves };
      (controller as any).openingTrainerManager = manager;
      (controller as any).currentTrainerPosition = { hash: 'h1' };
      (controller as any).openingTrainerMenu = { updateProgress };

      controller.submitTrainerMove(move);
      controller.submitTrainerMove(move); // schon beantwortet, zählt nicht

      expect(manager.submitMove).toHaveBeenCalledOnce();
      expect(manager.submitMove).toHaveBeenCalledWith({ hash: 'h1' }, move);
      expect(updateProgress).toHaveBeenCalledWith('Genau!', true);
      expect(highlightMoves).toHaveBeenCalledWith([
        { fromR: 6, fromC: 4, toR: 4, toC: 4, colorKey: 'green' },
      ]);
      expect(manager.getNextPosition).not.toHaveBeenCalled();
      vi.advanceTimersByTime(1000);
      expect(manager.getNextPosition).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  test('submitTrainerMove without manager is a silent no-op', async () => {
    const { notificationUI } = await import('../js/ui/NotificationUI.js');
    (controller as any).openingTrainerManager = null;

    controller.submitTrainerMove({ from: { r: 0, c: 0 }, to: { r: 1, c: 1 } });

    expect(notificationUI.show).not.toHaveBeenCalled();
  });

  test('startOpeningTrainerMode wires manager, menu and strategy', async () => {
    await controller.startOpeningTrainerMode();

    expect(game.mode).toBe('opening-trainer');
    expect(game.phase).toBe(PHASES.PLAY);
    expect((controller as any).openingTrainerManager).toBeDefined();
    expect((controller as any).openingTrainerMenu).toBeDefined();
    expect((controller as any).currentModeStrategy).toBeDefined();
  });
});

describe('AI setup timers, trainer retry and game-end book learning', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('placing the white king schedules the AI king placement', () => {
    vi.useFakeTimers();
    game.phase = PHASES.SETUP_WHITE_KING;
    game.isAI = true;
    game.aiSetupKing = vi.fn();

    controller.placeKing(6, 4, 'white');

    expect(game.aiSetupKing).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5000);
    expect(game.aiSetupKing).toHaveBeenCalledTimes(1);
  });

  test('loadGame in black-king setup phase triggers AI king placement after the delay', () => {
    vi.useFakeTimers();
    storageManager.loadGame.mockReturnValue({} as any);
    (storageManager.loadStateIntoGame as any).mockImplementation((g: any) => {
      g.phase = PHASES.SETUP_BLACK_KING;
      g.isAI = true;
      return true;
    });
    game.aiSetupKing = vi.fn();

    (controller as any).loadGame();

    expect(game.aiSetupKing).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5000);
    expect(game.aiSetupKing).toHaveBeenCalledTimes(1);
  });

  test('loadGame in black-pieces setup phase triggers AI piece placement after the delay', () => {
    vi.useFakeTimers();
    storageManager.loadGame.mockReturnValue({} as any);
    (storageManager.loadStateIntoGame as any).mockImplementation((g: any) => {
      g.phase = PHASES.SETUP_BLACK_PIECES;
      g.isAI = true;
      return true;
    });
    game.aiSetupPieces = vi.fn();

    (controller as any).loadGame();

    expect(game.aiSetupPieces).not.toHaveBeenCalled();
    vi.advanceTimersByTime(5000);
    expect(game.aiSetupPieces).toHaveBeenCalledTimes(1);
  });

  test('trainer menu callback loads the next position', async () => {
    await controller.startOpeningTrainerMode();
    const manager = (controller as any).openingTrainerManager;
    const spy = vi.spyOn(manager, 'getNextPosition');
    spy.mockClear();

    (controller as any).openingTrainerMenu.cb();

    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('submitTrainerMove incorrect: shows the book move and waits for the player', () => {
    vi.useFakeTimers();
    const expected = { from: { r: 7, c: 2 }, to: { r: 6, c: 2 } };
    const manager = {
      submitMove: vi.fn(() => ({ feedback: 'Daneben.', correct: false, expected })),
      progress: {},
      getNextPosition: vi.fn(() => null),
    };
    const highlightMoves = vi.fn();
    const updateProgress = vi.fn();
    (controller.game as any).arrowRenderer = { highlightMoves };
    (controller as any).openingTrainerManager = manager;
    (controller as any).currentTrainerPosition = { hash: 'h1' };
    (controller as any).openingTrainerMenu = { updateProgress };

    controller.submitTrainerMove({ from: { r: 6, c: 4 }, to: { r: 4, c: 4 } });

    expect(updateProgress).toHaveBeenCalledWith('Daneben.', false);
    expect(highlightMoves).toHaveBeenCalledWith([
      { fromR: 7, fromC: 2, toR: 6, toC: 2, colorKey: 'green' },
    ]);
    vi.advanceTimersByTime(5000);
    expect(manager.getNextPosition).not.toHaveBeenCalled();
  });

  test('handleGameEnd applies the result to the opening book', async () => {
    const { openingBook } = await import('../js/ai/OpeningBook.js');
    const applySpy = vi.spyOn(openingBook, 'applyGameResult').mockImplementation(() => {});
    (controller as any).handleGameEnd.mockRestore?.();
    (controller as any).heatmapUI = null;
    game.initialBoard = Array.from({ length: 9 }, () => Array(9).fill(null));
    game.moveHistory = [
      { from: { r: 6, c: 4 }, to: { r: 4, c: 4 }, piece: { type: 'p', color: 'white' } },
    ];
    game.stats = { totalMoves: 2, promotions: 0 };

    controller.handleGameEnd('win', 'white');

    expect(applySpy).toHaveBeenCalledWith(
      [expect.objectContaining({ piece: 'p' })],
      'white',
      'win',
      game.initialBoard
    );
    applySpy.mockRestore();
  });

  test('campaign survival: king alive after required moves wins', async () => {
    const { campaignManager } = await import('../js/campaign/CampaignManager.js');
    vi.spyOn(campaignManager, 'getLevel').mockReturnValue({
      winCondition: { type: 'survival', requiredMoves: 2 },
    } as any);
    game.campaignMode = true;
    game.currentLevelId = 'survival_test';
    game.stats = { totalMoves: 4 };
    game.turn = 'white';
    game.board[8][4] = { type: 'k', color: 'white', hasMoved: true };

    controller.checkCampaignObjectives();

    expect(controller.handleGameEnd).toHaveBeenCalledWith('win', 'white');
  });
});

describe('coverage rest: initGame, placeKing, puzzle/trainer paths', () => {
  const withStore = (store: Record<string, string>, fn: () => void) => {
    const ls: any = (globalThis as any).localStorage;
    const orig = ls.getItem;
    ls.getItem = (k: string) => (k in store ? store[k] : null);
    try {
      fn();
    } finally {
      ls.getItem = orig;
    }
  };
  const SEEN = { schach9x9_tutorial_seen: '1' };

  test('initGame selects CampaignModeStrategy for campaign mode', () => {
    withStore(SEEN, () => {
      controller.initGame(18, 'campaign');
      expect((controller as any).currentModeStrategy).toBeInstanceOf(CampaignModeStrategy);
    });
  });

  test('initGame falls back to SetupModeStrategy for unknown modes', () => {
    const initSpy = vi.spyOn(SetupModeStrategy.prototype, 'init').mockImplementation(() => {});
    try {
      withStore(SEEN, () => {
        controller.initGame(10, 'bogus-mode' as any);
        expect((controller as any).currentModeStrategy).toBeInstanceOf(SetupModeStrategy);
      });
    } finally {
      initSpy.mockRestore();
    }
  });

  test('initGame delegates daily-puzzle and opening-trainer to their starters', () => {
    const dailySpy = vi.spyOn(controller, 'startDailyPuzzleMode').mockImplementation(() => {});
    const trainerSpy = vi
      .spyOn(controller, 'startOpeningTrainerMode')
      .mockImplementation(() => {});
    try {
      withStore(SEEN, () => {
        controller.initGame(0, 'daily-puzzle');
        expect(dailySpy).toHaveBeenCalledTimes(1);
        expect((controller as any).currentModeStrategy).toBeNull();

        controller.initGame(0, 'opening-trainer');
        expect(trainerSpy).toHaveBeenCalledTimes(1);
        expect((controller as any).currentModeStrategy).toBeNull();
      });
    } finally {
      dailySpy.mockRestore();
      trainerSpy.mockRestore();
    }
  });

  test('initGame restores the saved menu settings', () => {
    const initSpy = vi.spyOn(ClassicModeStrategy.prototype, 'init').mockImplementation(() => {});
    const tcSpy = vi.spyOn(controller.timeManager, 'setTimeControl');
    try {
      withStore(
        {
          ...SEEN,
          chess_ai_opponent: 'false',
          chess_ai_personality: 'aggressive',
          chess_ai_difficulty: 'expert',
          chess_clock_enabled: 'true',
          chess_time_control: 'blitz5',
          chess_tutor_mode: 'standard',
        },
        () => {
          game.isAI = true;
          controller.initGame(10, 'classic');
          expect(game.isAI).toBe(false);
          expect(game.aiPersonality).toBe('aggressive');
          expect(game.difficulty).toBe('expert');
          expect(game.clockEnabled).toBe(true);
          expect(tcSpy).toHaveBeenCalledWith('blitz5');
          expect(game.tutorMode).toBe('standard');
        }
      );
    } finally {
      initSpy.mockRestore();
      tcSpy.mockRestore();
    }
  });

  test('handleCellClick falls back to game.handlePlayClick without a strategy', async () => {
    (controller as any).currentModeStrategy = null;
    game.phase = PHASES.PLAY;
    game.isAI = false;
    game.handlePlayClick = vi.fn().mockResolvedValue(undefined);

    await controller.handleCellClick(3, 3);

    expect(game.handlePlayClick).toHaveBeenCalledWith(3, 3);
  });

  test('sync3DSelection forwards to the 3D board when enabled', () => {
    const syncSelection = vi.fn();
    (window as any).battleChess3D = { enabled: true, syncSelection };
    try {
      (controller as any).sync3DSelection();
      expect(syncSelection).toHaveBeenCalledWith(game);
    } finally {
      delete (window as any).battleChess3D;
    }
  });

  test('placeKing rejects a cross-board corner corridor', () => {
    game.boardShape = 'cross';

    controller.placeKing(8, 1, 'white');

    expect(game.log).toHaveBeenCalledWith(de['log.onlyCenterCorridor']);
    expect(game.board[7][1]).toBeNull();
  });

  test('placeKing keeps a gifted piece that cannot relocate', () => {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        game.board[r][c] = { type: 'p', color: 'black' };
      }
    }
    game.board[7][4] = { type: 'p', color: 'white', gifted: true };

    controller.placeKing(8, 4, 'white');

    expect(game.log).toHaveBeenCalledWith(de['log.plundererPawnStays']);
    expect(game.board[7][4]).toEqual(expect.objectContaining({ type: 'p', gifted: true }));
  });

  test('upgradePiece delegates own pieces to the shop manager', () => {
    game.phase = PHASES.SETUP_WHITE_UPGRADES;
    game.board[6][4] = { type: 'p', color: 'white' };
    (controller as any).shopManager = { showUpgradeOptions: vi.fn() };

    controller.upgradePiece(6, 4);

    expect((controller as any).shopManager.showUpgradeOptions).toHaveBeenCalledWith(6, 4);
  });

  test('loadGame logs loadFailed when restoring the state fails', () => {
    storageManager.loadGame.mockReturnValue({} as any);
    storageManager.loadStateIntoGame.mockReturnValue(false);
    (renderBoard as any).mockClear();

    (controller as any).loadGame();

    expect(game.log).toHaveBeenCalledWith(expect.stringContaining('Fehler beim Laden'));
    expect(renderBoard).not.toHaveBeenCalled();
  });

  test('startPuzzleMode without index only shows the puzzle menu', () => {
    (controller as any).puzzleMenu = { show: vi.fn(), hide: vi.fn() };

    controller.startPuzzleMode();

    expect((controller as any).puzzleMenu.show).toHaveBeenCalledTimes(1);
  });

  test('loadPuzzle updates the 3D board when enabled', async () => {
    const { puzzleManager } = await import('../js/puzzleManager.js');
    vi.spyOn(puzzleManager, 'loadPuzzle').mockReturnValue({ id: 'p1' } as any);
    const updateFromGameState = vi.fn();
    (window as any).battleChess3D = { enabled: true, updateFromGameState };
    (controller as any).puzzleMenu = { show: vi.fn(), hide: vi.fn() };
    try {
      controller.loadPuzzle(0);
      expect(puzzleManager.loadPuzzle).toHaveBeenCalledWith(game, 0);
      expect(updateFromGameState).toHaveBeenCalledWith(game);
    } finally {
      delete (window as any).battleChess3D;
    }
  });

  test('randomPuzzle updates the 3D board when enabled', async () => {
    const { puzzleManager } = await import('../js/puzzleManager.js');
    vi.spyOn(puzzleManager, 'randomPuzzle').mockReturnValue({ id: 'p2' } as any);
    const updateFromGameState = vi.fn();
    (window as any).battleChess3D = { enabled: true, updateFromGameState };
    try {
      controller.randomPuzzle();
      expect(updateFromGameState).toHaveBeenCalledWith(game);
    } finally {
      delete (window as any).battleChess3D;
    }
  });

  test('nextPuzzle does nothing in daily-puzzle mode and updates 3D otherwise', async () => {
    const { puzzleManager } = await import('../js/puzzleManager.js');
    const nextSpy = vi.spyOn(puzzleManager, 'nextPuzzle').mockReturnValue({ id: 'p3' } as any);

    game.mode = 'daily-puzzle';
    controller.nextPuzzle();
    expect(nextSpy).not.toHaveBeenCalled();

    const updateFromGameState = vi.fn();
    (window as any).battleChess3D = { enabled: true, updateFromGameState };
    try {
      game.mode = 'puzzle';
      controller.nextPuzzle();
      expect(nextSpy).toHaveBeenCalledWith(game);
      expect(updateFromGameState).toHaveBeenCalledWith(game);
    } finally {
      delete (window as any).battleChess3D;
    }
  });

  test('startOpeningTrainerMode destroys the previous menu on restart', async () => {
    await controller.startOpeningTrainerMode();
    const firstMenu = (controller as any).openingTrainerMenu;
    const destroySpy = vi.spyOn(firstMenu, 'destroy');

    await controller.startOpeningTrainerMode();

    expect(destroySpy).toHaveBeenCalledTimes(1);
  });

  test('loadTrainerPosition returns early without a manager', () => {
    (controller as any).openingTrainerManager = null;
    const sentinel = { hash: 'keep-me' };
    (controller as any).currentTrainerPosition = sentinel;

    (controller as any).loadTrainerPosition();

    expect((controller as any).currentTrainerPosition).toBe(sentinel);
  });

  test('loadTrainerPosition updates the 3D board when enabled', async () => {
    await controller.startOpeningTrainerMode();
    // The unit-env book is empty, so stub the next position with a real
    // book hash (81 squares x 2 chars + turn char, kings only).
    const squares = Array(81).fill('..');
    squares[8 * 9 + 4] = 'wk';
    squares[0 * 9 + 4] = 'bk';
    const hash = squares.join('') + 'w';
    (controller as any).openingTrainerManager.getNextPosition = vi.fn().mockReturnValue({
      hash,
      expectedMove: { from: { r: 7, c: 4 }, to: { r: 5, c: 4 } },
      seenCount: 0,
    });
    const updateFromGameState = vi.fn();
    (window as any).battleChess3D = { enabled: true, updateFromGameState };
    try {
      (controller as any).loadTrainerPosition();
      expect(updateFromGameState).toHaveBeenCalledWith(game);
    } finally {
      delete (window as any).battleChess3D;
    }
  });

  test('requestHint warns when no tutor and no AI controller are available', async () => {
    game.tutorController = undefined;
    game.aiController = null;
    game.isAI = false;

    await controller.requestHint();

    expect(notificationUI.show).toHaveBeenCalledWith(de['toast.tipsUnavailableMode'], 'warning');
  });

  test('checkKingOnlyWin returns false without a board', () => {
    (game as any).board = undefined;
    expect((controller as any).checkKingOnlyWin('white')).toBe(false);
  });

  test('handleGameEnd logs a warning when book learning fails', () => {
    const bookSpy = vi.spyOn(openingBook, 'applyGameResult').mockImplementation(() => {
      throw new Error('book boom');
    });
    try {
      // The shared beforeEach spies handleGameEnd with a no-op; restore the
      // real method so the book-learning block actually runs.
      (controller.handleGameEnd as any).mockRestore();
      game.campaignMode = true;
      game.currentLevelId = undefined;
      game.stats = { totalMoves: 4, promotions: 0, accuracies: [] };
      game.initialBoard = game.board;
      game.moveHistory = [
        { piece: { type: 'p', color: 'white' }, from: { r: 6, c: 4 }, to: { r: 5, c: 4 } },
      ];

      controller.handleGameEnd('lose', 'black');

      expect(bookSpy).toHaveBeenCalled();
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Opening book learning failed'),
        expect.anything()
      );
    } finally {
      bookSpy.mockRestore();
    }
  });

  test('checkCampaignObjectives guards: not campaign, no level id, unknown level', () => {
    const getLevelSpy = vi.spyOn(campaignManager, 'getLevel');
    try {
      game.campaignMode = false;
      controller.checkCampaignObjectives();
      expect(getLevelSpy).not.toHaveBeenCalled();

      game.campaignMode = true;
      game.currentLevelId = undefined;
      controller.checkCampaignObjectives();
      expect(getLevelSpy).not.toHaveBeenCalled();

      game.currentLevelId = 'missing-level';
      getLevelSpy.mockReturnValue(undefined as never);
      controller.checkCampaignObjectives();
      expect(controller.handleGameEnd).not.toHaveBeenCalled();
    } finally {
      getLevelSpy.mockRestore();
    }
  });

  test('checkCampaignObjectives wins when the capture target is gone', () => {
    const getLevelSpy = vi.spyOn(campaignManager, 'getLevel').mockReturnValue({
      winCondition: { type: 'capture_target' },
      targetPiece: { r: 2, c: 2 },
    } as never);
    try {
      game.campaignMode = true;
      game.currentLevelId = 'capture-lvl';
      game.board[2][2] = null;

      controller.checkCampaignObjectives();
      expect(controller.handleGameEnd).toHaveBeenCalledWith('win', 'white');

      (controller.handleGameEnd as any).mockClear();
      game.board[2][2] = { type: 'p', color: 'black' };
      controller.checkCampaignObjectives();
      expect(controller.handleGameEnd).not.toHaveBeenCalled();
    } finally {
      getLevelSpy.mockRestore();
    }
  });
});
