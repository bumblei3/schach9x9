import type { Game } from '../gameEngine.js';

type Lockable = Pick<Game, 'activeMove' | 'moveHistory'>;

/**
 * Ein Zug läuft vom Klick bis zum Seitenwechsel: Animation, Bewertung, Tutor,
 * Umwandlungsdialog. So lange darf kein zweiter Zug beginnen.
 *
 * Die Sperre merkt sich die Zugliste, zu der sie gehört. Laden, Analyse und neue
 * Partien ersetzen die Liste, damit verfällt sie von selbst.
 */
export function isMoveRunning(game: Lockable): boolean {
  return !!game.activeMove && game.activeMove === game.moveHistory;
}

export function lockMove(game: Lockable): void {
  game.activeMove = game.moveHistory;
}

export function unlockMove(game: Lockable): void {
  game.activeMove = null;
}
