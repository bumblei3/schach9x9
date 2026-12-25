import { AI_DEPTH_CONFIG, AI_MISTAKES } from '../js/config.js';
import { describe, test, expect, afterEach, beforeEach, vi } from 'vitest';
import { PHASES } from '../js/gameEngine.js';
import { setLocale } from '../js/i18n.js';
import { logger } from '../js/logger.js';

// Setup JSDOM body
document.body.innerHTML = `
    <div id="spinner-overlay" style="display: none;"></div>
    <div id="ai-depth"></div>
    <div id="ai-nodes"></div>
    <div id="ai-best-move"></div>
    <div id="progress-fill"></div>
    <div id="eval-bar"></div>
    <div id="eval-score"></div>
    <div id="top-moves-content"></div>
    <div id="ai-status"></div>
`;

// Mock Worker before any imports
class MockWorker {
  onmessage: any;
  listeners: any;
  constructor() {
    this.onmessage = null;
    this.listeners = {};
  }
  postMessage = vi.fn();
  terminate = vi.fn();
  addEventListener = vi.fn((event, handler) => {
    this.listeners[event] = handler;
  });
  removeEventListener = vi.fn();
}
global.Worker = vi.fn().mockImplementation(function () {
  return new MockWorker();
});

// Mock fetch
global.fetch = vi.fn(() =>
  Promise.resolve({ ok: true, json: () => Promise.resolve({ e2e4: ['e2e5'] }) } as any)
);

// Mocks
vi.mock('../js/ui.js', () => ({
  updateStatus: vi.fn(),
  updateCapturedUI: vi.fn(),
  updateMoveHistoryUI: vi.fn(),
  renderBoard: vi.fn(),
  showModal: vi.fn(),
}));

vi.mock('../js/aiEngine.js', () => ({
  evaluatePosition: vi.fn().mockResolvedValue(0),
  getBestMove: vi.fn(),
  getParamsForElo: vi.fn(() => ({ maxDepth: 4, elo: 2500 })),
  convertBoardToInt: vi.fn(),
}));

const { AIController } = await import('../js/aiController.js');
const aiEngine = await import('../js/aiEngine.js');

