/**
 * main.ts
 * Application entry point.
 */

import { registerServiceWorker } from './serviceWorkerRegistration.js';
import { initI18n } from './i18n.js';
import { applyPlayerProfile } from './playerProfile.js';
import { afterFirstPaint } from './utils/afterFirstPaint.js';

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
// tools/lighthouse-local.mjs). Seit 2026-12-10 erst nach dem ersten Paint
// (siehe startLazyChunks unten).

// Der Erfolge-Button soll schon im ersten Menü sein. Das Modul wird sonst
// erst in `App.init()` geladen (also beim ersten Partiestart) und der Button
// käme einem neuen Nutzer zu spät. Der Import ist idempotent
// (`addAchievementsButton` prüft die ID), der späte Aufruf in App.init bleibt
// als Absicherung.

// Alle nachgeladenen Chunks (views.css, AchievementUI, App + OverlayManager,
// zusammen ≈ 390 KiB) starten erst nach dem ersten Paint. Vorher teilten sie
// sich auf langsamen Verbindungen die Bandbreite mit CSS und Schrift, und die
// Lighthouse-Simulation der CI (12.x) rechnete sie in FCP/LCP ein (0,75, LCP
// 4,9 s). Das Menü ist statisches Markup und braucht sie für den ersten Paint
// nicht.
const startLazyChunks = afterFirstPaint();
void startLazyChunks.then(() => import('../css/views.css'));
void startLazyChunks.then(() =>
  import('./ui/AchievementUI').catch(e => console.error('[Main] AchievementUI failed:', e))
);

const init = async () => {
  try {
    await startLazyChunks;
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
