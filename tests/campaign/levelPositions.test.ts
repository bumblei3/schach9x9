import { afterEach, describe, expect, test } from 'vitest';
import { CAMPAIGN_LEVELS, campaignLevelDescription } from '../../js/campaign/campaignData.js';
import { BoardFactory } from '../../js/campaign/BoardFactory.js';
import { convertBoardToInt, getAllLegalMoves, isInCheck } from '../../js/aiEngine.js';
import {
  getAllLegalMoves as getAllLegalMovesInt,
  isInCheck as isInCheckInt,
  makeMove,
  resetRules,
  undoMove,
} from '../../js/ai/MoveGenerator.js';
import {
  COLOR_BLACK,
  COLOR_WHITE,
  PIECE_ANGEL,
  PIECE_ARCHBISHOP,
  PIECE_BISHOP,
  PIECE_CHANCELLOR,
  PIECE_KING,
  PIECE_KNIGHT,
  PIECE_NIGHTRIDER,
  PIECE_QUEEN,
  PIECE_ROOK,
} from '../../js/ai/BoardDefinitions.js';
import { BOARD_VARIANTS, setBoardVariant } from '../../js/config.js';
import { setLocale } from '../../js/i18n.js';

/** Weißer König in der Mitte seines Korridors. */
const KING = 7 * 9 + 4;
const BOUGHT = [
  PIECE_KNIGHT,
  PIECE_BISHOP,
  PIECE_NIGHTRIDER,
  PIECE_ROOK,
  PIECE_ARCHBISHOP,
  PIECE_CHANCELLOR,
  PIECE_QUEEN,
  PIECE_ANGEL,
];

const width = (row: string) =>
  [...row].reduce((sum, ch) => sum + (/\d/.test(ch) ? Number(ch) : 1), 0);

describe('Kampagnen-Stellungen', () => {
  afterEach(() => setLocale('de'));

  test.each(CAMPAIGN_LEVELS.map(l => [l.id, l] as const))('%s', (_id, level) => {
    const rows = level.fen!.split(' ')[0].split('/');
    expect(rows.map(width)).toEqual(Array(9).fill(9));

    const board = BoardFactory.fromFEN(level.fen!);
    // Weiß beginnt, also darf Schwarz nicht schon im Schach stehen.
    expect(isInCheck(board, 'black')).toBe(false);
    if (level.setupType === 'fixed') {
      const kings = board.flat().filter(p => p?.type === 'k');
      expect(kings.map(k => k!.color).sort()).toEqual(['black', 'white']);
      expect(getAllLegalMoves(board, 'white').length).toBeGreaterThan(0);
    }
  });

  test('keine Stellung kommt doppelt vor', () => {
    const fens = CAMPAIGN_LEVELS.map(l => l.fen!.split(' ')[0]);
    expect(new Set(fens).size).toBe(fens.length);
  });

  // Der erste Boss war von eigenen Bauern eingemauert, ein Nachtreiter für 4 Punkte genügte.
  test.each(CAMPAIGN_LEVELS.filter(l => l.setupType === 'budget').map(l => [l.id, l.fen!]))(
    '%s: kein Matt im ersten Zug, egal was man kauft',
    (_id, fen) => {
      setBoardVariant(BOARD_VARIANTS.SCHACH9X9);
      resetRules();
      const start = convertBoardToInt(BoardFactory.fromFEN(fen));
      const cells = [6, 7, 8].flatMap(r => [3, 4, 5].map(c => r * 9 + c)).filter(sq => sq !== KING);
      for (const piece of BOUGHT) {
        for (const first of cells) {
          for (const second of cells) {
            if (second < first) continue;
            const board = Int8Array.from(start);
            board[KING] = COLOR_WHITE | PIECE_KING;
            board[first] = board[second] = COLOR_WHITE | piece;
            for (const move of getAllLegalMovesInt(board, 'white')) {
              const undo = makeMove(board, move);
              const mate =
                isInCheckInt(board, COLOR_BLACK) &&
                getAllLegalMovesInt(board, 'black').length === 0;
              undoMove(board, undo);
              expect(mate, `Figur ${piece} auf ${first} und ${second}`).toBe(false);
            }
          }
        }
      }
    }
  );

  test('in den Endspielen zählt nur das Matt', () => {
    const endgames = CAMPAIGN_LEVELS.filter(l => /^endgame_/.test(l.id));
    expect(endgames).toHaveLength(5);
    for (const level of endgames) expect(level.winCondition.drawCountsAsWin, level.id).toBe(false);
  });

  // Züge bis zum Matt bei bester Verteidigung, mit einer Endspieltabelle berechnet.
  // Wer eine Stellung ändert, muss den Wert neu berechnen.
  test.each([
    ['endgame_rook', '9/9/9/9/4k4/9/9/R8/4K4', 16],
    ['endgame_queen', '9/9/9/4k4/9/9/9/1Q7/4K4', 10],
    ['endgame_pawn', '9/9/4k4/9/9/4K4/4P4/9/9', 20],
    ['endgame_bishops', '9/9/9/9/4k4/9/9/3BB4/4K4', 19],
    ['endgame_exchange', '9/9/9/4k4/9/4b4/9/4R4/4K4', 17],
  ])('%s lässt für die Sterne genug Züge', (id, fen, best) => {
    const level = CAMPAIGN_LEVELS.find(l => l.id === id)!;
    expect(level.fen!.split(' ')[0]).toBe(fen);
    for (const goal of Object.values(level.goals)) {
      if (goal.type === 'moves') expect(goal.value).toBeGreaterThanOrEqual(best * 1.3);
    }
  });

  test('die zwei Läufer stehen auf verschiedenen Farben, sonst gibt es kein Matt', () => {
    const board = BoardFactory.fromFEN(CAMPAIGN_LEVELS.find(l => l.id === 'endgame_bishops')!.fen!);
    const colors = board.flatMap((row, r) =>
      row.flatMap((p, c) => (p?.type === 'b' ? [(r + c) % 2] : []))
    );
    expect(colors.sort()).toEqual([0, 1]);
  });

  test.each(['de', 'en'] as const)('keine Beschreibung verrät Felder (%s)', locale => {
    setLocale(locale);
    for (const level of CAMPAIGN_LEVELS) {
      expect(campaignLevelDescription(level), level.id).not.toMatch(/\b[a-i][1-9]\b/);
    }
  });
});
