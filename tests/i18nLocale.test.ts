import { afterEach, describe, expect, it, vi } from 'vitest';
import { isLocale, LOCALE_STORAGE_KEY, readSavedLocale } from '../js/i18nLocale.js';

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

  it('liefert de, wenn nichts gespeichert ist', () => {
    expect(readSavedLocale()).toBe('de');
  });

  it('liefert die gespeicherte Sprache', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'en');
    expect(readSavedLocale()).toBe('en');
  });

  it('ignoriert einen ungültigen Wert', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'fr');
    expect(readSavedLocale()).toBe('de');
  });

  it('fällt auf de zurück, wenn der Speicher nicht lesbar ist', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(readSavedLocale()).toBe('de');
  });
});
