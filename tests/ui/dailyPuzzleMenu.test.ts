import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const dailyMock = vi.hoisted(() => ({
  isSolvedToday: vi.fn(() => false),
  formatStreakLabel: vi.fn(() => ''),
}));

vi.mock('../../js/dailyPuzzle.js', () => ({ dailyPuzzle: dailyMock }));

const { syncDailyPuzzleMenu } = await import('../../js/ui/dailyPuzzleMenu.js');

function featuredMenu(): void {
  document.body.innerHTML = `
    <div class="gamemode-grid gamemode-grid-featured">
      <div class="gamemode-card hidden" id="main-menu-continue-btn"></div>
      <div class="gamemode-card" id="campaign-start-btn"></div>
      <button class="gamemode-card" data-mode="classic"></button>
      <button class="gamemode-card" data-mode="daily-puzzle">
        <span id="daily-puzzle-badge" style="display: none"></span>
        <span id="daily-puzzle-streak" style="display: none"></span>
      </button>
    </div>
  `;
}

describe('syncDailyPuzzleMenu', () => {
  beforeEach(() => {
    featuredMenu();
    dailyMock.isSolvedToday.mockReset();
    dailyMock.formatStreakLabel.mockReset();
    dailyMock.isSolvedToday.mockReturnValue(false);
    dailyMock.formatStreakLabel.mockReturnValue('');
  });

  it('zeigt ohne Lösung und Serie keine Abzeichen', () => {
    syncDailyPuzzleMenu();
    expect(document.getElementById('daily-puzzle-badge')!.style.display).toBe('none');
    expect(document.getElementById('daily-puzzle-streak')!.style.display).toBe('none');
  });

  it('zeigt „Heute gelöst“ und die Serie', () => {
    dailyMock.isSolvedToday.mockReturnValue(true);
    dailyMock.formatStreakLabel.mockReturnValue('🔥 2 Tage · Best 2');
    syncDailyPuzzleMenu();
    expect(document.getElementById('daily-puzzle-badge')!.style.display).toBe('inline-block');
    expect(document.getElementById('daily-puzzle-streak')!.textContent).toBe('🔥 2 Tage · Best 2');
  });

  it('does nothing when the card is absent', () => {
    document.body.innerHTML = '<div id="main-menu"></div>';
    expect(() => syncDailyPuzzleMenu()).not.toThrow();
  });

  // A DOM move re-inserts the card and repaints it after the JS arrived:
  // that made its icon the late LCP element (Lighthouse LCP 4.8 s in half
  // of the runs). So: the card never moves.
  async function childListMutations(run: () => void): Promise<number> {
    const grid = document.querySelector('.gamemode-grid-featured')!;
    const seen: MutationRecord[] = [];
    const obs = new MutationObserver(records => seen.push(...records));
    obs.observe(grid, { childList: true });
    run();
    await Promise.resolve();
    seen.push(...obs.takeRecords());
    obs.disconnect();
    return seen.length;
  }

  it.each([false, true])('verschiebt die Karte nie (gelöst: %s)', async solved => {
    dailyMock.isSolvedToday.mockReturnValue(solved);
    expect(await childListMutations(() => syncDailyPuzzleMenu())).toBe(0);
  });

  it('index.html: Fortsetzen, Klassisch, Tagespuzzle, Kampagne', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    const featured = html.slice(
      html.indexOf('gamemode-grid-featured'),
      html.indexOf('menu-section-more')
    );
    const order = [
      ...featured.matchAll(/data-mode="([^"]+)"|id="(main-menu-continue-btn|campaign-start-btn)"/g),
    ].map(m => m[1] ?? m[2]);
    expect(order).toEqual([
      'main-menu-continue-btn',
      'classic',
      'daily-puzzle',
      'campaign-start-btn',
    ]);
  });
});
