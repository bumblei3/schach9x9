// @vitest-environment node
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';

// ProceduralGenerator is replaced so the infinite-mode null path in
// loadPuzzle is deterministically reachable (real generation is a
// randomized search that may or may not give up).
const genMock = vi.hoisted(() => vi.fn(() => null));
vi.mock('../js/puzzle/ProceduralGenerator.js', () => ({
  ProceduralGenerator: { generatePuzzle: genMock },
}));

// jsdom-free localStorage stub (same pattern as puzzleManager.test.ts) so
// the solved-list state is fully controlled by these tests.
const store = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
  setItem: (k: string, v: string) => store.set(k, v),
  removeItem: (k: string) => store.delete(k),
} as unknown as Storage);

const { PuzzleManager } = await import('../js/puzzleManager.js');

function makeGame() {
  return {
    phase: 'MENU' as string,
    mode: '' as string,
    turn: 'white' as 'white' | 'black',
    points: 0,
    capturedPieces: { white: [], black: [] } as any,
    moveHistory: [] as any[],
    board: null as any,
    puzzleState: null as any,
    _forceFullRender: false,
  } as any;
}

describe('PuzzleManager — loadPuzzle failure paths', () => {
  let pm: any;
  let game: any;

  beforeEach(() => {
    store.clear();
    genMock.mockImplementation(() => null);
    pm = new PuzzleManager();
    game = makeGame();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('infinite mode returns false when the generator yields no puzzle', () => {
    const index = pm.puzzles.length;

    const result = pm.loadPuzzle(game, index);

    expect(genMock).toHaveBeenCalledTimes(1);
    expect(result).toBe(false);
    expect(game.puzzleState).toBeNull();
  });

  test('a missing slot inside the puzzle list returns false', () => {
    pm.puzzles[1] = undefined;

    expect(pm.loadPuzzle(game, 1)).toBe(false);
    expect(game.puzzleState).toBeNull();
  });
});

describe('PuzzleManager.randomPuzzle', () => {
  let pm: any;
  let game: any;

  beforeEach(() => {
    store.clear();
    genMock.mockImplementation(() => null);
    pm = new PuzzleManager();
    game = makeGame();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('returns false when there are no puzzles at all', () => {
    pm.puzzles = [];

    expect(pm.randomPuzzle(game)).toBe(false);
  });

  test('picks the first unsolved puzzle when random returns 0', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const firstUnsolved = pm.puzzles[1];
    pm.markSolved(pm.puzzles[0].id);

    const result = pm.randomPuzzle(game);

    expect(result).not.toBe(false);
    expect(result.id).toBe(firstUnsolved.id);
    expect(game.puzzleState.id).toBe(firstUnsolved.id);
    expect(game.puzzleState.active).toBe(true);
  });

  test('falls back to all puzzles when every puzzle is solved', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    for (const p of pm.puzzles) pm.markSolved(p.id);

    const result = pm.randomPuzzle(game);

    expect(result).not.toBe(false);
    expect(result.id).toBe(pm.puzzles[0].id);
    expect(game.puzzleState.id).toBe(pm.puzzles[0].id);
  });
});

describe('PuzzleManager.markSolved — storage failure tolerance', () => {
  test('a throwing localStorage.getItem is caught and warned about', () => {
    store.clear();
    const pm = new PuzzleManager();
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('storage denied');
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    try {
      expect(() => pm.markSolved('mate-in-1-001')).not.toThrow();
      expect(warn).toHaveBeenCalledWith('LocalStorage error:', expect.anything());
    } finally {
      vi.restoreAllMocks();
    }
  });
});
