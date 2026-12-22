import { afterEach, describe, expect, test } from 'vitest';
import { CAMPAIGN_LEVELS, campaignLevelDescription } from '../../js/campaign/campaignData.js';
import { BoardFactory } from '../../js/campaign/BoardFactory.js';
import { getAllLegalMoves, isInCheck } from '../../js/aiEngine.js';
import { setLocale } from '../../js/i18n.js';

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