describe('AIController Ultimate Precision V5 - Updated', () => {
  let game: any, controller: any;

  beforeEach(() => {
    game = {
      board: Array(9)
        .fill(null)
        .map(() => Array(9).fill(null)),
      phase: PHASES.PLAY,
      turn: 'black',
      difficulty: 'medium',
      moveHistory: [],
      positionHistory: [],
      blackCorridor: { rowStart: 0, colStart: 3 },
      points: 15,
      drawOffered: false,
      drawOfferedBy: 'white',
      mode: 'pve',
      placeKing: vi.fn(),
      placeShopPiece: vi.fn(() => game.points--),
      finishSetupPhase: vi.fn(),
      resign: vi.fn(),
      offerDraw: vi.fn(),
      acceptDraw: vi.fn(),
      declineDraw: vi.fn(),
      executeMove: vi.fn(),
      log: vi.fn(),
      isInsufficientMaterial: vi.fn(() => false),
      getBoardHash: vi.fn(() => 'hash'),
      calculateMaterialAdvantage: vi.fn(() => 0),
      renderBoard: vi.fn(),
      showModal: vi.fn(),
      analysisMode: false,
      getAllLegalMoves: vi.fn(() => []),
      arrowRenderer: { clearArrows: vi.fn(), drawArrow: vi.fn() },
      halfMoveClock: 0,
      findKing: vi.fn(() => ({ r: 1, c: 4 })),
      isInCheck: vi.fn(() => false),
      gameController: {
        placeKing: (r: number, c: number, color: string) => game.placeKing(r, c, color),
        placeShopPiece: (r: number, c: number) => game.placeShopPiece(r, c),
        finishSetupPhase: () => game.finishSetupPhase(),
        resign: (color: string) => game.resign(color),
        offerDraw: (color: string) => game.offerDraw(color),
        acceptDraw: () => game.acceptDraw(),
        declineDraw: () => game.declineDraw(),
        shopManager: {
          aiPerformUpgrades: vi.fn(),
        },
      },
    };
    controller = new AIController(game as any);
    vi.clearAllMocks();
  });

  test('aiMove - should resign based on material and score', async () => {
    (aiEngine.evaluatePosition as any).mockResolvedValue(-2000);
    (game.calculateMaterialAdvantage as any).mockReturnValue(20); // White +20
    await controller.aiMove();
    expect(game.resign).toHaveBeenCalledWith('black');
  });

  test('aiMove - should NOT resign in upgrade mode despite material disadvantage', async () => {
    game.mode = 'upgrade';
    (aiEngine.evaluatePosition as any).mockResolvedValue(-2000); // Standard resign is -1500, but logic says -3000 for upgrade
    (game.calculateMaterialAdvantage as any).mockReturnValue(20); // 20 material diff (would trigger >15 normal logic)

    // Start aiMove but don't await immediately, as it waits for workers
    const movePromise = controller.aiMove();

    // Wait a tick for workers to initialize
    await new Promise(resolve => setTimeout(resolve, 0));

    // Simulate worker response to resolve the move promise
    if (controller.aiWorkers.length > 0) {
      const worker = controller.aiWorkers[0];
      const messageEvent = {
        data: {
          type: 'bestMove',
          data: { move: { from: { r: 1, c: 4 }, to: { r: 2, c: 4 } } },
        },
      } as MessageEvent;
      // Simulate 'bestMove' message to resolve the promise
      if (worker.listeners && worker.listeners['message']) {
        worker.listeners['message'](messageEvent);
      }
      if (worker.onmessage) {
        worker.onmessage(messageEvent);
      }
    }

    await movePromise;

    expect(game.resign).not.toHaveBeenCalled();
    expect(game.log).not.toHaveBeenCalledWith(expect.stringContaining('gibt auf'));
  });

  test('aiMove - SHOULD resign in upgrade mode if score is terrible', async () => {
    game.mode = 'upgrade';
    (aiEngine.evaluatePosition as any).mockResolvedValue(-3001); // Threshold is -3000

    await controller.aiMove();

    expect(game.resign).toHaveBeenCalledWith('black');
  });

  test('aiMove - resign log follows the locale (en)', async () => {
    setLocale('en');
    try {
      (aiEngine.evaluatePosition as any).mockResolvedValue(-2000);
      (game.calculateMaterialAdvantage as any).mockReturnValue(0);

      await controller.aiMove();

      expect(game.log).toHaveBeenCalledWith('AI resigns (hopeless position).');
      expect(game.resign).toHaveBeenCalledWith('black');
    } finally {
      setLocale('de');
    }
  });
  test('aiMove - thinking status follows the locale (en)', async () => {
    setLocale('en');
    try {
      (aiEngine.evaluatePosition as any).mockResolvedValue(0);
      (game.calculateMaterialAdvantage as any).mockReturnValue(0);

      const movePromise = controller.aiMove();
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(document.querySelector('#ai-status')?.textContent).toBe('AI is thinking…');

      if (controller.aiWorkers.length > 0) {
        const worker = controller.aiWorkers[0];
        const messageEvent = {
          data: {
            type: 'bestMove',
            data: { move: { from: { r: 1, c: 4 }, to: { r: 2, c: 4 } } },
          },
        } as MessageEvent;
        if (worker.listeners && worker.listeners['message']) {
          worker.listeners['message'](messageEvent);
        }
        if (worker.onmessage) {
          worker.onmessage(messageEvent);
        }
      }
      await movePromise;
    } finally {
      setLocale('de');
    }
  });

  test('aiSetupPieces - affordable piece logic', () => {
    game.points = 1;
    controller.aiSetupPieces();
    expect(game.placeShopPiece).toHaveBeenCalled();
  });

  test('aiSetupUpgrades - spends the classic upgrade purse', () => {
    game.mode = 'upgrade';
    game.gameController = {
      shopManager: {
        aiPerformUpgrades: vi.fn(),
      },
    };

    controller.aiSetupUpgrades();
    expect(game.gameController.shopManager.aiPerformUpgrades).toHaveBeenCalled();
  });

  test('aiSetupUpgrades - performs upgrades in other modes', () => {
    game.mode = 'upgrade8x8';
    // Mock shopManager
    game.gameController = {
      shopManager: {
        aiPerformUpgrades: vi.fn(),
      },
    };

    controller.aiSetupUpgrades();
    expect(game.gameController.shopManager.aiPerformUpgrades).toHaveBeenCalled();
  });

  test('getHint - returns null when worker pool is empty', async () => {
    controller.initWorkerPool = () => {};
    controller.aiWorkers = [];
    const result = await controller.getHint();
    expect(result).toBeNull();
  });

  test('setBoardVariantForWorkers posts to the single and pooled workers', () => {
    const single: any = { postMessage: vi.fn() };
    const pooled: any = { postMessage: vi.fn() };
    controller.aiWorker = single;
    controller.aiWorkers = [pooled];

    controller.setBoardVariantForWorkers('8x8');

    const payload = { type: 'setBoardVariant', data: { variant: '8x8' } };
    expect(single.postMessage).toHaveBeenCalledWith(payload);
    expect(pooled.postMessage).toHaveBeenCalledWith(payload);
  });

  test('aiSetupPieces breaks when nothing is affordable', () => {
    game.blackCorridor = 3;
    game.points = 0.5;
    controller.aiSetupPieces();
    expect(game.placeShopPiece).not.toHaveBeenCalled();
  });

  test('aiSetupPieces breaks when the corridor is full', () => {
    game.blackCorridor = 3;
    game.points = 10;
    for (let r = 0; r < 3; r++) {
      for (let c = 3; c < 6; c++) {
        game.board[r][c] = { type: 'p', color: 'black' };
      }
    }
    controller.aiSetupPieces();
    expect(game.placeShopPiece).not.toHaveBeenCalled();
  });

  test('initWorkerPool logs a fetch failure for the opening book', async () => {
    (global.fetch as any).mockRejectedValueOnce(new Error('net down'));
    const errSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    try {
      controller.initWorkerPool();
      await vi.waitFor(() =>
        expect(errSpy).toHaveBeenCalledWith(
          expect.stringContaining('Could not load opening-book.json'),
          expect.anything()
        )
      );
    } finally {
      errSpy.mockRestore();
    }
  });

  test('initWorkerPool logs an HTTP failure for the opening book', async () => {
    (global.fetch as any).mockResolvedValueOnce({
      ok: false,
      status: 404,
      json: async () => ({}),
    });
    const errSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    try {
      controller.initWorkerPool();
      await vi.waitFor(() =>
        expect(
          errSpy.mock.calls.some(
            c =>
              String(c[0]).includes('Could not load opening-book.json') &&
              String((c[1] as Error)?.message).includes('HTTP error! status: 404')
          )
        ).toBe(true)
      );
    } finally {
      errSpy.mockRestore();
    }
  });

  test('initWorkerPool logs construction failures and the empty pool', () => {
    const OrigWorker = (globalThis as any).Worker;
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('no worker');
        }
      }
    );
    const errSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    try {
      controller.initWorkerPool();
      expect(controller.aiWorkers.length).toBe(0);
      const messages = errSpy.mock.calls.map(c => String(c[0]));
      expect(messages.some(m => m.includes('Failed to initialize worker'))).toBe(true);
      expect(messages.some(m => m.includes('no workers available'))).toBe(true);
    } finally {
      errSpy.mockRestore();
      vi.stubGlobal('Worker', OrigWorker);
    }
  });

  describe('requestTopMoves', () => {
    let created: any[];
    const OrigWorker = (globalThis as any).Worker;
    const reply = [{ move: { from: { r: 6, c: 4 }, to: { r: 4, c: 4 } }, score: 42 }];
    const searches = () =>
      created.flatMap(w =>
        w.postMessage.mock.calls
          .map((c: any[]) => c[0])
          .filter((m: any) => m.type === 'getTopMoves')
          .map((m: any) => ({ worker: w, id: m.id, data: m.data }))
      );

    beforeEach(() => {
      created = [];
      vi.stubGlobal(
        'Worker',
        class {
          onmessage: unknown = null;
          postMessage = vi.fn();
          terminate = vi.fn();
          constructor() {
            created.push(this);
          }
        }
      );
      controller.aiWorkers = [];
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.stubGlobal('Worker', OrigWorker);
    });

    test('sucht in einem eigenen Worker und liefert dessen Antwort', async () => {
      const pending = controller.requestTopMoves(3, 4, 1000);
      const [search] = searches();
      expect(controller.aiWorkers).not.toContain(search.worker);
      expect(search.data).toMatchObject({ count: 3, depth: 4, maxTimeMs: 1000 });
      search.worker.onmessage({ data: { type: 'topMoves', id: 'fremd', data: [] } });
      search.worker.onmessage({ data: { type: 'topMoves', id: search.id, data: reply } });
      await expect(pending).resolves.toEqual(reply);
    });

    test('zwei gleiche Anfragen teilen sich eine Suche', async () => {
      const first = controller.requestTopMoves(3, 4, 1000);
      const second = controller.requestTopMoves(3, 4, 1000);
      expect(searches()).toHaveLength(1);
      const [search] = searches();
      search.worker.onmessage({ data: { type: 'topMoves', id: search.id, data: reply } });
      await expect(Promise.all([first, second])).resolves.toEqual([reply, reply]);
    });

    test('eine neue Stellung beendet die alte Suche', async () => {
      const old = controller.requestTopMoves(3, 4, 1000);
      game.turn = game.turn === 'white' ? 'black' : 'white';
      const next = controller.requestTopMoves(3, 4, 1000);
      await expect(old).resolves.toEqual([]);
      const [first, second] = searches();
      expect(first.worker.terminate).toHaveBeenCalled();
      expect(second.worker).not.toBe(first.worker);
      second.worker.onmessage({ data: { type: 'topMoves', id: second.id, data: reply } });
      await expect(next).resolves.toEqual(reply);
    });

    test('liefert nach dem Zeitlimit [] und beendet die Suche', async () => {
      vi.useFakeTimers();
      const pending = controller.requestTopMoves(3, 4, 10);
      await vi.advanceTimersByTimeAsync(2510);
      await expect(pending).resolves.toEqual([]);
      expect(searches()[0].worker.terminate).toHaveBeenCalled();
    });
  });

  test('requestTopMoves returns [] when the pool yields no workers', async () => {
    const OrigWorker = (globalThis as any).Worker;
    vi.stubGlobal(
      'Worker',
      class {
        constructor() {
          throw new Error('no worker');
        }
      }
    );
    const warnSpy = vi.spyOn(logger, 'warn').mockImplementation(() => {});
    try {
      controller.aiWorkers = [];
      await expect(controller.requestTopMoves()).resolves.toEqual([]);
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('no workers'));
    } finally {
      warnSpy.mockRestore();
      vi.stubGlobal('Worker', OrigWorker);
    }
  });

  test.each([
    ['easy', 0, AI_MISTAKES.easy!.maxLoss],
    ['easy', 0.99, undefined],
    ['expert', 0, undefined],
  ])('aiMove auf %s, Wurf %s: maxLoss %s, Tiefe unverändert', async (difficulty, roll, maxLoss) => {
    (aiEngine.evaluatePosition as any).mockResolvedValue(0);
    game.difficulty = difficulty;
    const randomSpy = vi.spyOn(Math, 'random').mockReturnValue(roll);
    try {
      const movePromise = controller.aiMove();
      await new Promise(resolve => setTimeout(resolve, 0));
      const worker = controller.aiWorkers[0];
      const dispatch = (worker.postMessage as any).mock.calls
        .map((c: any[]) => c[0])
        .find((m: any) => m.type === 'getBestMove');
      expect(dispatch.data.maxLoss).toBe(maxLoss);
      expect(dispatch.data.depth).toBe(AI_DEPTH_CONFIG[difficulty as keyof typeof AI_DEPTH_CONFIG]);

      const messageEvent = {
        data: {
          type: 'bestMove',
          data: { move: { from: { r: 1, c: 4 }, to: { r: 3, c: 4 } }, score: 10 },
        },
      } as MessageEvent;
      worker.listeners?.['message']?.(messageEvent);
      worker.onmessage?.(messageEvent);
      await movePromise;
    } finally {
      randomSpy.mockRestore();
    }
  });

  test('aiMove displays the PV line from the worker reply', async () => {
    game.board[1][4] = { type: 'p', color: 'black' };
    game.getValidMoves = vi.fn(() => [{ r: 3, c: 4 }]);
    (aiEngine.evaluatePosition as any).mockResolvedValue(0);
    const movePromise = controller.aiMove();
    await new Promise(resolve => setTimeout(resolve, 0));

    const worker = controller.aiWorkers[0];
    const messageEvent = {
      data: {
        type: 'bestMove',
        data: {
          move: { from: { r: 1, c: 4 }, to: { r: 3, c: 4 } },
          score: 50,
          pv: 'e7e5 e2 x',
        },
      },
    } as MessageEvent;
    if (worker.listeners && worker.listeners['message']) {
      worker.listeners['message'](messageEvent);
    }
    if (worker.onmessage) {
      worker.onmessage(messageEvent);
    }
    await movePromise;

    expect(document.getElementById('ai-best-move')!.textContent).toContain('KI Plan: e7e5 e2 x');
  });

  test('aiMove completes via worker errors when all workers fail', async () => {
    (aiEngine.evaluatePosition as any).mockResolvedValue(0);
    const errSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});
    try {
      const movePromise = controller.aiMove();
      await new Promise(resolve => setTimeout(resolve, 0));

      for (const worker of controller.aiWorkers) {
        (worker as any).onerror?.(new Error('worker boom'));
      }
      await movePromise;

      expect(errSpy).toHaveBeenCalledWith(
        expect.stringContaining('Worker 0 error'),
        expect.anything()
      );
      expect(game.log).toHaveBeenCalledWith(expect.stringContaining('kann nicht ziehen'));
    } finally {
      errSpy.mockRestore();
    }
  });

  test('aiMove times out after 30s when workers never reply', async () => {
    (aiEngine.evaluatePosition as any).mockResolvedValue(0);
    vi.useFakeTimers();
    try {
      const movePromise = controller.aiMove();
      await vi.advanceTimersByTimeAsync(30000);
      await expect(movePromise).resolves.toBeUndefined();
      expect(game.log).toHaveBeenCalledWith(expect.stringContaining('kann nicht ziehen'));

      // A late worker reply after the timeout must not process again.
      const worker = controller.aiWorkers[0];
      const lateEvent = {
        data: {
          type: 'bestMove',
          data: { move: { from: { r: 1, c: 4 }, to: { r: 3, c: 4 } }, score: 10 },
        },
      } as MessageEvent;
      if (worker.listeners && worker.listeners['message']) {
        worker.listeners['message'](lateEvent);
      }
      expect(game.executeMove).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  test('analyzePosition guards when inactive and dispatches when active', () => {
    const fake: any = { postMessage: vi.fn(), onmessage: null, terminate: vi.fn() };
    controller.aiWorkers = [fake];
    game.analysisMode = false;
    controller.analysisActive = false;

    controller.analyzePosition();
    expect(fake.postMessage).not.toHaveBeenCalled();

    game.analysisMode = true;
    controller.analyzePosition();
    expect(fake.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'analyze',
        data: expect.objectContaining({ depth: 8, topMovesCount: 3, color: 'black' }),
      })
    );
  });
});
