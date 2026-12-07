import { describe, test, expect } from 'vitest';
import { CAMPAIGN_LEVELS, campaignOpponentName } from '../../js/campaign/campaignData.js';
import { setLocale } from '../../js/i18n.js';

const withOpponent = CAMPAIGN_LEVELS.filter(l => l.opponentName);
// »Trainer« ist in beiden Sprachen gleich geschrieben.
const IDENTICAL_EN = new Set([
  'endgame_rook',
  'endgame_queen',
  'endgame_pawn',
  'endgame_bishops',
  'endgame_exchange',
]);

describe('campaign opponent names', () => {
  test('de: localized name equals the entry data for every level', () => {
    setLocale('de');
    expect(withOpponent.length).toBe(30);
    for (const level of withOpponent) {
      expect(campaignOpponentName(level), level.id).toBe(level.opponentName);
    }
  });

  test('en: every opponent name is translated (except the identical »Trainer«)', () => {
    try {
      setLocale('en');
      for (const level of withOpponent) {
        if (!IDENTICAL_EN.has(level.id)) {
          expect(campaignOpponentName(level), level.id).not.toBe(level.opponentName);
        }
      }
      const peasant = CAMPAIGN_LEVELS.find(l => l.id === 'peasant_revolt')!;
      expect(campaignOpponentName(peasant)).toBe('Peasant Leader Hans');
      const trainer = CAMPAIGN_LEVELS.find(l => l.id === 'endgame_rook')!;
      expect(campaignOpponentName(trainer)).toBe('Trainer');
    } finally {
      setLocale('de');
    }
  });

  test('fallback: unknown level id returns the data name, missing name returns empty', () => {
    setLocale('de');
    expect(campaignOpponentName({ id: 'unknown_level', opponentName: 'Test Gegner' } as any)).toBe(
      'Test Gegner'
    );
    expect(campaignOpponentName({ id: 'unknown_level' } as any)).toBe('');
  });
});
