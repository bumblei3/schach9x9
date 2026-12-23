import { test, expect, type Page } from '@playwright/test';

/** Moduswechsel über das ☰-Menü: Von der alten Partie darf nichts stehen bleiben. */
async function open(page: Page, mode: string) {
  const card = page.locator(`.gamemode-card[data-mode="${mode}"]`);
  if (!(await card.isVisible())) await page.locator('#toggle-more-modes').click();
  await card.click();
}

async function startMission(page: Page) {
  await page.locator('#campaign-start-btn').click();
  await page.locator('.campaign-level-card').first().click();
  await page.getByRole('button', { name: 'Mission starten' }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
});

for (const mode of ['setup', 'cross']) {
  test(`${mode} im Shop verlassen: Klassisch und Mission starten ohne Shop`, async ({ page }) => {
    const shop = page.locator('#shop-panel');
    await open(page, mode);
    await expect(shop).toBeVisible();

    await page.locator('#menu-btn').click();
    await open(page, 'classic');
    await page.locator('#modal-actions .btn-primary').click();
    await expect(page.locator('#action-more-btn')).toBeVisible();
    await expect(shop).toBeHidden();

    // Und wieder zurück: Der Shop öffnet sich wie gewohnt.
    await page.locator('#menu-btn').click();
    await open(page, mode);
    await expect(shop).toBeVisible();

    await page.locator('#menu-btn').click();
    await startMission(page);
    await expect(shop).toBeHidden();
  });
}

test('Nach einer Mission heißt der Gegner wieder „Gegner“', async ({ page }) => {
  await startMission(page);
  const name = page.locator('#opponent-name');
  await expect(name).toHaveText('Bauernführer Hans');
  await page.locator('#menu-btn').click();
  await open(page, 'classic');
  await page.locator('#modal-actions .btn-primary').click();
  await expect(name).toHaveText('Gegner');
});
