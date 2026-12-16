import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Module = typeof import('../../js/utils/actionLog.js');

describe('actionLog', () => {
  let log: Module;
  const texts = () => log.recentActions().map(a => `${a.kind} ${a.text}`);
  const added: [string, EventListener][] = [];

  beforeEach(async () => {
    vi.resetModules();
    document.body.innerHTML = `
      <button id="threats-btn"><span>Drohungen</span></button>
      <div class="gamemode-card" data-mode="classic"><b>Klassisch</b></div>
      <div id="modal-actions"><button>Trotzdem ziehen</button></div>
      <div class="cell" data-r="8" data-c="4" aria-label="e1: weißer König"><i></i></div>
      <div id="issue-report-overlay"><button id="issue-report-copy"></button></div>
      <input id="name" /><p id="text"></p>`;
    const original = window.addEventListener.bind(window);
    vi.spyOn(window, 'addEventListener').mockImplementation(((
      type: string,
      fn: EventListener,
      o: boolean
    ) => {
      added.push([type, fn]);
      original(type, fn, o);
    }) as typeof window.addEventListener);
    log = await import('../../js/utils/actionLog.js');
    log.installActionLog();
    log.installActionLog();
  });

  afterEach(() => {
    added.splice(0).forEach(([type, fn]) => window.removeEventListener(type, fn, true));
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  it('benennt Knöpfe, Karten und Felder', () => {
    document.querySelector<HTMLElement>('#threats-btn span')!.click();
    document.querySelector<HTMLElement>('.gamemode-card b')!.click();
    document.querySelector<HTMLElement>('#modal-actions button')!.click();
    document.querySelector<HTMLElement>('.cell i')!.click();
    expect(texts()).toEqual([
      'click #threats-btn',
      'click classic',
      'click Trotzdem ziehen',
      'square e1',
    ]);
  });

  it('lässt den Meldedialog und Klicks ins Leere weg', () => {
    document.getElementById('issue-report-copy')!.click();
    document.getElementById('text')!.click();
    expect(texts()).toEqual([]);
  });

  it('erfasst Tasten, aber keinen Text aus Eingabefeldern', () => {
    const press = (el: HTMLElement, init: KeyboardEventInit) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));
    press(document.body, { key: 't' });
    press(document.body, { key: 'z', ctrlKey: true });
    press(document.body, { key: 'Shift' });
    press(document.body, { key: 't', repeat: true });
    press(document.getElementById('name')!, { key: 'g' });
    expect(texts()).toEqual(['key t', 'key Ctrl+z']);
  });

  it('zählt Partien und hält höchstens 40 gekürzte Einträge', () => {
    log.logGameStart('classic');
    log.logGameStart('setup');
    expect(texts()).toEqual(['start classic (#1)', 'start setup (#2)']);
    for (let i = 0; i < 50; i++) log.logAction('message', 'x'.repeat(300));
    expect(log.recentActions()).toHaveLength(40);
    expect(log.recentActions(3)).toHaveLength(3);
    expect(log.recentActions()[0].text).toHaveLength(100);
  });

  it('rechnet Feldnamen für 9×9 und 8×8', () => {
    expect(log.squareName({ r: 8, c: 4 }, 9)).toBe('e1');
    expect(log.squareName({ r: 6, c: 0 }, 8)).toBe('a2');
  });
});
