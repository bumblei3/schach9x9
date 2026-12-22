// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest';
import { afterFirstPaint } from '../../js/utils/afterFirstPaint.js';

type Callback = (list: { getEntries: () => Array<{ name: string }> }) => void;

/** Minimal PerformanceObserver double that lets a test emit paint entries. */
function installPaintObserver(): { emit: (name: string) => void; disconnected: () => boolean } {
  let cb: Callback | undefined;
  let disconnected = false;
  class FakeObserver {
    static supportedEntryTypes = ['paint'];
    constructor(callback: Callback) {
      cb = callback;
    }
    observe(): void {}
    disconnect(): void {
      disconnected = true;
    }
  }
  vi.stubGlobal('PerformanceObserver', FakeObserver);
  return {
    emit: name => cb?.({ getEntries: () => [{ name }] }),
    disconnected: () => disconnected,
  };
}

async function settled(p: Promise<void>): Promise<boolean> {
  let done = false;
  void p.then(() => (done = true));
  await Promise.resolve();
  await Promise.resolve();
  return done;
}

describe('afterFirstPaint', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('resolves at once when the first contentful paint already happened', async () => {
    vi.spyOn(performance, 'getEntriesByName').mockReturnValue([{} as PerformanceEntry]);
    expect(await settled(afterFirstPaint())).toBe(true);
  });

  it('waits for the first-contentful-paint entry, not for a frame', async () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'getEntriesByName').mockReturnValue([]);
    const paint = installPaintObserver();
    const p = afterFirstPaint(1000);
    expect(await settled(p)).toBe(false);
    paint.emit('first-paint');
    expect(await settled(p)).toBe(false);
    paint.emit('first-contentful-paint');
    expect(await settled(p)).toBe(true);
    expect(paint.disconnected()).toBe(true);
  });

  it('gives up after the timeout (background tab that never paints)', async () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'getEntriesByName').mockReturnValue([]);
    installPaintObserver();
    const p = afterFirstPaint(1000);
    vi.advanceTimersByTime(999);
    expect(await settled(p)).toBe(false);
    vi.advanceTimersByTime(1);
    expect(await settled(p)).toBe(true);
  });

  it('falls back to one animation frame without paint timing', async () => {
    vi.useFakeTimers();
    vi.spyOn(performance, 'getEntriesByName').mockReturnValue([]);
    vi.stubGlobal('PerformanceObserver', undefined);
    let frame: FrameRequestCallback | undefined;
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frame = cb;
      return 1;
    });
    const p = afterFirstPaint(1000);
    expect(await settled(p)).toBe(false);
    frame?.(0);
    vi.advanceTimersByTime(0);
    expect(await settled(p)).toBe(true);
  });
});
