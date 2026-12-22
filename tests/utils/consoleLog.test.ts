// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('consoleLog', () => {
  const output = { log: vi.fn(), warn: vi.fn(), error: vi.fn() };
  let target: Console;
  let recent: (count?: number) => string[];

  beforeEach(async () => {
    vi.resetModules();
    vi.clearAllMocks();
    target = { ...output } as unknown as Console;
    const module = await import('../../js/utils/consoleLog.js');
    module.installConsoleLog(target);
    module.installConsoleLog(target); // zweiter Aufruf darf nicht doppelt zählen
    recent = module.recentConsoleLines;
  });

  it('merkt sich Warnungen und Fehler und gibt sie weiter aus', () => {
    target.warn('[AI] requestTopMoves timed out', { depth: 6 });
    target.error('kaputt', new Error('bumm'));
    expect(recent()).toHaveLength(2);
    expect(recent()[0]).toMatch(
      /^\d\d:\d\d:\d\d\.\d{3} WARN \[AI\] requestTopMoves timed out {"depth":6}$/
    );
    expect(recent()[1]).toContain('ERROR kaputt Error: bumm');
    expect(output.warn).toHaveBeenCalledExactlyOnceWith('[AI] requestTopMoves timed out', {
      depth: 6,
    });
  });

  it('nimmt vom eigenen Logger nur WARN und ERROR', () => {
    target.log('%c[WARN] 12:00:00.000', 'color: red', '[Game]', 'Achtung');
    target.log('%c[INFO] 12:00:00.000', 'color: blue', 'egal');
    target.log('normale Ausgabe');
    expect(recent()).toHaveLength(1);
    expect(recent()[0]).toMatch(/WARN \[Game\] Achtung$/);
    expect(output.log).toHaveBeenCalledTimes(3);
  });

  it('hält höchstens 40 gekürzte Zeilen', () => {
    for (let i = 0; i < 60; i++) target.warn(`Nr ${i} ${'x'.repeat(500)}`);
    expect(recent()).toHaveLength(40);
    expect(recent()[0]).toContain('Nr 20 ');
    expect(recent()[0].length).toBeLessThanOrEqual(300);
    expect(recent(2)).toHaveLength(2);
  });

  it('verkraftet zyklische Objekte', () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(() => target.warn(loop)).not.toThrow();
    expect(recent()[0]).toContain('[object Object]');
  });
});
