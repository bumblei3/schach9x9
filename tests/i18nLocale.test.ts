// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isLocale, LOCALE_STORAGE_KEY, readInitialLocale } from '../js/i18nLocale.js';

describe('i18nLocale', () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('erkennt nur die unterstützten Sprachen', () => {
    expect(isLocale('de')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale('')).toBe(false);
  });

  it.each([
    ['de-DE', 'de'],
    ['de-AT', 'de'],
    ['de', 'de'],
    ['en-US', 'en'],
    ['fr-FR', 'en'],
    ['den', 'en'],
  ])('folgt ohne gespeicherte Wahl dem Browser: %s → %s', (language, expected) => {
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(language);
    expect(readInitialLocale()).toBe(expected);
  });

  it('die eigene Wahl geht vor', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'de');
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('en-US');
    expect(readInitialLocale()).toBe('de');
  });

  it('liefert die gespeicherte Sprache', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    expect(readInitialLocale()).toBe('en');
  });

  it('ignoriert einen ungültigen Wert', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'fr');
    expect(readInitialLocale()).toBe('de');
  });

  it('fällt auf de zurück, wenn der Speicher nicht lesbar ist', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readInitialLocale()).toBe('de');
  });
});
