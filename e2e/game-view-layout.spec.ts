import { test, expect, type Page } from '@playwright/test';

/** Leiste und „Mehr“-Menü dürfen das Brett nicht verdecken. */
async function start(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.locator('.gamemode-card[data-mode="classic"]').click();
  await page.locator('#modal-actions .btn-primary').click();
  await expect(page.locator('#status-display')).toContainText('Weiß am Zug');
}

/** Felder, deren Mitte von etwas anderem bedeckt ist. */
const coveredCells = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#board .cell')]
      .filter(cell => {
        const box = cell.getBoundingClientRect();
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return !top || !cell.contains(top);
      })
      .map(cell => `${cell.dataset.r}${cell.dataset.c}`)
  );

for (const [width, height] of [
  [2560, 1080],
  [1920, 1080],
  [1280, 720],
  [1024, 768],
]) {
  test(`„Mehr“ öffnet neben dem Brett (${width}×${height})`, async ({ page }) => {
    await start(page, width, height);
    await page.locator('#action-more-btn').click();
    const menu = page.locator('#action-overflow-menu');
    await expect(menu).toBeVisible();
    await expect(page.locator('#feedback-btn')).toBeInViewport({ ratio: 1 });
    expect(await coveredCells(page)).toEqual([]);
    expect(await menu.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  });
}

for (const [width, height] of [
  [844, 390],
  [667, 375],
  [568, 320],
]) {
  test(`Handy quer: Brett frei, Leiste und Menü erreichbar (${width}×${height})`, async ({
    page,
  }) => {
    await start(page, width, height);
    await expect.poll(() => coveredCells(page)).toEqual([]);
    for (const id of ['undo-btn', 'hint-btn', 'action-more-btn']) {
      await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 1 });
    }
    await page.locator('#action-more-btn').click();
    await page.locator('#feedback-btn').click();
    await expect(page.locator('#issue-report-overlay')).toBeVisible();
  });
}
