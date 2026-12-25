/**
 * playerProfile.test.ts — Spielername aus dem base3-Link (?spieler=…)
 *
 * Geprüft wird die reine Logik (Bereinigung, Parameter gewinnt gegen
 * Speicher, Speicherfehler sind kein Showstopper) plus die jsdom-
 * Verdrahtung: Anzeige in #player-name, URL wird bereinigt.
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';
import {
  PLAYER_NAME_STORAGE_KEY,
  applyPlayerProfile,
  playerNameFromSearch,
  resolvePlayerName,
  sanitizePlayerName,
} from '../js/playerProfile.js';

class FakeStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('sanitizePlayerName', () => {
  test('null/undefined/leer/nur Leerzeichen → null', () => {
    expect(sanitizePlayerName(null)).toBeNull();
    expect(sanitizePlayerName(undefined)).toBeNull();
    expect(sanitizePlayerName('')).toBeNull();
    expect(sanitizePlayerName('   ')).toBeNull();
  });

  test('trimmt und fasst Leerzeichen-Läufe zusammen', () => {
    expect(sanitizePlayerName('  Ada   Lovelace ')).toBe('Ada Lovelace');
  });

  test('entfernt Steuerzeichen', () => {
    expect(sanitizePlayerName('Ad\u0007a')).toBe('Ada');
  });

  test('kappt auf 40 Zeichen', () => {
    const long = 'A'.repeat(45);
    expect(sanitizePlayerName(long)).toHaveLength(40);
  });
});

describe('playerNameFromSearch', () => {
  test('liest und dekodiert den spieler-Parameter', () => {
    expect(playerNameFromSearch('?spieler=Ada%20Lovelace')).toBe('Ada Lovelace');
    expect(playerNameFromSearch('?spieler=Gr%C3%A4tchen')).toBe('Grätchen');
  });

  test('fehlend/leer → null', () => {
    expect(playerNameFromSearch('')).toBeNull();
    expect(playerNameFromSearch('?other=1')).toBeNull();
    expect(playerNameFromSearch('?spieler=')).toBeNull();
    expect(playerNameFromSearch('?spieler=%20%20')).toBeNull();
  });

  test('werfender Search-String → null statt Crash', () => {
    const evil = {
      toString() {
        throw new Error('boom');
      },
    };
    expect(playerNameFromSearch(evil as unknown as string)).toBeNull();
  });
});

describe('resolvePlayerName', () => {
  test('Parameter gewinnt gegen Speicher und wird gespeichert', () => {
    const storage = new FakeStorage();
    storage.setItem(PLAYER_NAME_STORAGE_KEY, 'Alt');
    const res = resolvePlayerName('?spieler=Neu%20Name', storage);
    expect(res).toEqual({ name: 'Neu Name', fromUrl: true });
    expect(storage.getItem(PLAYER_NAME_STORAGE_KEY)).toBe('Neu Name');
  });

  test('ohne Parameter gilt der gespeicherte (bereinigte) Wert', () => {
    const storage = new FakeStorage();
    storage.setItem(PLAYER_NAME_STORAGE_KEY, '  Ada  ');
    expect(resolvePlayerName('', storage)).toEqual({ name: 'Ada', fromUrl: false });
  });

  test('kein Parameter, kein Speicher → null', () => {
    expect(resolvePlayerName('', new FakeStorage())).toEqual({
      name: null,
      fromUrl: false,
    });
  });

  test('Speicherfehler beim Schreiben ist kein Showstopper', () => {
    const throwing = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(resolvePlayerName('?spieler=Ada', throwing)).toEqual({
      name: 'Ada',
      fromUrl: true,
    });
  });

  test('Speicherfehler beim Lesen → null, kein Crash', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {},
    };
    expect(resolvePlayerName('', throwing as never)).toEqual({ name: null, fromUrl: false });
  });

  test('werfender localStorage-Zugriff im Default-Pfad → null', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });
    try {
      expect(resolvePlayerName('')).toEqual({ name: null, fromUrl: false });
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original);
    }
  });
});

describe('applyPlayerProfile (jsdom)', () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<div class="player-name" id="player-name" data-i18n="player.you">Du</div>';
    localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  test('übernimmt den Namen, zeigt ihn an und entfernt den Parameter', () => {
    window.history.replaceState(null, '', '/?spieler=Gr%C3%A4tchen');
    expect(applyPlayerProfile()).toBe('Grätchen');
    expect(document.getElementById('player-name')?.textContent).toBe('Grätchen');
    expect(localStorage.getItem(PLAYER_NAME_STORAGE_KEY)).toBe('Grätchen');
    expect(window.location.search).toBe('');
  });

  test('ohne Parameter bleibt der gespeicherte Name wirksam', () => {
    localStorage.setItem(PLAYER_NAME_STORAGE_KEY, 'Ada');
    expect(applyPlayerProfile()).toBe('Ada');
    expect(document.getElementById('player-name')?.textContent).toBe('Ada');
  });

  test('ohne Namen bleibt die Kopfzeile unverändert', () => {
    expect(applyPlayerProfile()).toBeNull();
    expect(document.getElementById('player-name')?.textContent).toBe('Du');
  });

  test('Name ohne Kopfzeilen-Element wird trotzdem zurückgegeben', () => {
    document.body.innerHTML = '<div>kein Platzhalter</div>';
    localStorage.setItem(PLAYER_NAME_STORAGE_KEY, 'Ada');
    expect(applyPlayerProfile()).toBe('Ada');
  });

  test('ohne window ist applyPlayerProfile ein No-op', () => {
    vi.stubGlobal('window', undefined);
    try {
      expect(applyPlayerProfile()).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
