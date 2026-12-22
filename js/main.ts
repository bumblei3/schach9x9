/**
 * main.ts
 * Application entry point.
 */

import { installActionLog } from './utils/actionLog.js';
import { installConsoleLog } from './utils/consoleLog.js';
import { registerServiceWorker } from './serviceWorkerRegistration.js';
import { installStaleBuildReload } from './staleBuildReload.js';
import { readInitialLocale } from './i18nLocale.js';
import { applyPlayerProfile } from './playerProfile.js';
import { afterFirstPaint } from './utils/afterFirstPaint.js';

// Zuerst, damit „Fehler melden“ auch Meldungen vom Start enthält.
installConsoleLog();
installActionLog();

// Vor dem ersten nachgeladenen Chunk, damit auch dessen Fehlen auffällt.
installStaleBuildReload();

// Spielername aus einem base3-Link (?spieler=…) übernehmen und in der
// Kopfzeile zeigen. Die statische Schale (#player-name) ist da.
applyPlayerProfile();

// Stylesheets für Ansichten, die auf der Startseite nicht vorkommen (Shop,
// Analyse, Promotion) liegen in css/views.css. Als eigener Chunk
// nachladen, statt sie in das render-blockierende Haupt-Stylesheet zu legen —
// das hat den ersten Paint um 0,26 s beschleunigt (Median aus 5 Läufen,
// tools/lighthouse-local.mjs). Seit 2026-12-10 erst nach dem ersten Paint
// (siehe startLazyChunks unten).

// Alle nachgeladenen Chunks (views.css, AchievementUI, App + OverlayManager,
// zusammen ≈ 390 KiB) starten erst nach dem ersten Paint. Vorher teilten sie
// sich auf langsamen Verbindungen die Bandbreite mit CSS und Schrift, und die
// Lighthouse-Simulation der CI (12.x) rechnete sie in FCP/LCP ein (0,75, LCP
// 4,9 s). Das Menü ist statisches Markup und braucht sie für den ersten Paint
// nicht.
const startLazyChunks = afterFirstPaint();

// Die Wörterbücher (`i18n.ts`, rund 120 KiB) liegen nicht im Einstiegs-Chunk.
// Das Markup ist deutsch: Für `de` lädt das Modul erst nach dem ersten Paint,
// wie die übrigen Chunks. Gilt eine andere Sprache, lädt es sofort,
// und die Seite bleibt so lange unsichtbar (`html.i18n-pending`, base.css),
// damit niemand kurz die deutsche Schale sieht. Die App startet in beiden
// Fällen erst, wenn die Sprache gesetzt ist.
const initialLocale = readInitialLocale();
const root = document.documentElement;
// Meist schon gesetzt: public/lang-guard.js läuft vor dem ersten Bild.
if (initialLocale !== 'de') root.classList.add('i18n-pending');
const i18nReady = (initialLocale === 'de' ? startLazyChunks : Promise.resolve())
  .then(() => import('./i18n.js'))
  .then(({ initI18n }) => initI18n())
  .catch(e => console.error('[Main] i18n failed:', e))
  .finally(() => root.classList.remove('i18n-pending'));
// Der Erfolge-Button soll schon im ersten Menü sein. Das Modul wird sonst
// erst in `App.init()` geladen (also beim ersten Partiestart) und der Button
// käme einem neuen Nutzer zu spät. Der Import ist idempotent
// (`addAchievementsButton` prüft die ID), der späte Aufruf in App.init bleibt
// als Absicherung.
// Er trägt übersetzten Text, lädt also erst nach der Sprache.
void Promise.all([startLazyChunks, i18nReady]).then(() =>
  import('./ui/AchievementUI').catch(e => console.error('[Main] AchievementUI failed:', e))
);
void startLazyChunks.then(() => import('../css/views.css'));

const init = async () => {
  try {
    await startLazyChunks;
    await i18nReady;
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
