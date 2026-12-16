import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { getPieceHint, updatePieceHint } from '../../js/ui/PieceHint.js';
import { PHASES } from '../../js/config.js';
import { setLocale } from '../../js/i18n.js';
import type { GameLike } from '../../js/types/core.js';

function gameWith(type: string | null, color = 'white', phase: string = PHASES.PLAY): GameLike {
  const board = Array.from({ length: 9 }, () => Array(9).fill(null));
  if (type) board[4][4] = { type, color, hasMoved: false };
  return { board, phase, selectedSquare: { r: 4, c: 4 } } as unknown as GameLike;
}

describe('PieceHint', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="piece-hint" role="status"></div>';
    setLocale('de');
  });
  afterEach(() => setLocale('de'));

  test.each([
    ['a', 'Erzbischof', 'Läufer'],
    ['c', 'Kanzler', 'Turm'],
    ['e', 'Engel', 'Dame'],
    ['j', 'Nachtreiter', 'Springerzüge'],
  ])('%s nennt Name und Zugweise, für beide Farben', (type, name, move) => {
    for (const color of ['white', 'black']) {
      const hint = getPieceHint(gameWith(type, color));
      expect(hint).toContain(name);
      expect(hint).toContain(move);
    }
  });

  test.each(['p', 'n', 'b', 'r', 'q', 'k'])('%s bekommt keinen Text', type => {
    expect(getPieceHint(gameWith(type))).toBe('');
  });

  test('ohne Auswahl, auf leerem Feld und außerhalb der Partie leer', () => {
    expect(getPieceHint({ ...gameWith('a'), selectedSquare: null } as GameLike)).toBe('');
    expect(getPieceHint(gameWith(null))).toBe('');
    expect(getPieceHint(gameWith('a', 'white', PHASES.SETUP_WHITE_PIECES))).toBe('');
  });

  test('folgt der Sprache', () => {
    setLocale('en');
    expect(getPieceHint(gameWith('c'))).toContain('Chancellor');
  });

  test('updatePieceHint schreibt den Text und leert ihn nach dem Abwählen', () => {
    const el = document.getElementById('piece-hint')!;
    updatePieceHint(gameWith('a'));
    expect(el.textContent).toContain('Erzbischof');
    updatePieceHint({ ...gameWith('a'), selectedSquare: null } as GameLike);
    expect(el.textContent).toBe('');
  });

  test('ohne Element im DOM passiert nichts', () => {
    document.body.innerHTML = '';
    expect(() => updatePieceHint(gameWith('a'))).not.toThrow();
  });
});
