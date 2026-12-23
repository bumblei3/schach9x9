import { expect, test, type Page } from '@playwright/test';

const click = (page: Page, r: number, c: number): Promise<void> =>
  page.evaluate(
    ([row, col]) =>
      document
        .querySelector<HTMLElement>(`#board .cell[data-r="${row}"][data-c="${col}"]`)!
        .click(),
    [r, c]
  );

test('Damen-Matt: vor dem Patt fragt das Spiel nach', async ({ page }) => {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.evaluate(async () => {
    await (window as any).app.startCampaignLevel('endgame_queen');
    const game = (window as any).game;
    game.board = game.board.map((row: unknown[]) => row.map(() => null));
    game.board[0][0] = { type: 'k', color: 'black', hasMoved: true };
    game.board[8][4] = { type: 'k', color: 'white', hasMoved: true };
    game.board[6][2] = { type: 'q', color: 'white', hasMoved: true };
  });
  const modal = page.locator('#generic-modal');
  await modal.locator('#modal-actions button').last().click();

  await click(page, 6, 2);
  await click(page, 1, 2);
  await expect(modal).toContainText('Patt');
  await modal.getByRole('button', { name: 'Anderen Zug' }).click();
  expect(await page.evaluate(() => (window as any).game.moveHistory.length)).toBe(0);

  await click(page, 6, 2);
  await click(page, 1, 2);
  await modal.getByRole('button', { name: 'Trotzdem ziehen' }).click();
  await page.waitForFunction(() => (window as any).game.phase === 'GAME_OVER');
  await expect(page.locator('#winner-text')).toHaveText('Patt');
});
