import { test, expect } from '@playwright/test';

/** Jeder Partiestart legte einen weiteren Tastatur-Handler an. */
test('Tasten wirken auch in der zweiten Partie genau einmal', async ({ page }) => {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));

  const start = async () => {
    await page.locator('.gamemode-card[data-mode="classic"]').click();
    await page.locator('#modal-actions .btn-primary').click();
    await expect(page.locator('#main-menu')).not.toHaveClass(/active/);
    await expect(page.locator('#status-display')).toContainText('Weiß am Zug');
  };
  await start();
  await page.waitForFunction(() => document.body.classList.contains('game-initialized'));
  const first = await page.evaluateHandle(() => (window as unknown as { game: unknown }).game);
  await page.locator('#menu-btn').click();
  await start();
  await page.waitForFunction(old => (window as unknown as { game: unknown }).game !== old, first);

  const threats = page.locator('#threats-btn');
  await page.keyboard.press('t');
  await expect(threats).toHaveClass(/active/);
  await page.keyboard.press('t');
  await expect(threats).not.toHaveClass(/active/);

  // U nimmt genau einen Aufruf vor, nicht einen je gestarteter Partie.
  await page.evaluate(() => {
    const w = window as unknown as { __undo: number; gameController: { undoMove: () => void } };
    w.__undo = 0;
    w.gameController.undoMove = () => void w.__undo++;
  });
  await page.keyboard.press('u');
  expect(await page.evaluate(() => (window as unknown as { __undo: number }).__undo)).toBe(1);
});
