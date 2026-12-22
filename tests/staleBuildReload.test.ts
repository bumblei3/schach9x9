import { beforeEach, describe, expect, test, vi } from 'vitest';
import { installStaleBuildReload } from '../js/staleBuildReload.js';

describe('installStaleBuildReload', () => {
  const env = { running: false, online: true, now: 1_000_000, reload: vi.fn() };
  installStaleBuildReload({
    gameRunning: () => env.running,
    online: () => env.online,
    now: () => env.now,
    reload: () => env.reload(),
  });
  const fail = () => window.dispatchEvent(new Event('vite:preloadError'));

  beforeEach(() => {
    sessionStorage.clear();
    Object.assign(env, { running: false, online: true, now: 1_000_000, reload: vi.fn() });
  });

  test('lädt bei mehreren fehlenden Chunks genau einmal neu', () => {
    fail();
    fail();
    expect(env.reload).toHaveBeenCalledTimes(1);
  });

  test('lädt nach Ablauf der Sperre wieder neu', () => {
    fail();
    env.now += 60_000;
    fail();
    expect(env.reload).toHaveBeenCalledTimes(2);
  });

  test('unterbricht keine laufende Partie', () => {
    env.running = true;
    fail();
    expect(env.reload).not.toHaveBeenCalled();
  });

  test('lädt offline nicht neu', () => {
    env.online = false;
    fail();
    expect(env.reload).not.toHaveBeenCalled();
  });
});
