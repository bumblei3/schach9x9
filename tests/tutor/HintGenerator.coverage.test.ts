import { describe, test, expect, beforeEach, vi, afterEach } from 'vitest';

// Mocks must be hoisted above imports. HintGenerator pulls in ui + aiEngine +
// MoveAnalyzer, so we stub ui/aiEngine and spread the real MoveAnalyzer,
// overriding only the two functions HintGenerator consumes (their own
// behaviour is covered by the MoveAnalyzer suites).
vi.mock('../../js/ui.js', () => ({
  showTutorSuggestions: vi.fn(),
  renderBoard: vi.fn(),
  updateShopUI: vi.fn(),
  getPieceText: vi.fn((p: any) => (p ? p.type : '')),
}));

vi.mock('../../js/aiEngine.js', () => ({
  getBestMoveDetailed: vi.fn(),
  getTopMoves: vi.fn(() => []),
  extractPV: vi.fn(() => []),
  evaluatePosition: vi.fn(() => 0),
  isSquareAttacked: vi.fn(() => false),
  see: vi.fn(() => 0),
  getAllThreats: vi.fn(() => []),
  getKingThreats: vi.fn(() => []),
  getXRayThreats: vi.fn(() => []),
  getDiscoveredAttackPotential: vi.fn(() => []),
  PIECE_PAWN: 1,
  PIECE_KNIGHT: 2,
  PIECE_BISHOP: 3,
  PIECE_ROOK: 4,
  PIECE_QUEEN: 5,
  PIECE_KING: 6,
  PIECE_ARCHBISHOP: 7,
  PIECE_CHANCELLOR: 8,
  PIECE_ANGEL: 9,
  PIECE_NIGHTRIDER: 10,
  PIECE_NONE: 0,
  COLOR_WHITE: 16,
  COLOR_BLACK: 32,
}));

vi.mock('../../js/tutor/MoveAnalyzer.js', async importOriginal => {
  const orig = await importOriginal<any>();
  return {
    ...orig,
    analyzeMoveWithExplanation: vi.fn(() => ({ tacticalPatterns: [] })),
    getMoveNotation: vi.fn(() => 'e2e4'),
  };
});

const aiEngine = await import('../../js/aiEngine.js');
const MoveAnalyzer = await import('../../js/tutor/MoveAnalyzer.js');
const { getTutorHints, getSetupTemplates, getOptimalSquare, applySetupTemplate } =
  await import('../../js/tutor/HintGenerator.js');

// Minimal Game stub covering only what HintGenerator touches (same shape as
// HintGenerator.pure.test.ts, extended with the fields getTutorHints reads).
function makeGame(overrides: any = {}): any {
  const g: any = {
    board: Array(9)
      .fill(null)
      .map(() => Array(9).fill(null)),
    rulesEngine: { findKing: vi.fn(() => ({ r: 8, c: 4 })) },
    whiteCorridor: 3,
    blackCorridor: 3,
    initialPoints: 15,
    points: 15,
    phase: 'PLAY',
    turn: 'white',
    isAI: false,
    difficulty: 'medium',
    moveHistory: [],
    lastMove: null,
    log: vi.fn(),
    getAllLegalMoves: vi.fn(() => []),
    ...overrides,
  };
  return g;
}

const VALID_MOVE = { from: { r: 7, c: 4 }, to: { r: 5, c: 4 } };

beforeEach(() => {
  vi.clearAllMocks();
  // Re-arm the consumed-function doubles explicitly: clearAllMocks keeps
  // implementations from earlier tests in the same file.
  (MoveAnalyzer.analyzeMoveWithExplanation as any).mockImplementation(() => ({
    tacticalPatterns: [],
  }));
  (MoveAnalyzer.getMoveNotation as any).mockImplementation(() => 'e2e4');
  (aiEngine.getTopMoves as any).mockImplementation(() => []);
});

afterEach(() => {
  delete (window as any).__PLAYWRIGHT__;
  vi.restoreAllMocks();
});

describe('HintGenerator.getTutorHints — engine dispatch', () => {
  test('uses aiController.requestTopMoves when the game provides one', async () => {
    const requestTopMoves = vi
      .fn()
      .mockResolvedValue([{ move: VALID_MOVE, score: 42, pv: ['e2e4'] }]);
    const game = makeGame({ aiController: { requestTopMoves } });
    game.board[7][4] = { type: 'p', color: 'white', hasMoved: true };

    const hints = await getTutorHints(game, null);

    expect(requestTopMoves).toHaveBeenCalledTimes(1);
    expect(requestTopMoves.mock.calls[0][0]).toBe(3);
    expect(requestTopMoves.mock.calls[0][3]).toBe(0); // moveNumber from empty history
    expect(aiEngine.getTopMoves).not.toHaveBeenCalled();
    expect(hints).toHaveLength(1);
    expect(hints[0].score).toBe(42);
  });

  test('warns and returns [] when the engine returns no moves outside test env', async () => {
    (aiEngine.getTopMoves as any).mockResolvedValue([]);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const game = makeGame();

    const hints = await getTutorHints(game, null);

    expect(hints).toEqual([]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('getTopMoves returned empty array'),
      expect.anything()
    );
  });

  test('skips null and move-less candidates, keeps the valid one', async () => {
    (aiEngine.getTopMoves as any).mockResolvedValue([
      null,
      { score: 5 },
      { move: VALID_MOVE, score: 77 },
    ]);
    const game = makeGame();
    game.board[7][4] = { type: 'p', color: 'white', hasMoved: true };

    const hints = await getTutorHints(game, null);

    expect(hints).toHaveLength(1);
    expect(hints[0].score).toBe(77);
  });

  test('surfaces up to two high-severity tactical patterns as highlights', async () => {
    (MoveAnalyzer.analyzeMoveWithExplanation as any).mockImplementation(() => ({
      tacticalPatterns: [
        { severity: 'high', explanation: 'HIGH1' },
        { severity: 'low', explanation: 'LOW' },
        { severity: 'high', explanation: 'HIGH2' },
        { severity: 'high', explanation: 'HIGH3' },
      ],
    }));
    (aiEngine.getTopMoves as any).mockResolvedValue([{ move: VALID_MOVE, score: 10 }]);
    const game = makeGame();
    game.board[7][4] = { type: 'p', color: 'white', hasMoved: true };

    const hints = await getTutorHints(game, null);

    expect(hints[0].tacticsHighlight).toEqual(['HIGH1', 'HIGH2']);
  });
});

