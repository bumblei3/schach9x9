import { test, expect, type Page } from '@playwright/test';

/** Spalten neben dem Brett: Züge rechts, Bewertung links, nichts auf dem Brett. */
async function playOneMove(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.locator('.gamemode-card[data-mode="classic"]').click();
  await page.locator('#modal-actions .btn-primary').click();
  await expect(page.locator('#status-display')).toContainText('Weiß am Zug');
  await page.locator('.cell[data-r="7"][data-c="4"]').click();
  await page.locator('.cell[data-r="5"][data-c="4"]').click();
  await page.waitForFunction(() => (window as any).app.game.moveHistory.length === 2);
}

for (const [width, height] of [
  [1920, 1080],
  [1280, 720],
  [1024, 768],
]) {
  test(`Züge, Spielstufe und Bewertung stehen neben dem Brett (${width}×${height})`, async ({
    page,
  }) => {
    await playOneMove(page, width, height);
    await expect(page.locator('#side-moves li')).toHaveCount(1);
    await expect(page.locator('#side-moves li span').first()).toHaveText('e4');
    await expect(page.locator('#opponent-level')).toHaveText('Anfänger');
    await expect(page.locator('#tutor-feedback')).toBeVisible();
    await expect(page.locator('.toast-notification')).toHaveCount(0);

    const board = (await page.locator('#board-container').boundingBox())!;
    const moves = (await page.locator('#side-moves').boundingBox())!;
    const feedback = (await page.locator('#tutor-feedback').boundingBox())!;
    expect(moves.x).toBeGreaterThanOrEqual(board.x + board.width);
    expect(feedback.x + feedback.width).toBeLessThanOrEqual(board.x);
  });
}

test('Nach dem Gegnerzug ist genau dieser Zug markiert', async ({ page }) => {
  await playOneMove(page, 1280, 720);
  const { from, to } = await page.evaluate(() => (window as any).app.game.moveHistory[1]);
  await expect(page.locator('#board .last-move-from')).toHaveCount(1);
  await expect(
    page.locator(`.cell.last-move-from[data-r="${from.r}"][data-c="${from.c}"]`)
  ).toHaveCount(1);
  await expect(page.locator('#board .last-move-to')).toHaveCount(1);
  await expect(page.locator(`.cell.last-move-to[data-r="${to.r}"][data-c="${to.c}"]`)).toHaveCount(
    1
  );
});

test('Lange Zugliste scrollt, ohne das Brett zu verkleinern', async ({ page }) => {
  await playOneMove(page, 1280, 720);
  const before = await page.locator('#board').boundingBox();
  await page.evaluate(() => {
    const list = document.getElementById('side-moves')!;
    for (let i = 0; i < 80; i++) list.append(list.firstElementChild!.cloneNode(true));
  });
  expect(await page.locator('#board').boundingBox()).toEqual(before);
  expect(await page.locator('#side-moves').evaluate(el => el.scrollHeight > el.clientHeight)).toBe(
    true
  );
});

test('Auf dem Handy bleibt die Zugliste ausgeblendet', async ({ page }) => {
  await playOneMove(page, 390, 844);
  await expect(page.locator('#side-moves')).toBeHidden();
});
