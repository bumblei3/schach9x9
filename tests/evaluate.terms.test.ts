// @vitest-environment node
import { describe, test, expect } from 'vitest';
import { evaluate } from '../js/evaluate.js';
import {
  WHITE_PAWN,
  WHITE_QUEEN,
  WHITE_KING,
  WHITE_NIGHTRIDER,
  BLACK_ROOK,
  BLACK_KING,
  COLOR_WHITE,
  COLOR_BLACK,
  PIECE_NONE,
} from '../js/ai/BoardDefinitions.js';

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
