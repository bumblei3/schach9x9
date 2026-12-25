// @vitest-environment node
/**
 * Focused tests for js/ai/aiWorker.ts — the AI Web Worker message protocol.
 *
 * aiWorker had only 40 % function coverage — the three self.onmessage handler
 * closures were never exercised. The worker is normally instantiated by the
 * browser, but its protocol is pure: it registers a single async onmessage
 * handler that dispatches on `type` and posts results back via
 * workerSelf.postMessage. We stub `self` (capturing postMessage), auto-mock
 * the aiEngine entry points, and drive each message type directly — locking
 * the whole protocol without a real Worker.
 */

import { describe, test, expect, vi, beforeEach } from 'vitest';
import { BOARD_VARIANTS, getCurrentBoardVariant } from '../../js/config.js';

// Capture postMessage calls and remember the registered handler.
const posted: any[] = [];
const workerStub: any = {
  onmessage: null as ((e: { data: any }) => Promise<void>) | null,
  postMessage: (msg: any) => {
    posted.push(msg);
  },
};
vi.stubGlobal('self', workerStub);
// Run the heartbeat callback once so the in-handler closures are exercised.
vi.stubGlobal('setInterval', (cb: () => void) => {
  cb();
  return 0 as unknown as ReturnType<typeof setInterval>;
});
vi.stubGlobal('clearInterval', () => {});

// Auto-mock aiEngine; the namespace import below resolves to the mocked module
// (vitest hoists vi.mock above imports), so we can configure return values.
vi.mock('../../js/aiEngine.js');
import * as aiEngine from '../../js/aiEngine.js';

// NOTE: config.js is intentionally NOT mocked — it only holds constants and
// harmless setters, and aiEngine.js imports many of its symbols at load time;
// a partial mock would crash the aiEngine import.
vi.mock('../../js/logger.js', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

// Importing the worker registers self.onmessage on our stub.
await import('../../js/ai/aiWorker.js');

function send(type: string, data: any, id = 'req-1') {
  return workerStub.onmessage!({ data: { type, data, id } });
}

beforeEach(() => {
  posted.length = 0;
  vi.clearAllMocks();
  // Re-arm default resolved values after clearAllMocks.
  // The aiEngine namespace import resolves to the auto-mock; cast to any so the
  // vitest mock helpers (mockResolvedValue etc.) type-check against tsc.
  const ai = aiEngine as any;
  ai.getBestMoveDetailed.mockResolvedValue({
    bestMove: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } },
    score: 123,
  });
  ai.evaluatePosition.mockResolvedValue(42);
  ai.getTopMoves.mockResolvedValue([
    { move: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } }, score: 1 },
  ]);
  ai.analyzePosition.mockReturnValue({ summary: 'ok' });
  // Exercise the progress callbacks registered inside the handlers.
  ai.setProgressCallback.mockImplementation((cb: (p: any) => void) => {
    cb({ depth: 1, score: 0 });
  });
});

