/**
 * Sprachwahl ohne Wörterbücher.
 *
 * `main.ts` muss beim Start nur wissen, ob eine andere Sprache als Deutsch
 * gespeichert ist. Die Wörterbücher in `i18n.ts` (rund 120 KiB) gehören nicht
 * in den Einstiegs-Chunk: Das Markup ist deutsch, für `de` gibt es vor dem
 * ersten Paint nichts zu übersetzen.
 */

export type Locale = 'de' | 'en';

export const LOCALES: readonly Locale[] = ['de', 'en'];

export const LOCALE_STORAGE_KEY = 'chess_locale';

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** Gespeicherte Sprache oder `de`, wenn keine (gültige) gespeichert ist. */
export function readSavedLocale(): Locale {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    saved = null;
  }
  return saved && isLocale(saved) ? saved : 'de';
}
