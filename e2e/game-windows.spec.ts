import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

async function chooseFromMore(page: Page, id: string) {
  await page.locator('#action-more-btn').click();
  await page.locator(`#${id}`).click();
  await expect(page.locator('#action-overflow-menu')).toHaveClass(/hidden/);
}

test.describe('Fenster und Rückmeldungen in der Partie', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('schach9x9_tutorial_seen', '1'));
    await page.goto('/?disable-sw');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.evaluate(() =>
      (window as unknown as { app: { init: (p: number, m: string) => void } }).app.init(
        0,
        'classic'
      )
    );
  });

  for (const [open, overlay, panel, close] of [
    ['stats-btn', 'stats-overlay', '.stats-content', 'stats-close-btn'],
    [
      'toggle-opening-book-btn',
      'opening-book-panel',
      '#opening-book-panel',
      'close-opening-book-btn',
    ],
  ]) {
    test(`${open}: Kreuz sitzt am Fenster und schließt es`, async ({ page }) => {
      await chooseFromMore(page, open);
      const box = (await page.locator(panel).boundingBox())!;
      const cross = (await page.locator(`#${close}`).boundingBox())!;
      expect(cross.x).toBeGreaterThan(box.x);
      expect(cross.x + cross.width).toBeLessThanOrEqual(box.x + box.width);
      await page.locator(`#${close}`).click();
      await expect(page.locator(`#${overlay}`)).toHaveClass(/hidden/);
    });
  }

  test('Speichern und Laden melden sich', async ({ page }) => {
    await chooseFromMore(page, 'save-btn');
    await expect(page.getByText('Spiel gespeichert!').first()).toBeVisible();
    await chooseFromMore(page, 'load-btn');
    await expect(page.getByText('Spiel geladen!').first()).toBeVisible();
  });

  test('Automatisches Speichern überschreibt den eigenen Spielstand nicht', async ({ page }) => {
    const play = (from: number[], to: number[]) =>
      page.evaluate(
        async ([a, b]) => {
          const game = (window as any).game;
          game.isAI = false;
          await game.handlePlayClick(a[0], a[1]);
          await game.handlePlayClick(b[0], b[1]);
        },
        [from, to]
      );
    const moves = () => page.evaluate(() => (window as any).game?.moveHistory.length);

    await play([7, 4], [6, 4]);
    await expect.poll(moves).toBe(1);
    await chooseFromMore(page, 'save-btn');
    await play([1, 4], [2, 4]);
    await expect.poll(moves).toBe(2);
    await page.evaluate(() => (window as any).gameController.saveGame(true));

    await chooseFromMore(page, 'load-btn');
    await expect.poll(moves).toBe(1);

    // „Fortsetzen“ holt weiterhin den neuesten Stand.
    await page.reload();
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.locator('#main-menu-continue-btn').click();
    await expect.poll(moves).toBe(2);
  });
});