describe('HintGenerator.getTutorHints — test-env mock hints', () => {
  test('falls back to mock hints from legal moves when __PLAYWRIGHT__ is set', async () => {
    (window as any).__PLAYWRIGHT__ = true;
    (aiEngine.getTopMoves as any).mockResolvedValue([]);
    const legal = [0, 1, 2, 3].map(i => ({
      from: { r: 6, c: i },
      to: { r: 5, c: i },
      promotion: undefined,
    }));
    const game = makeGame({ getAllLegalMoves: vi.fn(() => legal) });

    const hints = await getTutorHints(game, null);

    expect(hints).toHaveLength(3); // slice(0, 3)
    expect(hints[0].score).toBe(100);
    expect(hints[0].analysis.category).toBe('best');
    expect(hints[0].pv).toEqual([]);
    expect(hints[1].pv).toBeNull();
    expect(hints[0].notation).toContain('→');
  });

  test('returns [] from the mock-hint fallback when no legal moves exist', async () => {
    (window as any).__PLAYWRIGHT__ = true;
    (aiEngine.getTopMoves as any).mockResolvedValue([]);
    const game = makeGame({ getAllLegalMoves: vi.fn(() => []) });

    expect(await getTutorHints(game, null)).toEqual([]);
  });
});

describe('HintGenerator.getSetupTemplates — dynamic chancellor bucket', () => {
  test('8 points buys exactly one chancellor (queen branch skipped)', () => {
    const templates = getSetupTemplates(makeGame({ initialPoints: 8 }));
    expect(templates[0].pieces).toEqual(['c']);
    expect(templates[0].cost).toBe(8);
  });
});

describe('HintGenerator.getOptimalSquare — search guards', () => {
  test('skips squares outside an 8x8 board at the corridor edge', () => {
    const game = makeGame({ whiteCorridor: 6, boardSize: 8 });
    const square = getOptimalSquare(game, 'n', true);
    expect(square).not.toBeNull();
    expect(square!.c).toBeLessThan(8);
    expect(square!.r).toBeLessThan(8);
  });

  test('skips blocked cross-shape cells and finds no square in a corner block', () => {
    const game = makeGame({ boardShape: 'cross', whiteCorridor: 0 });
    expect(getOptimalSquare(game, 'n', true)).toBeNull();
  });
});

describe('HintGenerator.applySetupTemplate — placement edges', () => {
  test('clearing loop skips out-of-board columns on an 8x8 board', () => {
    const game = makeGame({ phase: 'SETUP_WHITE_PIECES', whiteCorridor: 6, boardSize: 8 });
    const ctrl = {
      getSetupTemplates: () => [{ id: 'x', name: 'X', description: '', pieces: ['p'], cost: 1 }],
    };

    applySetupTemplate(game, ctrl, 'x');

    const placed = [5, 6, 7].some(r =>
      [6, 7].some(c => game.board[r][c] && game.board[r][c].type === 'p')
    );
    expect(placed).toBe(true);
    // Column 8 is outside the 8x8 board: never cleared, never written.
    expect(game.board[5][8]).toBeNull();
    expect(game.board[6][8]).toBeNull();
    expect(game.board[7][8]).toBeNull();
  });

  test('warns and skips pieces that no longer fit (template larger than corridor)', () => {
    const game = makeGame({ phase: 'SETUP_WHITE_PIECES' });
    const ctrl = {
      getSetupTemplates: () => [
        {
          id: 'over',
          name: 'Over',
          description: '',
          pieces: Array(10).fill('p'),
          cost: 10,
        },
      ],
    };
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    applySetupTemplate(game, ctrl, 'over');

    // 3x3 corridor holds 9 pawns; the 10th has no slot and is skipped.
    let placed = 0;
    for (let r = 6; r <= 8; r++) {
      for (let c = 3; c <= 5; c++) {
        if (game.board[r][c]?.type === 'p') placed++;
      }
    }
    expect(placed).toBe(9);
    expect(log).toHaveBeenCalled();
  });
});
