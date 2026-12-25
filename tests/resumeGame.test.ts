import { beforeEach, describe, expect, it, vi } from 'vitest';
import { startSavedGame } from '../js/resumeGame.js';
import type { SavedGameState } from '../js/storage.js';

const KEY = 'schach9x9_save_autosave';
const calls: string[] = [];
const app = {
  // Wie der echte Start: speichert die Grundstellung des neuen Modus.
  init: vi.fn(async (points: number, mode: string) => {
    calls.push(`init ${mode} ${points}`);
    localStorage.setItem(KEY, 'Grundstellung');
  }),
  gameController: {
    startCampaignLevel: (level: string) => calls.push(`level ${level}`),
    restoreSave: () => calls.push('restore'),
  },
};
const start = (saved: object) =>
  startSavedGame(app as unknown as Parameters<typeof startSavedGame>[0], saved as SavedGameState);

describe('startSavedGame', () => {
  beforeEach(() => {
    calls.length = 0;
    localStorage.clear();
  });

  it('behält den automatischen Stand, obwohl der Start seinen eigenen speichert', async () => {
    localStorage.setItem(KEY, 'meine Partie');
    await start({ mode: 'standard8x8' });
    expect(localStorage.getItem(KEY)).toBe('meine Partie');
    expect(calls).toEqual(['init standard8x8 0', 'restore']);
  });

  it('startet in der Kampagne erst das Level und lädt dann', async () => {
    await start({ mode: 'campaign', currentLevelId: 'boss_1' });
    expect(calls).toEqual(['init campaign 0', 'level boss_1', 'restore']);
  });

  it('nimmt beim Aufbau die gespeicherten Punkte, sonst 15', async () => {
    await start({ mode: 'cross', initialPoints: 20 });
    await start({ mode: 'setup' });
    expect(calls.filter(c => c.startsWith('init'))).toEqual(['init cross 20', 'init setup 15']);
  });

  it('startet nichts bei Modi ohne Fortsetzen', () => {
    expect(start({ mode: 'puzzle' })).toBeNull();
    expect(start({ mode: 'campaign' })).toBeNull();
    expect(calls).toEqual([]);
  });
});
