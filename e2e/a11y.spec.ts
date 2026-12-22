import { test, expect, Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { domClick } from './helpers/E2EHelper.js';

/**
 * A11y-Gate gegen die gebaute Live-Seite.
 *
 * Warum ein eigener Spec und nicht nur die Unit-Snapshots: Die Unit-Snapshots
 * prüfen `innerHTML`, aber ob eine `role`-Zuordnung im Accessibility-Tree
 * überhaupt ankommt (aria-required-children/parent, Landmarks, heading-order),
 * sieht nur der Browser. Die Befunde, die diesen Spec weitergaben, stammten
 * aus genau einer Axe-Auffahrt: 81 gridcells ohne role="row"-Ebene, ein
 * inaktives #main-menu im Tree, eine display:none-H1, h1→h3-Überschritte.
 *
 * Tags: WCAG 2.0 A/AA, 2.1 A/AA plus best-practice.
 */

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] as const;

async function scan(
  page: Page
): Promise<{ id: string; impact: string; help: string; nodes: number; targets: string[] }[]> {
  const r = await new AxeBuilder({ page }).withTags([...TAGS]).analyze();
  return r.violations.map(v => ({
    id: v.id,
    impact: v.impact ?? 'n/a',
    help: v.help,
    nodes: v.nodes.length,
    targets: v.nodes.flatMap(n => n.target.map(t => JSON.stringify(t))),
  }));
}

function format(
  violations: { id: string; impact: string; help: string; nodes: number; targets: string[] }[]
): string {
  return violations
    .map(
      v =>
        `  - ${v.id} [${v.impact}] ${v.help} (${v.nodes} Knoten) → ${v.targets.slice(0, 4).join(', ')}`
    )
    .join('\n');
}

async function startClassic(page: Page): Promise<void> {
  await page.locator('[data-mode="classic"]').click();
  await page.waitForSelector('#modal-actions');
  await page.locator('#modal-actions').getByRole('button', { name: 'Sofort spielen' }).click();
  await page.waitForFunction(() => document.querySelectorAll('#board .cell').length > 0);
}

