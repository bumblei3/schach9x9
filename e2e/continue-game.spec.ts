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

for (const mode of ['standard8x8', 'campaign']) {
  test(`${mode}: zweimal fortsetzen ohne Zug, die Partie bleibt`, async ({ page }) => {
    await page.evaluate(async name => {
      const { app } = window as any;
      if (name === 'campaign') await app.startCampaignLevel('peasant_revolt');
      else await app.init(0, name);
      const { game } = window as any;
      game.isAI = false;
      const [move] = game.getAllLegalMoves('white');
      await game.moveController.executeMove(move.from, move.to);
    }, mode);
    await saveAndContinue(page);
    const loaded = () =>
      page.waitForFunction(() => (window as any).game?.moveHistory.length === 1, null, {
        timeout: 5000,
      });
    await loaded();

    await open(page);
    // Merkt sich jeden Modus, der unterwegs auf dem Brett steht.
    await page.evaluate(() => {
      const w = window as any;
      w.seen = [];
      let current: unknown;
      Object.defineProperty(w, 'game', {
        configurable: true,
        get: () => current,
        set: game => {
          current = game;
          w.seen.push(game.mode);
        },
      });
    });
    await page.locator('#main-menu-continue-btn').click();
    await loaded();
    expect(await page.evaluate(() => (window as any).seen)).toEqual([mode]);
  });
}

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

test('Kampagne: der Sieg zählt auch nach dem Fortsetzen', async ({ page }) => {
  await page.evaluate(async () => {
    await (window as any).app.startCampaignLevel('peasant_revolt');
    const game = (window as any).game;
    game.board = game.board.map((row: unknown[]) => row.map(() => null));
    const put = (r: number, c: number, type: string, color: string) =>
      (game.board[r][c] = { type, color, hasMoved: true });
    put(0, 0, 'k', 'black');
    put(2, 1, 'k', 'white');
    put(8, 8, 'r', 'white');
    game.stats.totalMoves = 200;
  });
  await saveAndContinue(page);
  await page.waitForFunction(() => (window as any).game?.currentLevelId === 'peasant_revolt');
  await page.locator('#generic-modal #modal-actions button').last().click();
  expect(await page.evaluate(() => (window as any).game.stats.totalMoves)).toBe(200);
  await click(page, 8, 8);
  await click(page, 0, 8);
  await expect(page.locator('#generic-modal')).toContainText('Mission', { timeout: 10000 });
  await phase(page, 'GAME_OVER');
  const progress = await page.evaluate(() => localStorage.getItem('schach_campaign_state'));
  expect(JSON.parse(progress!).completedLevels).toContain('peasant_revolt');
});

test('Remis-Zählung, Uhr und Gegner überstehen das Neuladen', async ({ page }) => {
  await page.evaluate(async () => {
    localStorage.setItem('chess_clock_enabled', 'true');
    localStorage.setItem('chess_ai_opponent', 'false');
    await (window as any).app.init(0, 'standard8x8');
    const game = (window as any).game;
    game.halfMoveClock = 42;
    game.positionHistory = ['a', 'b', 'a'];
    localStorage.setItem('chess_clock_enabled', 'false');
    localStorage.setItem('chess_ai_opponent', 'true');
  });
  await saveAndContinue(page);
  await expect(page.locator('#board .cell')).toHaveCount(64);
  await expect(page.locator('#clock-white')).not.toHaveClass(/hidden/);
  await expect(page.locator('#ai-opponent-toggle')).not.toBeChecked();
  const saved = await page.evaluate(() => {
    const { halfMoveClock, positionHistory } = (window as any).game;
    return { halfMoveClock, positionHistory };
  });
  expect(saved).toEqual({ halfMoveClock: 42, positionHistory: ['a', 'b', 'a'] });
});

test('beendete Partie zeigt nach dem Laden den richtigen Gewinner', async ({ page }) => {
  await page.evaluate(async () => {
    localStorage.setItem('chess_ai_opponent', 'false');
    await (window as any).app.init(0, 'standard8x8');
  });
  // Narrenmatt
  const moves = [
    [6, 5, 5, 5],
    [1, 4, 3, 4],
    [6, 6, 4, 6],
    [0, 3, 4, 7],
  ];
  for (const [i, [fr, fc, tr, tc]] of moves.entries()) {
    await click(page, fr, fc);
    await click(page, tr, tc);
    await page.waitForFunction(
      n => (window as any).game.moveHistory.length === n && !(window as any).game.isAnimating,
      i + 1
    );
  }
  await phase(page, 'GAME_OVER');
  await saveAndContinue(page);
  await phase(page, 'GAME_OVER');
  await expect(page.locator('#status-display')).toContainText('Schwarz hat gewonnen');
});
