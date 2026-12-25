import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import { Tutorial } from '../js/tutorial.js';

function mountOverlay(): void {
  document.body.innerHTML = `
    <div id="tutorial-overlay" class="fullscreen-overlay hidden">
      <div class="tutorial-content">
        <div id="tutorial-header">
          <h2 id="tutorial-title"></h2>
          <button id="tutorial-close">×</button>
        </div>
        <div id="tutorial-body">
          <div id="tutorial-steps"></div>
        </div>
        <div id="tutorial-footer">
          <span id="tutorial-current-step"></span>
          <span id="tutorial-total-steps"></span>
          <button id="tutorial-prev">Zurück</button>
          <button id="tutorial-next">Weiter ▶</button>
        </div>
      </div>
    </div>
  `;
}

describe('Tutorial quick-start (Phase A)', () => {
  beforeEach(() => {
    localStorage.clear();
    mountOverlay();
  });
  afterEach(() => {
    document.body.innerHTML = '';
  });

  test('Klassisch: eine Seite, nur Figuren aus der Aufstellung, Hinweis auf fehlende Dame', () => {
    const t = new Tutorial({ mode: 'quick', gameMode: 'classic' });
    expect(t.steps).toHaveLength(1);
    expect(t.steps[0].content).toContain('Erzbischof');
    expect(t.steps[0].content).toContain('Kanzler');
    expect(t.steps[0].content).not.toMatch(/Nachtreiter|Engel/);
    expect(t.steps[0].content).toContain('Eine Dame gibt es am Anfang nicht');
    t.show();
    expect(document.getElementById('tutorial-overlay')!.classList.contains('single-step')).toBe(
      true
    );
    expect(document.getElementById('tutorial-next')!.textContent).toBe('Los geht’s');
  });

  test('Truppen anheuern und Kreuz: alle vier Figuren und das Setzen des Königs', () => {
    for (const gameMode of ['setup', 'cross']) {
      const t = new Tutorial({ mode: 'quick', gameMode });
      expect(t.steps).toHaveLength(2);
      expect(t.steps[0].content).toContain('Nachtreiter');
      expect(t.steps[0].content).toContain('Engel');
      expect(t.steps[0].content).not.toContain('Eine Dame gibt es am Anfang nicht');
      expect(t.steps[1].content).toMatch(/König/);
    }
  });

  test('ein früheres Tutorial klickt nicht mit und schließt die Tour nicht', () => {
    const intro = new Tutorial({ mode: 'quick', gameMode: 'classic' });
    intro.show();
    document.getElementById('tutorial-next')!.click();
    const tour = new Tutorial({ mode: 'full' });
    tour.show();
    document.getElementById('tutorial-next')!.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(tour.currentStep).toBe(2);
    expect(document.getElementById('tutorial-overlay')!.classList.contains('hidden')).toBe(false);
  });

  test('full mode still includes fairy demos', () => {
    const t = new Tutorial({ mode: 'full' });
    expect(t.steps.length).toBeGreaterThan(3);
    expect(t.steps.some(s => /Erzbischof/i.test(s.title))).toBe(true);
    expect(t.steps.some(s => /Setup|König/i.test(s.title))).toBe(true);
  });

  test('shouldAutoShow is false when navigator.webdriver is true', () => {
    const desc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'webdriver');
    Object.defineProperty(navigator, 'webdriver', { configurable: true, get: () => true });
    try {
      expect(Tutorial.isAutomatedBrowser()).toBe(true);
      expect(Tutorial.shouldAutoShow()).toBe(false);
    } finally {
      if (desc) Object.defineProperty(Navigator.prototype, 'webdriver', desc);
      else delete (navigator as { webdriver?: boolean }).webdriver;
    }
  });
});
