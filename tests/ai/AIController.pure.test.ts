import { describe, test, expect, beforeEach, vi } from 'vitest';
import { AIController } from '../../js/aiController.js';
import { PHASES } from '../../js/gameEngine.js';
import * as UI from '../../js/ui.js';

vi.mock('../../js/ui.js', () => ({
  updateStatus: vi.fn(),
  showModal: vi.fn(),
  closeModal: vi.fn(),
  updateMoveHistoryUI: vi.fn(),
  renderEvalGraph: vi.fn(),
  drawEngineArrow: vi.fn(),
  renderBoard: vi.fn(),
}));

vi.mock('../../js/aiEngine.js', () => ({
  evaluatePosition: vi.fn().mockResolvedValue(0),
  getBestMove: vi.fn(),
  getParamsForElo: vi.fn(() => ({ maxDepth: 4, elo: 2500 })),
  convertBoardToInt: vi.fn(() => new Int32Array(81)),
}));

// Minimal Worker mock; aiController methods under test don't drive the pool.
class MockWorker {
  onmessage: ((e: any) => void) | null = null;
  postMessage = vi.fn();
  terminate = vi.fn();
  addEventListener = vi.fn();
  removeEventListener = vi.fn();
}
// @ts-ignore
global.Worker = MockWorker;
Object.defineProperty(global.navigator, 'hardwareConcurrency', { value: 4, configurable: true });

function makeGame(overrides: any = {}): any {
  return {
    board: Array(9)
      .fill(null)
      .map(() => Array(9).fill(null)),
    phase: PHASES.PLAY,
    turn: 'black',
    difficulty: 'medium',
    mode: 'standard',
    boardShape: null,
    boardSize: 9,
    moveHistory: [],
    positionHistory: [],
    points: 15,
    drawOffered: false,
    drawOfferedBy: null,
    halfMoveClock: 0,
    lastMove: null,
    gameController: {
      resign: vi.fn(),
      offerDraw: vi.fn(),
      acceptDraw: vi.fn(),
      declineDraw: vi.fn(),
      placeKing: vi.fn(),
      placeShopPiece: vi.fn(),
      finishSetupPhase: vi.fn(),
    },
    analysisManager: null,
    evaluationBar: null,
    arrowRenderer: { clearArrows: vi.fn(), drawArrow: vi.fn() },
    findKing: vi.fn().mockReturnValue({ r: 0, c: 4 }),
    getAllLegalMoves: vi.fn().mockReturnValue([]),
    executeMove: vi.fn(),
    calculateMaterialAdvantage: vi.fn().mockReturnValue(0),
    isInsufficientMaterial: vi.fn().mockReturnValue(false),
    getBoardHash: vi.fn().mockReturnValue('h'),
    renderBoard: vi.fn(),
    log: vi.fn(),
    ...overrides,
  };
}

