/**
 * Dynamische i18n — Game-over-Durchlauf.
 *
 * Die Schale (`data-i18n`) ist abgedeckt durch `tests/i18n.test.ts` und
 * `e2e/i18n.spec.ts`. Dieser Spec prüft den zweiten Schwung: Texte, die die
 * App zur Laufzeit per `t()` setzt (Statuspille, Sieger-Zeile, Modals).
 *
 * Relevant, weil `applyI18n` nur einmal beim Boot/`setLocale` läuft — ein
 * dynamisch gesetzter Text bliebe sonst deutsch, egal welche Sprache gilt.
 */
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { setLocale, getLocale, initI18n, t, de, en } from '../js/i18n.js';

const { updateStatus } = await import('../js/ui/GameStatusUI.js');

function gameWith(phase: string, turn: 'white' | 'black', winner?: 'white' | 'black' | 'draw') {
  return {
    phase,
    turn,
    winner: winner ?? null,
    moveHistory: [],
    board: [],
    isInCheck: () => false,
  } as never;
}

describe('dynamische Texte (Game-over-Durchlauf)', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="status-display"></div>';
  });

  afterEach(() => {
    setLocale('de');
  });

  test('de ist der Quelltext', () => {
    setLocale('de');
    updateStatus(gameWith('GAME_OVER', 'black', 'white'));
    expect(document.getElementById('status-display')!.textContent).toBe(
      'Spiel vorbei! Weiß hat gewonnen!'
    );
  });

  test('en schaltet die Statuspille um', () => {
    setLocale('en');
    updateStatus(gameWith('GAME_OVER', 'black', 'white'));
    expect(document.getElementById('status-display')!.textContent).toBe(
      'Game over! White has won!'
    );
  });

  test('Unentschieden und Zuganzeige sind ebenfalls zweisprachig', () => {
    setLocale('en');
    updateStatus(gameWith('GAME_OVER', 'white', 'draw'));
    expect(document.getElementById('status-display')!.textContent).toBe('Game over! Draw.');

    updateStatus(gameWith('PLAY', 'black'));
    expect(document.getElementById('status-display')!.textContent).toBe(
      'Game in progress - Black to move'
    );

    setLocale('de');
    updateStatus(gameWith('PLAY', 'black'));
    expect(document.getElementById('status-display')!.textContent).toBe(
      'Spiel läuft - Schwarz am Zug'
    );
  });

  test('toast-Schlüssel sind tatsächlich übersetzt', () => {
    const toastKeys = Object.keys(de).filter(k => k.startsWith('toast.'));
    expect(toastKeys.length).toBeGreaterThan(20);
    // `undo`/`redo`/`titleInfo` sind in beiden Sprachen gleich (»Info« ist
    // das gleiche Wort), der Emergency-Text ist bewusst englisch — der Rest
    // muss sich unterscheiden, sonst hätte das Kopieren des Deutschen nach
    // Englisch kein Effekt.
    const identical = new Set([
      'toast.undo',
      'toast.redo',
      'toast.emergencyRecovery',
      'toast.titleInfo',
    ]);
    for (const k of toastKeys) {
      if (identical.has(k)) continue;
      expect(en[k as keyof typeof en], k).not.toBe(de[k as keyof typeof de]);
    }
  });

  test('Erfolgs-Schlüssel sind tatsächlich übersetzt', () => {
    const keys = Object.keys(de).filter(k => k.startsWith('achievement'));
    expect(keys.length).toBe(14); // 6 Erfolge × name/description + Titel + Zähler
    for (const k of keys) {
      expect(en[k as keyof typeof en], k).not.toBe(de[k as keyof typeof de]);
    }
  });

  test('die Wahl bleibt persistent und wird sofort angewendet', () => {
    setLocale('en');
    expect(getLocale()).toBe('en');
    updateStatus(gameWith('GAME_OVER', 'white', 'black'));
    expect(document.getElementById('status-display')!.textContent).toBe(
      'Game over! Black has won!'
    );
    // Der Sprachschalter rendert die Statuspille sofort neu (DOMHandler).
    setLocale('de');
    updateStatus(gameWith('GAME_OVER', 'white', 'black'));
    expect(document.getElementById('status-display')!.textContent).toBe(
      'Spiel vorbei! Schwarz hat gewonnen!'
    );
  });
});

describe('i18n: Boot- und Fallback-Pfade', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setLocale('de');
  });

  test('initI18n übernimmt die gespeicherte Sprache', () => {
    document.body.innerHTML = '<span data-i18n="game.aiThinking">KI rechnet…</span>';
    vi.spyOn(localStorage, 'getItem').mockReturnValue('en');
    initI18n();
    expect(getLocale()).toBe('en');
    expect(document.documentElement.lang).toBe('en');
    expect(document.querySelector('span')?.textContent).toBe('AI is thinking…');
  });

  test('initI18n ignoriert einen ungültigen Speicherwert', () => {
    vi.spyOn(localStorage, 'getItem').mockReturnValue('xx');
    initI18n();
    expect(getLocale()).toBe('de');
    expect(document.documentElement.lang).toBe('de');
  });

  test('initI18n überlebt einen werfenden Speicher', () => {
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => initI18n()).not.toThrow();
    expect(getLocale()).toBe('de');
  });

  test('initI18n ohne Speicherwert bleibt deutsch', () => {
    vi.spyOn(localStorage, 'getItem').mockReturnValue(null);
    initI18n();
    expect(getLocale()).toBe('de');
  });

  test('mehrere Textknoten: erster wird ersetzt, weitere geleert, Kind bleibt', () => {
    document.body.innerHTML =
      '<div id="mix" data-i18n="game.aiThinking">Alt <span>Icon</span> zweiter Text</div>';
    setLocale('de');
    const el = document.getElementById('mix')!;
    const texts = Array.from(el.childNodes)
      .filter(n => n.nodeType === 3)
      .map(n => n.textContent);
    expect(texts[0]).toBe(de['game.aiThinking']);
    expect(texts[1]).toBe('');
    expect(el.querySelector('span')?.textContent).toBe('Icon');
  });

  test('Element ohne eigenen Text bleibt unverändert', () => {
    document.body.innerHTML =
      '<button id="icononly" data-i18n="action.help"> <svg viewBox="0 0 1 1"></svg> </button>';
    const before = document.getElementById('icononly')!.innerHTML;
    setLocale('de');
    expect(document.getElementById('icononly')!.innerHTML).toBe(before);
  });

  test('t() gibt unbekannte Schlüssel unverändert zurück', () => {
    expect(t('gibt.es.nicht' as Parameters<typeof t>[0])).toBe('gibt.es.nicht');
  });
});
