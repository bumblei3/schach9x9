/** Setzt einen Spielstand fort, der zu einem anderen Modus als dem laufenden gehört. */
import type { GameController } from './gameController.js';
import type { SavedGameState } from './storage.js';

const SETUP_MODES = new Set(['setup', 'cross', 'upgrade', 'upgrade8x8']);
/** Modi, deren Spielstand sich nach dem Neuladen fortsetzen lässt. */
const RESUMABLE_MODES = new Set(['classic', 'standard8x8', ...SETUP_MODES]);
const AUTOSAVE_KEY = 'schach9x9_save_autosave';

interface Startable {
  init(_points: number, _mode: string): Promise<void>;
  gameController: GameController | null;
}

/**
 * Startet den Modus des Spielstands und lädt ihn dort hinein. Liefert `null`, wenn der
 * Modus sich so nicht starten lässt.
 *
 * Der Start speichert seine Grundstellung automatisch. Der bisherige Stand kommt danach
 * zurück, sonst wäre die Partie verloren, wenn die Seite vor dem nächsten Zug zugeht.
 */
export function startSavedGame(app: Startable, saved: SavedGameState): Promise<void> | null {
  const level = saved.mode === 'campaign' ? saved.currentLevelId : null;
  if (!level && !RESUMABLE_MODES.has(saved.mode)) return null;
  const points = level ? 0 : (saved.initialPoints ?? (SETUP_MODES.has(saved.mode) ? 15 : 0));
  const autosave = localStorage.getItem(AUTOSAVE_KEY);
  return app.init(points, saved.mode).then(() => {
    if (level) app.gameController?.startCampaignLevel(level);
    if (autosave !== null) localStorage.setItem(AUTOSAVE_KEY, autosave);
    app.gameController?.restoreSave(saved);
  });
}