test.describe('A11y @a11y', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?disable-sw');
    await page.waitForSelector('#board');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.evaluate(() => document.fonts.ready);
  });

  test('Menü', async ({ page }) => {
    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Partie', async ({ page }) => {
    await startClassic(page);

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Overflow-Menü', async ({ page }) => {
    await startClassic(page);
    await domClick(page, '#action-more-btn');
    await expect(page.locator('#action-overflow-menu')).not.toHaveClass(/hidden/);

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Analyse-Panel', async ({ page }) => {
    await startClassic(page);
    await domClick(page, '#toggle-analysis-btn');
    await expect(page.locator('#analysis-panel')).not.toHaveClass(/hidden/, { timeout: 20000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Einstellungen', async ({ page }) => {
    await page.locator('.menu-tab-btn[data-tab="settings"]').click();
    await expect(page.locator('#view-settings')).toBeVisible();

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Mehr-Modi-Grid', async ({ page }) => {
    // Unter navigator.webdriver klappt der Toggle schon beim Laden auf
    // (E2E-Erreichbarkeit) — dann wäre ein Klick ein Zuklappen.
    const toggle = page.locator('#toggle-more-modes');
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') {
      await toggle.click();
    }
    await expect(page.locator('#more-modes-grid')).toBeVisible();

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Menü-Overlay über der Partie', async ({ page }) => {
    await startClassic(page);
    await domClick(page, '#menu-btn');
    await expect(page.locator('#main-menu')).toHaveClass(/active/);

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Kampagnen-Overlay', async ({ page }) => {
    await page.locator('#campaign-start-btn').click();
    await expect(page.locator('#campaign-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Aufstellungs-Shop', async ({ page }) => {
    await page.locator('[data-mode="setup"]').click();
    await page.waitForSelector('.cell[data-r="7"][data-c="4"]');
    await page.locator('.cell[data-r="7"][data-c="4"]').click();
    await expect(page.locator('#shop-panel')).toBeVisible({ timeout: 15000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Partieende-Overlay', async ({ page }) => {
    await startClassic(page);
    await domClick(page, '#resign-btn');
    await page.locator('#modal-actions .btn-primary').click();
    await expect(page.locator('#game-over-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Beförderungs-Modal', async ({ page }) => {
    await startClassic(page);
    // Minimale Stellung wie im Visual-Spec: weißer Bauer vor der Beförderung,
    // Mentor aus, sonst fängt die Vorab-Warnung den Zug ab.
    await page.evaluate(() => {
      localStorage.setItem('ki_mentor_level', 'OFF');
      const g = (window as any).app.game;
      g.board = Array.from({ length: 9 }, () => Array(9).fill(null));
      g.board[8][4] = { type: 'k', color: 'white', hasMoved: true };
      g.board[0][8] = { type: 'k', color: 'black', hasMoved: true };
      g.board[1][4] = { type: 'p', color: 'white', hasMoved: true };
      g.turn = 'white';
      g.phase = 'PLAY';
      g.isAI = false;
      g.kiMentorEnabled = false;
      g.selectedSquare = null;
      g.validMoves = null;
    });
    await page.locator('.cell[data-r="1"][data-c="4"]').click();
    await page.locator('.cell[data-r="0"][data-c="4"]').click();
    await expect(page.locator('#promotion-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Tutor-Overlay', async ({ page }) => {
    test.setTimeout(120_000);
    await startClassic(page);
    // Wie im Tutor-Spec: Tipp vor dem ersten Zug anfordern (waehrend der
    // KI-Zug laeuft, ignoriert der Tutor die Anfrage).
    await domClick(page, '#hint-btn');
    await expect(page.locator('#tutor-overlay')).toBeVisible({ timeout: 60000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Info-Panel', async ({ page }) => {
    await startClassic(page);
    await domClick(page, '#info-toggle-btn');
    await expect(page.locator('#info-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Statistik-Overlay', async ({ page }) => {
    await startClassic(page);
    await domClick(page, '#stats-btn');
    await expect(page.locator('#stats-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Hilfe-Overlay', async ({ page }) => {
    await domClick(page, '#help-btn');
    await expect(page.locator('#help-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Tutorial-Overlay', async ({ page }) => {
    await page.locator('.menu-tab-btn[data-tab="learn"]').click();
    await page.locator('#start-tutorial-btn').click();
    await expect(page.locator('#tutorial-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Puzzle-Menü', async ({ page }) => {
    await page.locator('.gamemode-card[data-mode="puzzle"]').click();
    await expect(page.locator('#puzzle-menu-overlay')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.puzzle-card')).not.toHaveCount(0);

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Puzzle-Panel', async ({ page }) => {
    await page.locator('.gamemode-card[data-mode="puzzle"]').click();
    await expect(page.locator('#puzzle-menu-overlay')).toBeVisible({ timeout: 10000 });
    await page.locator('.puzzle-card').first().click();
    await expect(page.locator('#puzzle-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Bestenliste', async ({ page }) => {
    await domClick(page, '#leaderboard-btn');
    await expect(page.locator('#leaderboard-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Generic-Modal (Aufgeben bestätigen)', async ({ page }) => {
    await startClassic(page);
    await domClick(page, '#resign-btn');
    await expect(page.locator('#generic-modal')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Replay-Overlay', async ({ page }) => {
    await startClassic(page);
    await page.locator('.cell[data-r="7"][data-c="4"]').click();
    await page.locator('.cell[data-r="5"][data-c="4"]').click();
    await page.waitForFunction(() => ((window as any).game?.moveHistory?.length ?? 0) >= 2, {
      timeout: 30000,
    });
    await page.evaluate(() => {
      const app = (window as any).app;
      app.gameController.resign('white');
    });
    await expect(page.locator('#game-over-overlay')).toBeVisible({ timeout: 10000 });
    await page.locator('#postgame-analysis-btn').click();
    await page.locator('#game-over-stats button', { hasText: 'Partie durchsehen' }).click();
    await expect(page.locator('#replay-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Remis-Angebot', async ({ page }) => {
    await startClassic(page);
    await page.evaluate(() => {
      const game = (window as any).game;
      if (game) game.isAI = false;
    });
    await domClick(page, '#action-more-btn');
    await expect(page.locator('#draw-offer-btn')).toBeVisible();
    await domClick(page, '#draw-offer-btn');
    await expect(page.locator('#modal-title')).toHaveText(/Remis anbieten/);
    await page.locator('#modal-actions .btn-primary').click();
    await expect(page.locator('#draw-offer-overlay')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('3D-Ansicht', async ({ page }) => {
    test.setTimeout(90_000);
    await startClassic(page);
    await domClick(page, '#action-more-btn');
    await domClick(page, '#toggle-3d-btn');
    const container = page.locator('#battle-chess-3d-container');
    await expect(container).toHaveClass(/active/);
    await expect(container.locator('canvas')).toBeVisible({ timeout: 20000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Kampagnen-Shop', async ({ page }) => {
    await page.locator('#campaign-start-btn').click();
    await expect(page.locator('#campaign-overlay')).toBeVisible({ timeout: 10000 });
    await page.locator('#campaign-shop-toggle').click();
    await expect(page.locator('#campaign-shop-view')).not.toHaveClass(/hidden/);

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Kampagnen-Armee', async ({ page }) => {
    await page.locator('#campaign-start-btn').click();
    await expect(page.locator('#campaign-overlay')).toBeVisible({ timeout: 10000 });
    await page.locator('#campaign-army-toggle').click();
    await expect(page.locator('#campaign-army-view')).not.toHaveClass(/hidden/);

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });

  test('Erfolge-Modal', async ({ page }) => {
    await page.locator('#achievements-menu-btn').click();
    await expect(page.locator('#achievements-modal')).toBeVisible({ timeout: 10000 });

    const v = await scan(page);
    expect(v, format(v)).toEqual([]);
  });
});
