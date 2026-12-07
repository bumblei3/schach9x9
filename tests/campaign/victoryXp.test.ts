import { describe, test, expect } from 'vitest';
import { victoryUnitTypes, victoryXpLine, VICTORY_XP } from '../../js/campaign/victoryXp.js';
import { setLocale } from '../../js/i18n.js';

describe('victoryXpLine', () => {
  test('renders piece names from the central piece.* keys (de)', () => {
    expect(victoryXpLine(['k', 'p', 'a'])).toBe(
      `Mission erfüllt! +${VICTORY_XP} XP für König, Bauer, Erzbischof.`
    );
  });

  test('renders piece names from the central piece.* keys (en)', () => {
    try {
      setLocale('en');
      expect(victoryXpLine(['k', 'p', 'a'])).toBe(
        `Mission complete! +${VICTORY_XP} XP for King, Pawn, Archbishop.`
      );
    } finally {
      setLocale('de');
    }
  });
});

describe('victoryUnitTypes', () => {
  test('king first, then friendly moved types, deduplicated', () => {
    const moves = [
      { piece: { type: 'p', color: 'white' } },
      { piece: { type: 'p', color: 'white' } },
      { piece: { type: 'n', color: 'black' } },
      { piece: { type: 'q', color: 'white' } },
      { piece: 'p' },
      {},
    ];
    expect(victoryUnitTypes(moves, 'white')).toEqual(['k', 'p', 'q']);
  });

  test('no moves still yields the king', () => {
    expect(victoryUnitTypes(undefined, 'white')).toEqual(['k']);
    expect(victoryUnitTypes([], 'black')).toEqual(['k']);
  });
});
