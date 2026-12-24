// @vitest-environment node
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { see, getAllThreats } from '../../js/ai/MoveGenerator.js';
import {
  SQUARE_COUNT,
  PIECE_NONE,
  COLOR_WHITE,
  WHITE_PAWN,
  WHITE_KNIGHT,
  WHITE_ROOK,
  WHITE_QUEEN,
  WHITE_NIGHTRIDER,
  BLACK_PAWN,
  BLACK_BISHOP,
  BLACK_KING,
  BLACK_QUEEN,
  coordsToIndex,
} from '../../js/ai/BoardDefinitions.js';
import { setCurrentBoardShape, BOARD_SHAPES } from '../../js/config.js';

const rc = coordsToIndex;

describe('MoveGenerator SEE — LVA order and edge wraps', () => {
  let board: any;

  beforeEach(() => {
    board = new Int8Array(SQUARE_COUNT).fill(PIECE_NONE);
  });

  afterEach(() => {
    setCurrentBoardShape(BOARD_SHAPES.STANDARD);
  });

  test('pawn is chosen as least valuable attacker (NxP defended by pawn)', () => {
    board[rc(5, 2)] = WHITE_KNIGHT;
    board[rc(4, 4)] = BLACK_PAWN;
    board[rc(3, 3)] = BLACK_PAWN; // black pawn attacks (4,4) downward

    // +100 (pawn) then knight recapture trade: SEE minimax = -320 + 100.
    expect(see(board, { from: rc(5, 2), to: rc(4, 4) })).toBe(-220);
  });

  test('pawn-origin wrap on the edge file is skipped (target on col 8)', () => {
    board[rc(4, 0)] = WHITE_ROOK;
    board[rc(4, 8)] = BLACK_PAWN;

    // No black attacker exists; the wrap origin (row+1,col0 side) is skipped.
    expect(see(board, { from: rc(4, 0), to: rc(4, 8) })).toBe(100);
  });

  test('knight wrap checks skip wrapped origins (target on (1,8))', () => {
    board[rc(1, 0)] = WHITE_QUEEN;
    board[rc(1, 8)] = BLACK_PAWN;

    expect(see(board, { from: rc(1, 0), to: rc(1, 8) })).toBe(100);
  });

  test('bishop is chosen as LVA when no pawn/knight defends', () => {
    board[rc(4, 0)] = WHITE_QUEEN;
    board[rc(4, 4)] = BLACK_PAWN;
    board[rc(6, 6)] = BLACK_BISHOP;

    // QxP (+100), BxQ recapture: minimax = -900 + 100.
    expect(see(board, { from: rc(4, 0), to: rc(4, 4) })).toBe(-800);
  });

  test('king wrap offset is skipped, then king found as last attacker', () => {
    board[rc(0, 0)] = WHITE_ROOK;
    board[rc(4, 0)] = BLACK_PAWN;
    board[rc(5, 1)] = BLACK_KING;

    // RxP (+100), KxR: the white rook is already used, minimax = -500 + 100.
    expect(see(board, { from: rc(0, 0), to: rc(4, 0) })).toBe(-400);
  });

  test('bishop ray wrap breaks the diagonal LVA scan at the edge', () => {
    board[rc(2, 0)] = WHITE_ROOK;
    board[rc(2, 8)] = BLACK_PAWN;

    // No black bishop/queen on any diagonal; the +10 ray wraps rows and breaks.
    expect(see(board, { from: rc(2, 0), to: rc(2, 8) })).toBe(100);
  });
});

describe('MoveGenerator.getAllThreats — edge and cross-shape guards', () => {
  let board: any;

  beforeEach(() => {
    board = new Int8Array(SQUARE_COUNT).fill(PIECE_NONE);
    setCurrentBoardShape(BOARD_SHAPES.STANDARD);
  });

  afterEach(() => {
    setCurrentBoardShape(BOARD_SHAPES.STANDARD);
  });

  test('edge-file pawn: wrap capture offset is skipped, real capture recorded', () => {
    board[rc(4, 8)] = WHITE_PAWN;
    board[rc(3, 7)] = BLACK_PAWN;

    const threats = getAllThreats(board, COLOR_WHITE);

    expect(threats).toHaveLength(1);
    expect(threats[0].targetSquare).toBe(rc(3, 7));
    expect(threats[0].attackerSquare).toBe(rc(4, 8));
  });

  test('cross shape: knight stepping ignores blocked corner squares', () => {
    setCurrentBoardShape(BOARD_SHAPES.CROSS);
    board[rc(2, 2)] = WHITE_KNIGHT;
    board[rc(1, 0)] = BLACK_PAWN; // sits on a blocked cross square

    const threats = getAllThreats(board, COLOR_WHITE);

    expect(threats.some(t => t.targetSquare === rc(1, 0))).toBe(false);
    expect(threats).toHaveLength(0);
  });

  test('cross shape: rook rays break at blocked squares in both passes', () => {
    setCurrentBoardShape(BOARD_SHAPES.CROSS);
    board[rc(3, 0)] = WHITE_ROOK;
    board[rc(3, 5)] = BLACK_PAWN;

    const threats = getAllThreats(board, COLOR_WHITE);

    expect(threats.some(t => t.targetSquare === rc(3, 5) && t.isDirect)).toBe(true);
    expect(threats.some(t => t.targetSquare === rc(2, 0))).toBe(false);
  });

  test('own blocker plus enemy piece: nothing threatens the queen behind them', () => {
    board[rc(4, 0)] = WHITE_ROOK;
    board[rc(4, 2)] = WHITE_PAWN; // own blocker
    board[rc(4, 4)] = BLACK_PAWN; // enemy piece in between
    board[rc(4, 6)] = BLACK_QUEEN; // valuable piece behind it

    const threats = getAllThreats(board, COLOR_WHITE);

    expect(threats.some(t => t.blockerSquare === rc(4, 2) && t.xrayTargetSquare === rc(4, 4))).toBe(
      true
    );
    expect(threats.some(t => t.targetSquare === rc(4, 6))).toBe(false);
    // Der Bauer steht hinter der eigenen Figur, direkt angegriffen ist er nicht.
    expect(threats.filter(t => t.isDirect && t.attackerSquare === rc(4, 0))).toEqual([]);
  });

  test('pin scan: blocked beyond-square stops the scan (cross shape)', () => {
    setCurrentBoardShape(BOARD_SHAPES.CROSS);
    board[rc(6, 3)] = WHITE_ROOK;
    board[rc(6, 4)] = WHITE_PAWN; // own blocker
    board[rc(6, 5)] = BLACK_PAWN; // enemy piece; (6,6) beyond is a blocked corner square

    const threats = getAllThreats(board, COLOR_WHITE);

    expect(threats.some(t => t.blockerSquare === rc(6, 4) && t.xrayTargetSquare === rc(6, 5))).toBe(
      true
    );
    expect(threats.some(t => t.xrayTargetSquare === rc(6, 6))).toBe(false);
  });

  test('pin scan: nightrider beyond-scan breaks on the wrapped knight step', () => {
    board[rc(4, 4)] = WHITE_NIGHTRIDER;
    board[rc(5, 6)] = WHITE_PAWN; // own blocker on the +11 knight ray
    board[rc(6, 8)] = BLACK_PAWN; // enemy piece; next step wraps off the edge

    const threats = getAllThreats(board, COLOR_WHITE);

    expect(threats.some(t => t.blockerSquare === rc(5, 6) && t.xrayTargetSquare === rc(6, 8))).toBe(
      true
    );
  });
});
