import { describe, test, expect, vi } from 'vitest';
import { evaluate, preloadNnueWeights } from '../js/evaluate.js';
import {
  WHITE_PAWN,
  WHITE_ROOK,
  WHITE_QUEEN,
  WHITE_KING,
  WHITE_NIGHTRIDER,
  BLACK_ROOK,
  BLACK_KING,
  COLOR_WHITE,
  COLOR_BLACK,
  PIECE_NONE,
} from '../js/ai/BoardDefinitions.js';

// Only the weights loader is replaced (tiny all-zero network, shape-driven
// dims [1134,2,2,1]); encodeBoard/nnueEvalProb/probToCp stay real, so the
// blend path in evaluate() runs the genuine forward pass (prob 0.5 -> 0 cp).
vi.mock('../js/ai/nnue.js', async importOriginal => {
  const orig = await importOriginal<any>();
  return {
    ...orig,
    loadNnueWeights: vi.fn(async () => ({
      w0: new Float32Array(1134 * 2),
      b0: new Float32Array(2),
      w1: new Float32Array(2 * 2),
      b1: new Float32Array(2),
      w2: new Float32Array(2),
      b2: new Float32Array(1),
      shape: [1134, 2, 2, 1],
    })),
  };
});

const idx = (r: number, c: number) => r * 9 + c;

function emptyBoard(): Int8Array {
  return new Int8Array(81).fill(PIECE_NONE);
}

function kingsOnly(): Int8Array {
  const b = emptyBoard();
  b[idx(8, 4)] = WHITE_KING;
  b[idx(0, 4)] = BLACK_KING;
  return b;
}

describe('evaluate — personality and nightrider table', () => {
  test('GENTLE personality weights evaluate a queen advantage positively', () => {
    const b = kingsOnly();
    b[idx(2, 2)] = WHITE_QUEEN;

    const score = evaluate(b, COLOR_WHITE, { personality: 'GENTLE' });

    expect(Number.isFinite(score)).toBe(true);
    expect(score).toBeGreaterThan(0);
  });

  test('a central nightrider scores above the bare-kings position', () => {
    const baseline = evaluate(kingsOnly(), COLOR_WHITE, { personality: 'NORMAL' });
    const b = kingsOnly();
    b[idx(4, 4)] = WHITE_NIGHTRIDER;

    const score = evaluate(b, COLOR_WHITE, { personality: 'NORMAL' });

    expect(score).toBeGreaterThan(baseline);
  });
});

describe('evaluate — rook on the 7th with a pawn blocking the file', () => {
  function rookBlockedBoard(withPawn: boolean): Int8Array {
    const b = emptyBoard();
    b[idx(8, 0)] = WHITE_KING;
    b[idx(0, 8)] = BLACK_KING;
    b[idx(7, 4)] = BLACK_ROOK;
    if (withPawn) b[idx(5, 4)] = WHITE_PAWN;
    return b;
  }

  test('white perspective: blocked file gives white the higher score', () => {
    const blocked = evaluate(rookBlockedBoard(true), COLOR_WHITE);
    const open = evaluate(rookBlockedBoard(false), COLOR_WHITE);

    expect(blocked).toBeGreaterThan(open);
  });

  test('black perspective: blocked file gives black the lower score', () => {
    const blocked = evaluate(rookBlockedBoard(true), COLOR_BLACK);
    const open = evaluate(rookBlockedBoard(false), COLOR_BLACK);

    expect(blocked).toBeLessThan(open);
  });
});

// Order matters: nnueState.weights is module state — the throw case must run
// before the preload case below sets it.
describe('evaluate — NNUE blend gating', () => {
  test('nnueWeight > 0 without preloaded weights throws', () => {
    const b = kingsOnly();
    b[idx(4, 4)] = WHITE_ROOK;

    expect(() => evaluate(b, COLOR_WHITE, { personality: 'NORMAL', nnueWeight: 0.5 })).toThrow(
      /not loaded/
    );
  });

  test('after preload, zero weights blend to exactly half the PST score', async () => {
    await preloadNnueWeights('ignored-by-mock.json');
    const b = kingsOnly();
    b[idx(4, 4)] = WHITE_ROOK;
    b[idx(6, 4)] = WHITE_PAWN;

    const pst = evaluate(b, COLOR_WHITE, { personality: 'NORMAL' });
    const blended = evaluate(b, COLOR_WHITE, { personality: 'NORMAL', nnueWeight: 0.5 });

    expect(Number.isFinite(blended)).toBe(true);
    expect(blended).toBe(Math.round(0.5 * pst));
  });
});
