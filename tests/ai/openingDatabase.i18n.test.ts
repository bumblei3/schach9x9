import { describe, test, expect } from 'vitest';
import {
  OPENING_DATABASE,
  getOpeningName,
  openingEntryDescription,
  openingEntryName,
  searchOpenings,
} from '../../js/ai/OpeningDatabase.js';
import { setLocale } from '../../js/i18n.js';

const entries = Object.values(OPENING_DATABASE);
// Names that are spelled the same in English — everything else must differ.
const IDENTICAL_NAME_EN = new Set([
  'Giuoco Piano',
  'Offensive Formation (9x9)',
  'Defensive Formation (9x9)',
]);

describe('opening localization', () => {
  test('de: localized name/description equal the entry data for every entry', () => {
    setLocale('de');
    expect(entries.length).toBe(31);
    for (const e of entries) {
      expect(openingEntryName(e), e.name).toBe(e.name);
      expect(openingEntryDescription(e), e.name).toBe(e.description);
    }
  });

  test('en: every entry is translated; search and getOpeningName follow the locale', () => {
    try {
      setLocale('en');
      for (const e of entries) {
        expect(openingEntryDescription(e), e.name).not.toBe(e.description);
        if (!IDENTICAL_NAME_EN.has(e.name)) {
          expect(openingEntryName(e), e.name).not.toBe(e.name);
        }
      }

      const french = entries.find(e => e.name === 'Französische Verteidigung')!;
      expect(openingEntryName(french)).toBe('French Defence');
      const hash = Object.keys(OPENING_DATABASE).find(
        k => OPENING_DATABASE[k].name === 'Französische Verteidigung'
      )!;
      expect(getOpeningName(hash)).toBe('French Defence');
      expect(searchOpenings('french').some(e => e.name === 'Französische Verteidigung')).toBe(true);
    } finally {
      setLocale('de');
    }
  });
});
