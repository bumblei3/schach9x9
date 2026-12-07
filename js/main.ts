/**
 * main.ts
 * Application entry point.
 */

import { registerServiceWorker } from './serviceWorkerRegistration.js';
import { initI18n } from './i18n.js';
import { applyPlayerProfile } from './playerProfile.js';

// So früh wie möglich, damit die statische UI-Schale in der gespeicherten
// Sprache rendert. Module-Scripte sind deferred, das Markup ist also da.
initI18n();

// Spielername aus einem base3-Link (?spieler=…) übernehmen und in der
// Kopfzeile zeigen. Die statische Schale (#player-name) ist da.
applyPlayerProfile();

// Stylesheets für Ansichten, die auf der Startseite nicht vorkommen (Shop,
// Analyse, Promotion, Debug Console) liegen in css/views.css. Als eigener Chunk
// nachladen, statt sie in das render-blockierende Haupt-Stylesheet zu legen —
// das hat den ersten Paint um 0,26 s beschleunigt (Median aus 5 Läufen,
// tools/lighthouse-local.mjs). Module-Skripte sind deferred, also läuft das
// parallel zum ersten Paint und nicht danach.
void import('../css/views.css');

// Der Erfolge-Button soll schon im ersten Menü sein. Das Modul wird sonst
// erst in `App.init()` geladen (also beim ersten Partiestart) und der Button
// käme einem neuen Nutzer zu spät. Der Import ist idempotent
// (`addAchievementsButton` prüft die ID), der späte Aufruf in App.init bleibt
// als Absicherung.
import('./ui/AchievementUI').catch(e => console.error('[Main] AchievementUI failed:', e));

const init = async () => {
  try {
    const { App } = await import('./App.js');
    const app = new App();
    (window as unknown as Record<string, unknown>).app = app;
    app.initDOM();
  } catch (e) {
    console.error('[Main] Initialization failed:', e);
  }
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Register the Service Worker for PWA/offline support. Guarded internally:
// dev server, `?disable-sw`, and automation contexts (Playwright, Lighthouse)
// are all skipped, which is what the old commented-out block could not express.
registerServiceWorker();
