// @vitest-environment node
import { describe, it, expect } from 'vitest';
import * as BoardDefinitions from '../../js/ai/BoardDefinitions.js';

describe('BoardDefinitions Types and Helpers', () => {
  it('isWhite checks', () => {
    expect(BoardDefinitions.isWhite(BoardDefinitions.WHITE_PAWN)).toBe(true);
    expect(BoardDefinitions.isWhite(BoardDefinitions.BLACK_PAWN)).toBe(false);
  });

  it('coordinate conversions', () => {
    // 9x9 board
    expect(BoardDefinitions.indexToRow(0)).toBe(0);
    expect(BoardDefinitions.indexToRow(9)).toBe(1);
    expect(BoardDefinitions.indexToRow(80)).toBe(8);

    expect(BoardDefinitions.indexToCol(0)).toBe(0);
    expect(BoardDefinitions.indexToCol(10)).toBe(1); // 10 % 9 = 1

    expect(BoardDefinitions.coordsToIndex(2, 2)).toBe(20); // 2*9 + 2 = 20
  });
});
