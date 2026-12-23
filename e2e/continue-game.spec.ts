import { expect, test, type Page } from '@playwright/test';

/** „Weiterspielen“ nach dem Neuladen, auch wenn der Stand aus einem anderen Modus stammt. */

const open = async (page: Page): Promise<void> => {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
};
const saveAndContinue = async (page: Page): Promise<void> => {
  await page.evaluate(() => (window as any).game.gameController.autoSave());
  await open(page);
  await page.locator('#main-menu-continue-btn').click();
};
const click = (page: Page, r: number, c: number): Promise<void> =>
  page.evaluate(
    ([row, col]) =>
      document
        .querySelector<HTMLElement>(`#board .cell[data-r="${row}"][data-c="${col}"]`)!
        .click(),
    [r, c]
  );
const phase = (page: Page, name: string) =>
  page.waitForFunction(p => (window as any).game?.phase === p, name);

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ki_mentor_level', 'OFF'));
  await open(page);
});

test('8×8-Partie: Brett hat 64 Felder und der Computer antwortet', async ({ page }) => {
  await page.evaluate(() => (window as any).app.init(0, 'standard8x8'));
  await phase(page, 'PLAY');
  await saveAndContinue(page);
  await expect(page.locator('#board .cell')).toHaveCount(64);
  await click(page, 6, 4);
  await click(page, 4, 4);
  await page.waitForFunction(() => (window as any).game.moveHistory.length === 2, null, {
    timeout: 20000,
  });
});

test('Aufbau: eigene Figuren lassen sich weiter setzen', async ({ page }) => {
  await page.evaluate(() => (window as any).app.init(15, 'setup'));
  await phase(page, 'SETUP_WHITE_KING');
  await click(page, 7, 4);
  await phase(page, 'SETUP_WHITE_PIECES');
  await saveAndContinue(page);
  await phase(page, 'SETUP_WHITE_PIECES');
  await page.evaluate(() => (window as any).game.gameController.selectShopPiece('n'));
  await click(page, 8, 3);
  await expect(page.locator('#board .cell[data-r="8"][data-c="3"]')).toHaveAttribute(
    'data-piece',
    'n'
  );
});

test('Aufbau: der Computer macht nach dem Laden weiter', async ({ page }) => {
  await page.evaluate(() => (window as any).app.init(15, 'upgrade8x8'));
  await phase(page, 'SETUP_WHITE_UPGRADES');
  await page.evaluate(() => ((window as any).game.phase = 'SETUP_BLACK_UPGRADES'));
  await saveAndContinue(page);
  await phase(page, 'PLAY');
});

test('nach einem falschen Zug gilt „Falscher Zug!“ nicht für das nächste Puzzle', async ({
  page,
}) => {
  await page.evaluate(async () => {
    await (window as any).app.init(0, 'puzzle');
    (window as any).game.gameController.loadPuzzle(0);
  });
  await click(page, 1, 7);
  await click(page, 1, 6);
  await page.waitForFunction(() => (window as any).game.moveHistory.length === 1);
  await page.evaluate(() => (window as any).game.gameController.loadPuzzle(1));
  await page.waitForTimeout(1200);
  await expect(page.locator('#puzzle-status')).toHaveText('Weiß am Zug');
});
