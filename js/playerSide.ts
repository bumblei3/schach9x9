/** Wer in einer Partie gegen den Computer welche Farbe führt. Ohne Angabe hat der Spieler Weiß. */
import type { Player } from './types/core.js';

export type ColorChoice = Player | 'random';

const COLOR_KEY = 'chess_player_color';
/** In den Modi mit Einkauf kauft und zieht Weiß zuerst; dort bleibt der Spieler Weiß. */
const COLOR_MODES = ['classic', 'standard8x8'];

interface Sides {
  isAI?: boolean;
  turn?: string;
  playerColor?: string | null;
}

export function opponentOf(color: Player): Player {
  return color === 'white' ? 'black' : 'white';
}

export function playerColorOf(game: Sides): Player {
  return game.playerColor === 'black' ? 'black' : 'white';
}

export function aiColorOf(game: Sides): Player {
  return opponentOf(playerColorOf(game));
}

export function isAiTurn(game: Sides): boolean {
  return !!game.isAI && game.turn === aiColorOf(game);
}

/** Der eigene Aufbau steht unten: Mit Schwarz ist das Brett gedreht. */
export function isBoardFlipped(game: Sides): boolean {
  return playerColorOf(game) === 'black';
}

/** Der Eröffnungszug des Computers allein lässt sich nicht zurücknehmen, er käme sofort wieder. */
export function onlyAiHasMoved(
  game: Sides & { moveHistory: { piece?: { color?: string } | null }[] }
): boolean {
  const [first, second] = game.moveHistory;
  return !!game.isAI && !!first && !second && first.piece?.color === aiColorOf(game);
}

export function loadColorChoice(): ColorChoice {
  const saved = localStorage.getItem(COLOR_KEY);
  return saved === 'black' || saved === 'random' ? saved : 'white';
}

export function saveColorChoice(choice: string): void {
  localStorage.setItem(COLOR_KEY, choice);
}

/** Farbe des Spielers für eine neue Partie. */
export function colorForNewGame(mode: string, isAI: boolean): Player {
  if (!isAI || !COLOR_MODES.includes(mode)) return 'white';
  const choice = loadColorChoice();
  if (choice === 'random') return Math.random() < 0.5 ? 'white' : 'black';
  return choice;
}
