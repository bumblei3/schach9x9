/** Wer in einer Partie gegen den Computer welche Farbe führt. Ohne Angabe hat der Spieler Weiß. */
import type { Player } from './types/core.js';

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
