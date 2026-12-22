// Läuft als blockierendes Skript im <head>, also vor dem ersten Bild. js/main.ts ist
// ein Modul und käme dafür zu spät: Dann blitzt kurz die deutsche Schale auf.
// Dieselbe Regel wie readInitialLocale() in js/i18nLocale.ts (tests/langGuard.test.ts).
(function () {
  var saved = null;
  try {
    saved = localStorage.getItem('chess_locale');
  } catch {
    // Speicher gesperrt: Es zählt die Sprache des Browsers.
  }
  var german = saved === 'de' || (saved !== 'en' && /^de\b/i.test(navigator.language));
  if (!german) document.documentElement.classList.add('i18n-pending');
})();
