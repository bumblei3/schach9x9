import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { SoundManager, soundManager } from '../js/sounds';

// Fake Web Audio context. `withPanner: false` mirrors browsers/embeddings
// without StereoPannerNode support: sounds.ts then falls back to connecting
// the gain directly to the destination (the else branches).
function makeFakeCtx(withPanner: boolean) {
  const oscillators: any[] = [];
  const gains: any[] = [];
  const filters: any[] = [];
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
  });
  const ctx: any = {
    currentTime: 0,
    destination: { name: 'destination' },
    createOscillator: () => {
      const osc: any = {
        type: 'sine',
        frequency: param(),
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
        disconnect: vi.fn(),
      };
      oscillators.push(osc);
      return osc;
    },
    createGain: () => {
      const gain: any = { gain: param(), connect: vi.fn() };
      gains.push(gain);
      return gain;
    },
    createBiquadFilter: () => {
      const filter: any = { type: 'lowpass', frequency: param(), connect: vi.fn() };
      filters.push(filter);
      return filter;
    },
  };
  if (withPanner) {
    ctx.createStereoPanner = () => ({ pan: { value: 0 }, connect: vi.fn() });
  }
  return { ctx, oscillators, gains, filters };
}

function managerWithCtx(ctx: any): SoundManager {
  const manager = new SoundManager();
  manager.enabled = true;
  manager.audioContext = ctx;
  return manager;
}

function gainConnectedToDestination(fake: ReturnType<typeof makeFakeCtx>): boolean {
  return fake.gains.some(g =>
    g.connect.mock.calls.some((call: any[]) => call[0] === fake.ctx.destination)
  );
}

beforeEach(() => {
  localStorage.removeItem('chess_skin');
  localStorage.removeItem('chess9x9-sound-settings');
  delete (window as any).AudioContext;
  delete (window as any).webkitAudioContext;
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as any).AudioContext;
  delete (window as any).webkitAudioContext;
  localStorage.removeItem('chess_skin');
  localStorage.removeItem('chess9x9-sound-settings');
});

describe('sounds — no-StereoPanner fallback (gain connects straight to destination)', () => {
  test('classic skin: move and capture fall back to direct destination connect', () => {
    const fake = makeFakeCtx(false);
    const manager = managerWithCtx(fake.ctx);

    manager.playMove(4, 4);
    manager.playCapture(4);

    expect(fake.oscillators.length).toBeGreaterThanOrEqual(2);
    expect(gainConnectedToDestination(fake)).toBe(true);
  });

  test('infernale skin: move and capture fall back to direct destination connect', () => {
    localStorage.setItem('chess_skin', 'infernale');
    const fake = makeFakeCtx(false);
    const manager = managerWithCtx(fake.ctx);

    manager.playMove(4, 4);
    manager.playCapture(4);

    expect(fake.oscillators.length).toBeGreaterThanOrEqual(3); // capture uses two oscillators
    expect(fake.filters.length).toBeGreaterThanOrEqual(1);
    expect(gainConnectedToDestination(fake)).toBe(true);
  });

  test('frost skin: move and capture fall back to direct destination connect', () => {
    localStorage.setItem('chess_skin', 'frost');
    const fake = makeFakeCtx(false);
    const manager = managerWithCtx(fake.ctx);

    manager.playMove(4, 4);
    manager.playCapture(4);

    expect(fake.oscillators.length).toBeGreaterThanOrEqual(5); // capture shatters into 4
    expect(gainConnectedToDestination(fake)).toBe(true);
  });

  test('neon skin: move and capture fall back to direct destination connect', () => {
    localStorage.setItem('chess_skin', 'neon');
    const fake = makeFakeCtx(false);
    const manager = managerWithCtx(fake.ctx);

    manager.playMove(4, 4);
    manager.playCapture(4);

    expect(fake.oscillators.length).toBeGreaterThanOrEqual(2);
    expect(gainConnectedToDestination(fake)).toBe(true);
  });
});

describe('sounds — missing or broken Web Audio', () => {
  test('init survives a throwing AudioContext constructor and stays silent', () => {
    (window as any).AudioContext = class {
      constructor() {
        throw new Error('audio unavailable');
      }
    };
    const manager = new SoundManager();

    expect(() => manager.init()).not.toThrow();
    expect(manager.audioContext).toBeNull();
    expect(() => manager.playMove(4, 4)).not.toThrow();
    expect(manager.audioContext).toBeNull();
  });

  test('every play* method returns silently when no AudioContext exists', () => {
    const manager = new SoundManager();
    expect(manager.enabled).toBe(true);

    expect(() => {
      manager.playMove(4, 4);
      manager.playCapture(4);
      manager.playCheck();
      manager.playPromotion();
      manager.playGameStart();
      manager.playGameOver(true);
      manager.playSuccess();
      manager.playError();
      manager.playHint();
      manager.playSetup();
      manager.playUndo();
    }).not.toThrow();
    expect(manager.audioContext).toBeNull();
  });
});

describe('sounds — first-interaction audio unlock wiring', () => {
  test('DOMContentLoaded + pointerdown initializes the singleton context exactly once', () => {
    const fake = makeFakeCtx(true);
    (window as any).AudioContext = function () {
      return fake.ctx;
    };
    soundManager.audioContext = null;

    document.dispatchEvent(new Event('DOMContentLoaded'));
    expect(soundManager.audioContext).toBeNull();

    window.dispatchEvent(new Event('pointerdown'));
    expect(soundManager.audioContext).toBe(fake.ctx);

    // The unlock listener removed itself: a second pointerdown is a no-op
    // state-wise (context already initialized, init() short-circuits).
    window.dispatchEvent(new Event('pointerdown'));
    expect(soundManager.audioContext).toBe(fake.ctx);
  });
});
