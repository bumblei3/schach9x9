/**
 * Lädt die Seite neu, wenn ein Tab noch auf einem alten Build läuft.
 *
 * Jeder Deploy ersetzt `assets/*` komplett. Ein vorher geöffneter Tab fragt beim
 * Partiestart nach Chunks, die es nicht mehr gibt (404), und der Klick bleibt
 * ohne Wirkung. Vite meldet das als `vite:preloadError`.
 */

const RELOAD_KEY = 'schach9x9_stale_reload_at';
/** Schlägt es so kurz nach dem Neuladen wieder fehl, hilft Neuladen nicht. */
const RELOAD_COOLDOWN_MS = 60_000;

export interface StaleBuildEnvironment {
  /** Läuft schon eine Partie? Dann würde Neuladen sie unterbrechen. */
  gameRunning: () => boolean;
  online: () => boolean;
  now: () => number;
  reload: () => void;
}

const browserEnvironment: StaleBuildEnvironment = {
  gameRunning: () => Boolean(window.game),
  online: () => navigator.onLine !== false,
  now: () => Date.now(),
  reload: () => window.location.reload(),
};

export function installStaleBuildReload(env: StaleBuildEnvironment = browserEnvironment): void {
  window.addEventListener('vite:preloadError', () => {
    if (env.gameRunning() || !env.online()) return;
    try {
      const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
      if (env.now() - last < RELOAD_COOLDOWN_MS) return;
      sessionStorage.setItem(RELOAD_KEY, String(env.now()));
    } catch {
      return; // Ohne Merker keine Sicherung gegen eine Neulade-Schleife.
    }
    console.warn('[Main] Alter Build im Tab, Seite wird neu geladen');
    env.reload();
  });
}
