import { expect, test } from '@playwright/test';

/** Die Live-Analyse legt eigene Züge ohne Erklärung in `game.bestMoves` ab. */
test('Tipp funktioniert auch bei laufender Live-Analyse', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.evaluate(() => (window as any).app.init(0, 'classic'));
  await page.waitForFunction(() => (window as any).game?.phase === 'PLAY');
  await page.evaluate(() => (window as any).game.aiController.toggleAnalysisMode());
  await page.waitForFunction(() => (window as any).game.bestMoves.length > 0, null, {
    timeout: 20000,
  });

  await page.keyboard.press('h');
  await expect(page.locator('.tutor-hint-badge').first()).toBeVisible({ timeout: 15000 });
  expect(errors).toEqual([]);
});