describe('AIController pure-method coverage', () => {
  let controller: AIController;
  let game: any;

  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = `
      <div id="ai-depth"></div>
      <div id="ai-nodes"></div>
      <div id="ai-best-move"></div>
      <div id="progress-fill"></div>
      <div id="analysis-engine-info"></div>
    `;
    game = makeGame();
    controller = new AIController(game);
  });

  // --- terminate ---
  test('terminate clears pool workers', () => {
    const w = new MockWorker();
    controller.aiWorkers = [w] as any;
    controller.terminate();
    expect(w.terminate).toHaveBeenCalled();
    expect(controller.aiWorkers.length).toBe(0);
  });

  test('terminate handles null aiWorker without throwing', () => {
    controller.aiWorker = null;
    controller.aiWorkers = [];
    expect(() => controller.terminate()).not.toThrow();
  });

  test('terminate clears aiWorker when present', () => {
    const w = new MockWorker();
    controller.aiWorker = w as any;
    controller.terminate();
    expect(w.terminate).toHaveBeenCalled();
    expect(controller.aiWorker).toBeNull();
  });

  // --- setBoardShapeForWorkers ---
  test('setBoardShapeForWorkers posts to main + pool workers', () => {
    const main = new MockWorker();
    const pool = new MockWorker();
    controller.aiWorker = main as any;
    controller.aiWorkers = [pool] as any;
    controller.setBoardShapeForWorkers('cross');
    expect(main.postMessage).toHaveBeenCalledWith({
      type: 'setBoardShape',
      data: { shape: 'cross' },
    });
    expect(pool.postMessage).toHaveBeenCalledWith({
      type: 'setBoardShape',
      data: { shape: 'cross' },
    });
  });

  test('setBoardShapeForWorkers works with no workers', () => {
    controller.aiWorker = null;
    controller.aiWorkers = [];
    expect(() => controller.setBoardShapeForWorkers('standard')).not.toThrow();
  });

  // --- handleWorkerMessage dispatch ---
  test('analysis results are shown from White’s point of view', () => {
    const update = vi.fn();
    const bar = { update: vi.fn(), show: vi.fn() };
    controller.analysisUI = { update } as any;
    Object.assign(controller.game, { turn: 'black', analysisMode: true, evaluationBar: bar });
    const send = (color: string) =>
      (controller as any).handleWorkerMessage(
        { data: { type: 'analysis', data: { color, score: 300, topMoves: [] } } } as any,
        0
      );
    send('white'); // alte Stellung, wird verworfen
    expect(update).not.toHaveBeenCalled();
    send('black');
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ score: -300 }));
    expect(bar.update).toHaveBeenCalledWith(-300);
  });

  test('handleWorkerMessage bestMove stores lastBestMove', () => {
    const data = { move: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } } };
    (controller as any).handleWorkerMessage({ data: { type: 'bestMove', data } } as any, 0);
    expect(game.lastBestMove).toBe(data);
  });

  test('handleWorkerMessage analysis delegates to handleAnalysisResult', () => {
    const analysisUI: any = { update: vi.fn() };
    controller.analysisUI = analysisUI;
    const payload = { score: 12, topMoves: [] };
    game.turn = 'white';
    controller.analysisActive = true;
    (controller as any).handleWorkerMessage(
      { data: { type: 'analysis', data: payload } } as any,
      0
    );
    expect(analysisUI.update).toHaveBeenCalledWith(payload);
  });

  // --- handleAnalysisResult ---
  test('handleAnalysisResult updates bestMoves + eval bar when topMoves present', () => {
    const evalUpdate = vi.fn();
    game.turn = 'white';
    controller.analysisActive = true;
    game.evaluationBar = { update: evalUpdate };
    game.analysisManager = { updateArrows: vi.fn() };
    const topMoves = [
      { move: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } }, score: 50, notation: 'e4' },
    ];
    (controller as any).handleAnalysisResult({ score: 50, topMoves });
    expect(game.bestMoves.length).toBe(1);
    expect(evalUpdate).toHaveBeenCalledWith(50);
    expect(game.analysisManager.updateArrows).toHaveBeenCalled();
  });

  test('handleAnalysisResult without analysisUI still updates bestMoves', () => {
    controller.analysisUI = null;
    controller.analysisActive = true;
    const topMoves = [
      { move: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } }, score: 5, notation: 'a1' },
    ];
    (controller as any).handleAnalysisResult({ score: 5, topMoves });
    expect(game.bestMoves.length).toBe(1);
  });

  test('a result that arrives after the analysis was closed is ignored', () => {
    game.evaluationBar = { update: vi.fn() };
    (controller as any).handleAnalysisResult({ score: 50, topMoves: [] });
    expect(game.evaluationBar.update).not.toHaveBeenCalled();
    expect(controller.analysisActive).toBe(false);
  });

  test('handleAnalysisResult without topMoves does not set bestMoves', () => {
    (controller as any).handleAnalysisResult({ score: 100 });
    expect(game.bestMoves).toBeUndefined();
  });

  // --- updateAIProgress ---
  test('updateAIProgress returns early on null data', () => {
    expect(() => controller.updateAIProgress(null)).not.toThrow();
  });

  test('updateAIProgress updates depth/nodes/bestMove and draws engine arrow', () => {
    controller.updateAIProgress({
      depth: 7,
      maxDepth: 10,
      nodes: 12345,
      bestMove: { from: { r: 8, c: 0 }, to: { r: 6, c: 4 } },
    });
    expect(document.getElementById('ai-depth')!.textContent).toBe('Tiefe 7/10');
    expect(document.getElementById('ai-nodes')!.textContent).toBe('12.345 Positionen');
    expect(document.getElementById('ai-best-move')!.textContent).toContain('a1-e3');
    expect((UI as any).drawEngineArrow).toHaveBeenCalled();
  });

  test('updateAIProgress skips elements that are missing', () => {
    document.body.innerHTML = '';
    expect(() =>
      controller.updateAIProgress({
        depth: 1,
        nodes: 5,
        bestMove: { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } },
      })
    ).not.toThrow();
  });

  test('updateAIProgress progress bar scales with depth/maxDepth', () => {
    controller.updateAIProgress({ depth: 5, maxDepth: 10 });
    expect(document.getElementById('progress-fill')!.style.width).toBe('50%');
  });

  test('updateAIProgress progress bar guarded when maxDepth is 0 (no NaN)', () => {
    const fill = document.getElementById('progress-fill')!;
    fill.style.width = 'initial';
    controller.updateAIProgress({ depth: 0, maxDepth: 0 });
    // Block is skipped when maxDepth <= 0, so width is left untouched (no 'NaN%')
    expect(fill.style.width).not.toBe('NaN%');
  });

  // --- toggleAnalysisMode ---
  test('toggleAnalysisMode flips flag and calls analyzePosition when activated', () => {
    const analyzeSpy = vi.spyOn(controller, 'analyzePosition');
    const result = controller.toggleAnalysisMode();
    expect(result).toBe(true);
    expect(controller.analysisActive).toBe(true);
    expect(analyzeSpy).toHaveBeenCalled();
  });

  test('toggleAnalysisMode deactivates without analyzePosition', () => {
    controller.analysisActive = true;
    const analyzeSpy = vi.spyOn(controller, 'analyzePosition');
    const result = controller.toggleAnalysisMode();
    expect(result).toBe(false);
    expect(analyzeSpy).not.toHaveBeenCalled();
  });

  test('toggleAnalysisMode updates evaluationBar + analysisManager when present', () => {
    const show = vi.fn();
    game.evaluationBar = { show };
    game.analysisManager = { showBestMove: false, updateArrows: vi.fn() };
    controller.toggleAnalysisMode();
    expect(show).toHaveBeenCalledWith(true);
    expect(game.analysisManager.showBestMove).toBe(true);
  });
});
