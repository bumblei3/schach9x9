import { test, expect, type Page } from '@playwright/test';

/** Wer über einen Link kommt, soll die Seite in seiner Sprache sehen. */
async function open(page: Page) {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
}
const playCard = (page: Page) => page.locator('.menu-tab-btn[data-tab="play"]');

test.describe('englischer Browser', () => {
  test.use({ locale: 'en-US' });

  test('startet englisch, auch in den Dialogen', async ({ page }) => {
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(playCard(page)).toContainText('Play');
    await page.locator('.gamemode-card[data-mode="classic"]').click();
    await page.locator('#modal-actions button', { hasText: '15' }).click();
    await expect(page.locator('#player-name')).toHaveText('You');
    await page.locator('.cell[data-r="7"][data-c="4"]').click();
    await expect(page.locator('#modal-actions')).toContainText('Cancel');
  });

  test('die eigene Wahl bleibt nach dem Neuladen', async ({ page }) => {
    await open(page);
    await page.locator('.menu-tab-btn[data-tab="settings"]').click();
    await page.locator('#language-select').selectOption('de');
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await expect(playCard(page)).toContainText('Spielen');
  });
});

test.describe('französischer Browser', () => {
  test.use({ locale: 'fr-FR' });
  test('bekommt Englisch', async ({ page }) => {
    await open(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test('deutscher Browser startet deutsch, Vorschaubild ist erreichbar', async ({ page }) => {
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  const image = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(image).toBe('https://bumblei3.github.io/schach9x9/og-image.png');
  const response = await page.request.get('/og-image.png');
  expect(response.headers()['content-type']).toContain('image/png');
});
