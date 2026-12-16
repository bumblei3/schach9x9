/**
 * Sprachwahl ohne Wörterbücher.
 *
 * `main.ts` muss beim Start nur wissen, ob eine andere Sprache als Deutsch
 * gilt. Die Wörterbücher in `i18n.ts` (rund 120 KiB) gehören nicht
 * in den Einstiegs-Chunk: Das Markup ist deutsch, für `de` gibt es vor dem
 * ersten Paint nichts zu übersetzen.
 */

export type Locale = 'de' | 'en';

export const LOCALES: readonly Locale[] = ['de', 'en'];

export const LOCALE_STORAGE_KEY = 'chess_locale';

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/**
 * Sprache beim Start: die selbst gewählte, sonst die des Browsers. Deutsch für
 * deutschsprachige Browser, Englisch für alle anderen.
 */
export function readInitialLocale(): Locale {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    saved = null;
  }
  if (saved && isLocale(saved)) return saved;
  return /^de\b/i.test(navigator.language) ? 'de' : 'en';
}
