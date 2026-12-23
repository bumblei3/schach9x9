import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.locator('.menu-tab-btn[data-tab="learn"]').click();
});

test('Regeln nennen jede neue Figur mit Bild, danach ist „Lernen“ wieder da', async ({ page }) => {
  await page.locator('#open-rules-btn').click();
  const pieces = page.locator('#help-overlay .rules-pieces li');
  await expect(pieces).toHaveText([/Erzbischof/, /Kanzler/, /Engel/, /Nachtreiter/]);
  await expect(pieces.locator('svg')).toHaveCount(4);
  // Ein Klick beweist, dass das Fenster nicht hinter dem Menü liegt.
  await page.locator('#close-help-btn').click();
  await page.locator('#open-rules-btn').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('#help-overlay')).toBeHidden();
  await expect(page.locator('#open-rules-btn')).toBeVisible();
});

test('Puzzle lassen sich auch von „Lernen“ aus öffnen', async ({ page }) => {
  await page.locator('#view-learn [data-init-mode="puzzle"]').click();
  await expect(page.locator('#puzzle-menu-overlay')).toBeVisible();
});