describe('aiWorker protocol', () => {
  test('loadBook with valid book data does not warn', async () => {
    const logger = (await import('../../js/logger.js')).logger;
    await send('loadBook', { book: { metadata: { name: 'test' } } });
    expect(logger.warn).not.toHaveBeenCalled();
  });

  test('loadBook without book data logs a warning and does nothing', async () => {
    const logger = (await import('../../js/logger.js')).logger;
    await send('loadBook', null);
    expect(logger.warn).toHaveBeenCalled();
  });

  test('setBoardShape processes without throwing', async () => {
    await expect(send('setBoardShape', { shape: 'cross' as any })).resolves.toBeUndefined();
  });

  test('evaluatePosition posts the computed score', async () => {
    await send('evaluatePosition', { board: [], forColor: 'white' });
    expect(aiEngine.evaluatePosition).toHaveBeenCalledWith([], 'white');
    expect(posted.some(m => m.type === 'positionScore' && m.data === 42)).toBe(true);
  });

  test('getBestMove posts a bestMove result from the engine', async () => {
    await send('getBestMove', {
      board: [],
      color: 'white',
      depth: 3,
      config: { personality: 'NORMAL' },
      personality: 'NORMAL',
      moveNumber: 1,
    });
    expect(aiEngine.getBestMoveDetailed).toHaveBeenCalled();
    const best = posted.find(m => m.type === 'bestMove');
    expect(best).toBeDefined();
    expect(best.id).toBe('req-1');
    expect(best.data.bestMove).toEqual({ from: { r: 0, c: 0 }, to: { r: 1, c: 1 } });
  });

  test('getBestMove forwards the position rules (castling/EP) and game history to the engine', async () => {
    const rules = { castling: 0, ep: 30 };
    await send('getBestMove', {
      board: [],
      color: 'white',
      depth: 3,
      rules,
      positionHistory: ['a'],
    });
    expect(aiEngine.getBestMoveDetailed).toHaveBeenCalledWith(
      [],
      'white',
      3,
      expect.any(Object),
      undefined,
      rules,
      ['a']
    );
  });

  test('getBestMove spielt mit maxLoss einen Fehler, sonst den besten Zug', async () => {
    const mistake = { move: { from: { r: 1, c: 1 }, to: { r: 2, c: 1 } }, score: -90 };
    const best = { move: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } }, score: 10 };
    vi.mocked(aiEngine.getBestMoveDetailed).mockResolvedValue(best as never);
    const played = async (maxLoss?: number) => {
      const before = posted.length;
      await send('getBestMove', { board: [], color: 'black', depth: 2, maxLoss });
      return posted.slice(before).find(m => m.type === 'bestMove')!.data;
    };
    vi.mocked(aiEngine.getPlausibleMistake).mockResolvedValueOnce(mistake as never);
    expect(await played(300)).toEqual(mistake);
    vi.mocked(aiEngine.getPlausibleMistake).mockResolvedValueOnce(null);
    expect(await played(300)).toEqual(best);
    vi.mocked(aiEngine.getPlausibleMistake).mockClear();
    expect(await played()).toEqual(best);
    expect(aiEngine.getPlausibleMistake).not.toHaveBeenCalled();
  });

  test('getTopMoves forwards the position rules (castling/EP) and game history to the engine', async () => {
    const rules = { castling: 0, ep: 30 };
    await send('getTopMoves', {
      board: [],
      color: 'white',
      count: 1,
      depth: 2,
      rules,
      positionHistory: ['a'],
    });
    expect(aiEngine.getTopMoves).toHaveBeenCalledWith(
      [],
      'white',
      1,
      2,
      undefined,
      undefined,
      rules,
      undefined,
      ['a']
    );
  });

  test('getTopMoves reicht den mitzubewertenden Zug weiter', async () => {
    const include = { from: { r: 1, c: 1 }, to: { r: 2, c: 1 } };
    await send('getTopMoves', { board: [], color: 'white', count: 1, depth: 2, include });
    expect(vi.mocked(aiEngine.getTopMoves).mock.lastCall![7]).toBe(include);
  });

  test('getBestMove posts null on engine failure', async () => {
    (aiEngine as any).getBestMoveDetailed.mockRejectedValueOnce(new Error('boom'));
    const logger = (await import('../../js/logger.js')).logger;
    await send('getBestMove', { board: [], color: 'white', depth: 1 });
    expect(logger.error).toHaveBeenCalled();
    const best = posted.find(m => m.type === 'bestMove');
    expect(best.data).toBeNull();
  });

  test('getTopMoves posts top moves from the engine', async () => {
    await send('getTopMoves', { board: [], color: 'white', count: 1, depth: 2 });
    expect(aiEngine.getTopMoves).toHaveBeenCalled();
    expect(posted.some(m => m.type === 'topMoves')).toBe(true);
  });

  test('getTopMoves posts empty array on failure', async () => {
    (aiEngine as any).getTopMoves.mockRejectedValueOnce(new Error('boom'));
    await send('getTopMoves', { board: [], color: 'white', count: 1, depth: 2 });
    const top = posted.find(m => m.type === 'topMoves');
    expect(top.data).toEqual([]);
  });

  test('analyze posts the analysis result', async () => {
    await send('analyze', { board: [], color: 'white' });
    // Worker builds the analysis from the time-bounded getTopMoves
    // (ranked candidates + overall score). getBestMoveDetailed is NOT used
    // here (an empty timeParams would mean an unbounded search that hangs on
    // a 9x9 board at analysis depth).
    expect(aiEngine.getTopMoves).toHaveBeenCalled();
    const analysis = posted.find(m => m.type === 'analysis');
    expect(analysis).toBeDefined();
    expect(analysis.data).toEqual(
      expect.objectContaining({
        score: 1,
        topMoves: expect.arrayContaining([
          expect.objectContaining({
            move: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } },
            score: 1,
          }),
        ]),
      })
    );
  });

  test('search posts a bestMove result (legacy shape, spread into message)', async () => {
    await send('search', { board: [], color: 'white', depth: 2, personality: 'NORMAL' });
    expect(aiEngine.getBestMoveDetailed).toHaveBeenCalled();
    const best = posted.find(m => m.type === 'bestMove');
    expect(best).toBeDefined();
  });

  test('unknown message type logs a warning', async () => {
    const logger = (await import('../../js/logger.js')).logger;
    await send('definitely-not-a-real-type', {});
    expect(logger.warn).toHaveBeenCalled();
  });

  test('numeric ids pass sanitization; invalid ids become undefined', async () => {
    await send('evaluatePosition', { board: [], forColor: 'white' }, 42 as any);
    expect(posted.some(m => m.type === 'positionScore' && m.id === 42)).toBe(true);

    posted.length = 0;
    await send('getBestMove', { board: [], color: 'white', depth: 1 }, {} as any);
    const best = posted.find(m => m.type === 'bestMove');
    expect(best).toBeDefined();
    expect(best.id).toBeUndefined();
  });

  test('messages from unexpected origins are rejected', async () => {
    const logger = (await import('../../js/logger.js')).logger;
    workerStub.location = { origin: 'http://localhost:3000' };
    try {
      await workerStub.onmessage!({
        data: { type: 'evaluatePosition', data: { board: [], forColor: 'white' }, id: 'x' },
        origin: 'https://evil.example',
      });
      expect(logger.warn).toHaveBeenCalledWith(
        '[AI Worker] Rejected message from unexpected origin:',
        'https://evil.example'
      );
      expect(posted.length).toBe(0);
    } finally {
      delete workerStub.location;
    }
  });

  test('non-object messages and missing string type are ignored', async () => {
    const logger = (await import('../../js/logger.js')).logger;
    await workerStub.onmessage!({ data: null });
    await workerStub.onmessage!({ data: 'plain-string' });
    await workerStub.onmessage!({ data: { type: 42, data: {} } });
    expect(logger.warn).toHaveBeenCalledWith('[AI Worker] Message missing string type');
    expect(posted.length).toBe(0);
  });

  test('setBoardVariant applies variant + rules (const, alias, default)', async () => {
    const MG = await import('../../js/ai/MoveGenerator.js');
    const setRulesSpy = vi.spyOn(MG, 'setRules');
    const resetRulesSpy = vi.spyOn(MG, 'resetRules');
    try {
      await send('setBoardVariant', { variant: BOARD_VARIANTS.STANDARD_8X8 });
      expect(getCurrentBoardVariant()).toBe(BOARD_VARIANTS.STANDARD_8X8);
      expect(setRulesSpy).toHaveBeenCalledWith(expect.objectContaining({ ep: -1 }));
      expect(resetRulesSpy).not.toHaveBeenCalled();

      setRulesSpy.mockClear();
      await send('setBoardVariant', { variant: '8x8' });
      expect(getCurrentBoardVariant()).toBe(BOARD_VARIANTS.STANDARD_8X8);
      expect(setRulesSpy).toHaveBeenCalled();

      await send('setBoardVariant', { variant: BOARD_VARIANTS.SCHACH9X9 });
      expect(getCurrentBoardVariant()).toBe(BOARD_VARIANTS.SCHACH9X9);
      expect(resetRulesSpy).toHaveBeenCalled();
    } finally {
      setRulesSpy.mockRestore();
      resetRulesSpy.mockRestore();
      await send('setBoardVariant', { variant: BOARD_VARIANTS.SCHACH9X9 });
    }
  });

  test('getBestMove at moveNumber 0 clears the transposition table', async () => {
    const TT = await import('../../js/ai/transpositionTable.js');
    const clearSpy = vi.spyOn(TT, 'clearTranspositionTable');
    try {
      await send('getBestMove', { board: [], color: 'white', depth: 1, moveNumber: 0 });
      expect(clearSpy).toHaveBeenCalledTimes(1);
      clearSpy.mockClear();
      await send('getBestMove', { board: [], color: 'white', depth: 1, moveNumber: 2 });
      expect(clearSpy).not.toHaveBeenCalled();
    } finally {
      clearSpy.mockRestore();
    }
  });

  test('evaluatePosition/getTopMoves/analyze/search without data post nothing', async () => {
    await send('evaluatePosition', null);
    await send('getTopMoves', null);
    await send('analyze', null);
    await send('search', null);
    expect(posted.length).toBe(0);
    expect(aiEngine.evaluatePosition).not.toHaveBeenCalled();
    expect(aiEngine.getTopMoves).not.toHaveBeenCalled();
    expect(aiEngine.getBestMoveDetailed).not.toHaveBeenCalled();
  });

  test('analyze posts a zero analysis when getTopMoves throws', async () => {
    (aiEngine as any).getTopMoves.mockRejectedValueOnce(new Error('boom'));
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await send('analyze', { board: [], color: 'white' });
      const analysis = posted.find(m => m.type === 'analysis');
      expect(analysis.data).toEqual({ color: 'white', score: 0, depth: 4, nodes: 0, topMoves: [] });
      expect(errSpy).toHaveBeenCalled();
    } finally {
      errSpy.mockRestore();
    }
  });

  test('legacy SEARCH without payload posts nothing', async () => {
    await workerStub.onmessage!({ data: { type: 'SEARCH', id: 'legacy-1' } });
    expect(posted.length).toBe(0);
  });

  test('a throwing book metadata lands in the outer catch', async () => {
    const logger = (await import('../../js/logger.js')).logger;
    const evilBook: any = {};
    Object.defineProperty(evilBook, 'metadata', {
      get() {
        throw new Error('meta-boom');
      },
    });
    await send('loadBook', { book: evilBook });
    expect(logger.error).toHaveBeenCalledWith(
      '[AI Worker] Error handling message:',
      expect.anything()
    );
  });
});
