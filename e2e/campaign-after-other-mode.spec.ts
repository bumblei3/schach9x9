import { expect, test } from '@playwright/test';

/** Die Mission übernahm die alte Partie samt Brettgröße: Jeder Zug des Computers war verboten. */
for (const mode of ['standard8x8', 'cross']) {
  test(`Mission nach ${mode} beginnt mit einer neuen Partie`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/?disable-sw');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.evaluate(m => (window as any).app.init(0, m), mode);
    await page.waitForFunction(() => (window as any).game?.board);

    await page.evaluate(() => (window as any).app.startCampaignLevel('endgame_queen'));
    const state = await page.evaluate(() => {
      const { mode, boardSize, boardShape, moveHistory } = (window as any).game;
      return { mode, boardSize, boardShape, moves: moveHistory.length };
    });
    expect(state).toEqual({ mode: 'campaign', boardSize: 9, boardShape: 'standard', moves: 0 });

    await page.locator('#generic-modal #modal-actions button').last().click();
    await page.locator('#board .cell[data-r="8"][data-c="4"]').click();
    await page.locator('#board .cell[data-r="7"][data-c="4"]').click();
    await page.waitForFunction(() => (window as any).game.moveHistory.length === 2, null, {
      timeout: 15000,
    });
    expect(errors).toEqual([]);
  });
}
