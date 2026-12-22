import { test, expect } from '@playwright/test';

/** Beim Aufstellen darf der Shop auf keinem Gerät das Brett verdecken. */
for (const [name, width, height] of [
  ['Handy', 390, 844],
  ['kleines Handy', 360, 640],
  ['Handy quer', 844, 390],
  ['kleines Handy quer', 667, 375],
  ['Tablet hoch', 820, 1180],
  ['Tablet quer', 1024, 768],
  ['Laptop', 1280, 800],
] as const) {
  test(`Shop lässt alle eigenen Felder frei: ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?disable-sw');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    const card = page.locator('.gamemode-card[data-mode="setup"]');
    if (!(await card.isVisible())) await page.locator('#toggle-more-modes').click();
    await card.click();
    await expect(page.locator('#shop-panel')).toBeVisible();

    const covered = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.cell')]
          .filter(cell => Number(cell.dataset.r) >= 6)
          .filter(cell => {
            const b = cell.getBoundingClientRect();
            const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
            return !hit || !cell.contains(hit);
          })
          .map(cell => `${cell.dataset.r}/${cell.dataset.c}`)
      );
    await expect.poll(covered).toEqual([]);

    const archbishop = page.locator('.shop-item[data-piece="a"]');
    await expect(archbishop).toContainText('Erzbischof');
    await expect(archbishop.locator('svg')).toBeVisible();
  });
}

test('PC: Shop erklärt Sonderfiguren beim Überfahren und blendet Partie-Knöpfe aus', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.locator('.gamemode-card[data-mode="setup"]').click();
  await page.locator('.cell[data-r="7"][data-c="4"]').click();
  const status = page.locator('#selected-piece-display');
  await expect(status).toHaveText('Wähle eine Figur zum Kaufen');
  await expect(page.locator('.action-bar')).toBeHidden();
  await expect(page.locator('#evaluation-bar-wrapper')).toBeHidden();

  const nightrider = page.locator('.shop-item[data-piece="j"]');
  await nightrider.hover();
  await expect(status).toHaveText('Nachtreiter: mehrere Springerzüge in einer Linie');
  await page.locator('#shop-panel .shop-header').hover();
  await expect(status).toHaveText('Wähle eine Figur zum Kaufen');

  await nightrider.click();
  await page.locator('#shop-panel .shop-header').hover();
  await expect(status).toContainText('Nachtreiter: mehrere Springerzüge in einer Linie (4)');
});
