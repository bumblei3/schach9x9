/**
 * Erklärzeile für die 9×9-Figuren: Wer Erzbischof, Kanzler, Engel oder
 * Nachtreiter antippt (eigene oder gegnerische), liest über der Aktionsleiste,
 * wie die Figur zieht. Die sechs Schachfiguren bleiben ohne Text.
 */
import { PIECE_SVGS } from '../chess-pieces.js';
import { PHASES } from '../config.js';
import { t, type I18nKey } from '../i18n.js';
import type { GameLike } from '../types/core.js';

// Funktionen statt Schlüssel: t() braucht die Sprache zur Laufzeit, und
// tests/i18n.test.ts findet benutzte Schlüssel nur als t('…').
const MOVE_HINTS: Record<string, () => string> = {
  a: () => t('pieceHint.a'),
  c: () => t('pieceHint.c'),
  e: () => t('pieceHint.e'),
  j: () => t('pieceHint.j'),
};

/** Zugweise einer 9×9-Figur, leer bei den sechs Schachfiguren. */
export function moveHint(type: string | null | undefined): string {
  return (type && MOVE_HINTS[type]?.()) || '';
}

/** Text zur ausgewählten Figur, leer ohne Auswahl oder bei bekannten Figuren. */
export function getPieceHint(game: GameLike): string {
  if (game.phase !== PHASES.PLAY || !game.selectedSquare) return '';
  const { r, c } = game.selectedSquare;
  return moveHint(game.board?.[r]?.[c]?.type);
}

export function updatePieceHint(game: GameLike): void {
  const el = document.getElementById('piece-hint');
  if (!el) return;
  const text = getPieceHint(game);
  // Nur bei Änderung schreiben: role="status" liest jede Änderung vor, und
  // renderBoard läuft öfter, als sich die Auswahl ändert.
  if (el.textContent !== text) el.textContent = text;
}

/** Zeile im Shop zur gewählten Figur: Bild, Zugweise oder Name, Preis. */
export function shopSelectionHtml(type: string, cost: number): string {
  const svg = PIECE_SVGS?.white?.[type] ?? '';
  // Die 9×9-Figuren kennt kaum jemand: Zugweise statt nur Name.
  const label = moveHint(type) || `${t('shop.selected')} ${t(`piece.${type}` as I18nKey)}`;
  return `<span class="shop-status-icon">${svg}</span> ${label} (${cost})`;
}
