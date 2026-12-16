import { test, expect, type Page } from '@playwright/test';

/** Beim Aufstellen sind genau die wählbaren Felder grün, in jedem Brett-Design. */
const greenCells = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.cell')]
      .filter(cell => /rgba\(34, 197, 94/.test(getComputedStyle(cell).boxShadow))
      .map(cell => `${cell.dataset.r}${cell.dataset.c}`)
  );
const MIDDLE = ['63', '64', '65', '73', '74', '75', '83', '84', '85'];

async function start(page: Page, mode: string) {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  const card = page.locator(`.gamemode-card[data-mode="${mode}"]`);
  if (!(await card.isVisible())) await page.locator('#toggle-more-modes').click();
  await card.click();
}

test('Truppen anheuern: erst alle drei Korridore, dann nur der eigene', async ({ page }) => {
  await start(page, 'setup');
  await expect.poll(async () => (await greenCells(page)).length).toBe(27);
  for (const theme of ['classic', 'blue', 'green', 'wood', 'dark']) {
    await page.evaluate(t => document.body.setAttribute('data-theme', t), theme);
    expect(await greenCells(page), theme).toHaveLength(27);
  }
  await page.locator('.cell[data-r="7"][data-c="4"]').click();
  await page.waitForFunction(
    () => (window as unknown as { game?: { phase?: string } }).game?.phase === 'SETUP_WHITE_PIECES'
  );
  await expect.poll(() => greenCells(page)).toEqual(MIDDLE);
});

test('Kreuz-Modus: nur der vorhandene Korridor', async ({ page }) => {
  await start(page, 'cross');
  await expect.poll(() => greenCells(page)).toEqual(MIDDLE);
});
