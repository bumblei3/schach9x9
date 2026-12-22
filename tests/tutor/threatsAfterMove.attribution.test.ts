// @vitest-environment node
/**
 * Regression: `detectThreatsAfterMove` reported every threat at the square the
 * analysed move started from and counted defenders of *that* square instead of
 * the threatened piece's own square.
 *
 * Two visible consequences in the tutor dialog:
 *  - the reported position pointed at the wrong piece;
 *  - defenders of the moved-from square were used for every other piece, so a
 *    defended piece was announced as "hanging" (and an undefended one could be
 *    missed whenever the from-square happened to be defended).
 */

import { describe, test, expect, beforeEach, vi } from 'vitest';
import * as TacticsDetector from '../../js/tutor/TacticsDetector.js';
import * as aiEngine from '../../js/aiEngine.js';
import { de } from '../../js/i18n.js';

// BOARD_SIZE / getCurrentBoardSize live in config.ts and are re-exported by the
// AI board helpers — the factory must provide them or square maths yields NaN.
vi.mock('../../js/config.js', () => ({
  isBlockedCell: vi.fn(),
  getCurrentBoardShape: vi.fn(() => 'standard'),
  BOARD_SIZE: 9,
  getCurrentBoardSize: () => 9,
}));

const BOARD = 9;

const MOVER = { type: 'r', color: 'white', hasMoved: true };
const THREATENED_PAWN = { type: 'p', color: 'white', hasMoved: false };

/** UI-board stub for the detector; defenders are real pieces on the board. */
function makeGame(getValidMoves: (r: number, c: number, piece: unknown) => unknown[]) {
  return {
    board: Array(BOARD)
      .fill(null)
      .map(() => Array(BOARD).fill(null)),
    getValidMoves: vi.fn(getValidMoves),
    isSquareUnderAttack: vi.fn(),
    isInCheck: vi.fn(),
    boardShape: 'standard',
  };
}

const analyzer = {
  getPieceName: (t: string) => ({ p: 'Bauer', n: 'Springer', r: 'Turm' })[t] || t,
};

const MOVE = { from: { r: 4, c: 4 }, to: { r: 4, c: 6 } };
const THREATENED_SQUARE = 2 * BOARD + 3; // 21 -> (2,3)

describe('detectThreatsAfterMove — square attribution', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test('reports the threatened piece square, not the square the move came from', () => {
    const game = makeGame(() => []);
    game.board[4][4] = MOVER;
    game.board[2][3] = THREATENED_PAWN;

    vi.spyOn(aiEngine, 'getAllThreats').mockReturnValue([
      { isDirect: true, targetSquare: THREATENED_SQUARE, type: 'p' },
    ] as never);

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    expect(threats).toHaveLength(1);
    expect(threats[0].pos).toEqual({ r: 2, c: 3 });
  });

  test('does not report a piece as hanging when it is defended on its own square', () => {
    // A white rook on the same rank genuinely covers the pawn's square.
    const game = makeGame(() => []);
    game.board[4][4] = MOVER;
    game.board[2][0] = { type: 'r', color: 'white', hasMoved: false };
    game.board[2][3] = THREATENED_PAWN;

    vi.spyOn(aiEngine, 'getAllThreats').mockReturnValue([
      { isDirect: true, targetSquare: THREATENED_SQUARE, type: 'p' },
    ] as never);

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    expect(threats).toEqual([]);
  });

  function threatGame(threatsMock: unknown[]) {
    const game = makeGame(() => []);
    game.board[4][4] = MOVER;
    game.board[2][3] = THREATENED_PAWN;
    game.board[4][2] = { type: 'n', color: 'black', hasMoved: false };
    vi.spyOn(aiEngine, 'getAllThreats').mockReturnValue(threatsMock as never);
    return game;
  }

  test('SEE is evaluated against the actual attacker piece on the board', () => {
    const game = threatGame([
      { isDirect: true, targetSquare: THREATENED_SQUARE, attackerSquare: 38, type: 'n' },
    ]);

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    expect(threats).toHaveLength(1);
    expect(threats[0].pos).toEqual({ r: 2, c: 3 });
    expect(threats[0].warning).toContain('Bauer');
  });

  test('discovered warning uses the via-tactic text when a blocker is recorded', () => {
    const game = threatGame([
      {
        isDirect: false,
        targetSquare: THREATENED_SQUARE,
        attackerSquare: 38,
        blockerSquare: 30,
      },
    ]);

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    const expected = de['tactic.discoveredThreat']
      .replace('{piece}', 'Bauer')
      .replace('{via}', de['tactic.viaMove'] as string);
    expect(threats[0].warning).toBe(expected);
  });

  test('pinned warning names the king when the x-ray target is the king', () => {
    const game = threatGame([
      {
        isDirect: false,
        targetSquare: THREATENED_SQUARE,
        attackerSquare: 38,
        xrayTargetType: aiEngine.PIECE_KING,
      },
    ]);

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    const expected = de['tactic.pinnedTo']
      .replace('{piece}', 'Bauer')
      .replace('{target}', de['piece.k'] as string);
    expect(threats[0].warning).toBe(expected);
  });

  test('pinned-to-queen warning gains the direct suffix when also directly attacked', () => {
    const game = threatGame([
      {
        isDirect: false,
        targetSquare: THREATENED_SQUARE,
        attackerSquare: 38,
        xrayTargetType: aiEngine.PIECE_QUEEN,
      },
      { isDirect: true, targetSquare: THREATENED_SQUARE, attackerSquare: 38 },
    ]);

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    const expected =
      de['tactic.pinnedTo']
        .replace('{piece}', 'Bauer')
        .replace('{target}', de['piece.q'] as string) + de['tactic.directPinned'];
    expect(threats[0].warning).toBe(expected);
  });

  test('x-ray warning fires for a pure x-ray attack', () => {
    const game = threatGame([
      { isDirect: false, targetSquare: THREATENED_SQUARE, attackerSquare: 38 },
    ]);

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    expect(threats[0].warning).toBe(
      (de['tactic.xray'] as string).replace('{piece}', 'Bauer')
    );
  });

  test('king in check is reported from the direct king threats', () => {
    const game = threatGame([
      { isDirect: true, targetSquare: 76, attackerSquare: 38, type: 'n' },
    ]);
    game.board[8][4] = { type: 'k', color: 'white', hasMoved: false };

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    expect(threats.some(t => t.warning === de['tactic.kingInCheck'])).toBe(true);
  });

  test('discovered check is reported from the x-ray king target', () => {
    const game = threatGame([
      {
        isDirect: false,
        targetSquare: THREATENED_SQUARE,
        attackerSquare: 38,
        xrayTargetSquare: 76,
      },
    ]);
    game.board[8][4] = { type: 'k', color: 'white', hasMoved: false };

    const threats = TacticsDetector.detectThreatsAfterMove(game as never, analyzer, MOVE);

    expect(threats.some(t => t.warning === de['tactic.discoveredCheck'])).toBe(true);
  });
});
