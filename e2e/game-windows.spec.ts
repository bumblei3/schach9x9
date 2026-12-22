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
    ['toggle-opening-book-btn', 'opening-book-panel', '#opening-book-panel', 'close-opening-book-btn'],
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
});
