import { test, expect, type Page } from '@playwright/test';

/** Leiste und „Mehr“-Menü dürfen das Brett nicht verdecken. */
async function start(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.locator('.gamemode-card[data-mode="classic"]').click();
  await page.locator('#modal-actions .btn-primary').click();
  await expect(page.locator('#status-display')).toContainText('Weiß am Zug');
}

/** Felder, deren Mitte von etwas anderem bedeckt ist. */
const coveredCells = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#board .cell')]
      .filter(cell => {
        const box = cell.getBoundingClientRect();
        const top = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        return !top || !cell.contains(top);
      })
      .map(cell => `${cell.dataset.r}${cell.dataset.c}`)
  );

for (const [width, height] of [
  [2560, 1080],
  [1920, 1080],
  [1280, 720],
  [1024, 768],
]) {
  test(`„Mehr“ öffnet neben dem Brett (${width}×${height})`, async ({ page }) => {
    await start(page, width, height);
    await page.locator('#action-more-btn').click();
    const menu = page.locator('#action-overflow-menu');
    await expect(menu).toBeVisible();
    await expect(page.locator('#feedback-btn')).toBeInViewport({ ratio: 1 });
    expect(await coveredCells(page)).toEqual([]);
    expect(await menu.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  });
}

for (const [width, height] of [
  [844, 390],
  [667, 375],
  [568, 320],
]) {
  test(`Handy quer: Brett frei, Leiste und Menü erreichbar (${width}×${height})`, async ({
    page,
  }) => {
    await start(page, width, height);
    await expect.poll(() => coveredCells(page)).toEqual([]);
    for (const id of ['undo-btn', 'hint-btn', 'action-more-btn']) {
      await expect(page.locator(`#${id}`)).toBeInViewport({ ratio: 1 });
    }
    await page.locator('#action-more-btn').click();
    await page.locator('#feedback-btn').click();
    await expect(page.locator('#issue-report-overlay')).toBeVisible();
  });
}

test('Pfeil des letzten Zuges liegt auf dem Brett und wächst mit ihm', async ({ page }) => {
  await start(page, 1920, 1080);
  await page.locator('.cell[data-r="7"][data-c="4"]').click();
  await page.locator('.cell[data-r="5"][data-c="4"]').click();
  await page.waitForFunction(() => {
    const { game } = window as unknown as {
      game: { moveHistory: unknown[]; isAnimating: boolean };
    };
    return game.moveHistory.length === 2 && !game.isAnimating;
  });

  const arrow = page.locator('.last-move-arrow');
  await expect(arrow).toHaveCount(1);
  expect(await arrow.evaluate(el => el.parentElement?.id)).toBe('board-wrapper');

  // Anfang und Ende der Linie, gemessen in Brettbreiten.
  const line = () =>
    page.evaluate(() => {
      const board = document.querySelector('#board')!.getBoundingClientRect();
      const path = document.querySelector<SVGPathElement>('.last-move-arrow path')!;
      const matrix = path.getScreenCTM()!;
      return [0, path.getTotalLength()].flatMap(at => {
        const p = path.getPointAtLength(at).matrixTransform(matrix);
        return [(p.x - board.x) / board.width, (p.y - board.y) / board.height];
      });
    });
  const before = await line();
  before.forEach(v => expect(v > 0 && v < 1).toBe(true));
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect
    .poll(async () => Math.max(...(await line()).map((v, i) => Math.abs(v - before[i]))))
    .toBeLessThan(0.005);
});
