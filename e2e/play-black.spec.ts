import { test, expect, type Page } from '@playwright/test';
import { E2EHelper } from './helpers/E2EHelper.js';

type GameState = {
  turn: string;
  playerColor: string;
  phase: string;
  isAnimating: boolean;
  moveHistory: { piece: { color: string } }[];
};

const state = (page: Page) =>
  page.evaluate(() => {
    const { turn, playerColor, moveHistory } = (window as unknown as { game: GameState }).game;
    return { turn, playerColor, colors: moveHistory.map(m => m.piece.color) };
  });

/** Wartet, bis so viele Halbzüge gespielt sind und der Spieler ziehen darf. */
const waitForPlies = (page: Page, plies: number) =>
  page.waitForFunction(
    n => {
      const game = (window as unknown as { game?: GameState }).game;
      return game?.moveHistory.length === n && game.turn === 'black' && !game.isAnimating;
    },
    plies,
    { timeout: 20000 }
  );

async function startAsBlack(page: Page, mode: 'classic' | 'standard8x8'): Promise<void> {
  await new E2EHelper(page).goto();
  await page.locator(`[data-init-mode="${mode}"]`).click({ force: true });
  await page.getByRole('radio', { name: 'Schwarz' }).check({ force: true });
  await page.getByRole('button', { name: 'Sofort spielen', exact: true }).click();
}

const cell = (page: Page, r: number, c: number) =>
  page.locator(`.cell[data-r="${r}"][data-c="${c}"]`);

test.describe('Mit Schwarz spielen', () => {
  for (const [mode, last, king] of [
    ['classic', 8, 4],
    ['standard8x8', 7, 4],
  ] as const) {
    test(`${mode}: gedrehtes Brett, der Computer beginnt`, async ({ page }) => {
      await startAsBlack(page, mode);
      await waitForPlies(page, 1);
      expect(await state(page)).toEqual({
        turn: 'black',
        playerColor: 'black',
        colors: ['white'],
      });

      // Eigener König unten, a-Linie rechts.
      const own = (await cell(page, 0, king).boundingBox())!;
      const other = (await cell(page, last, king).boundingBox())!;
      expect(own.y).toBeGreaterThan(other.y);
      const aFile = (await cell(page, 0, 0).boundingBox())!;
      const lastFile = (await cell(page, 0, last).boundingBox())!;
      expect(aFile.x).toBeGreaterThan(lastFile.x);
      await expect(page.locator('.row-labels .coord-label').first()).toHaveText('1');
      await expect(page.locator('.col-labels .coord-label').last()).toHaveText('a');

      // Den ersten Zug des Computers allein kann man nicht zurücknehmen.
      await expect(page.locator('#undo-btn')).toBeDisabled();

      await cell(page, 1, 0).click();
      await cell(page, 2, 0).click();
      await waitForPlies(page, 3);
      expect((await state(page)).colors).toEqual(['white', 'black', 'white']);

      // Rückgängig nimmt Zug und Antwort zurück, Schwarz ist wieder am Zug.
      await page.keyboard.press('u');
      await waitForPlies(page, 1);
    });
  }

  for (const color of ['white', 'black']) {
    test(`Tipp-Pfeil liegt auf dem Brett (${color})`, async ({ page }) => {
      await page.addInitScript(c => localStorage.setItem('chess_player_color', c), color);
      const helper = new E2EHelper(page);
      await helper.goto();
      await helper.startGame('classic');
      await page.waitForFunction(() => 'game' in window);
      const offset = await page.evaluate(() => {
        const { game } = window as unknown as {
          game: { arrowRenderer: { highlightMove(...a: number[]): void } };
        };
        game.arrowRenderer.highlightMove(6, 2, 4, 2);
        const center = (selector: string) => {
          const box = document.querySelector(selector)!.getBoundingClientRect();
          return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
        };
        const arrow = center('.tutor-arrow');
        const between = center('.cell[data-r="5"][data-c="2"]');
        return Math.hypot(arrow.x - between.x, arrow.y - between.y);
      });
      expect(offset).toBeLessThan(6);
    });
  }

  test('geladene Partie bleibt gedreht, der Computer zieht weiter', async ({ page }) => {
    await startAsBlack(page, 'classic');
    await waitForPlies(page, 1);
    // Speichern, während der Computer am Zug ist.
    await page.evaluate(() => {
      const { game } = window as unknown as {
        game: GameState & { gameController: { saveGame(): void } };
      };
      game.gameController.saveGame();
      const key = 'schach9x9_save_autosave';
      const saved = JSON.parse(localStorage.getItem(key)!);
      saved.turn = 'white';
      saved.moveHistory = [];
      localStorage.setItem(key, JSON.stringify(saved));
      localStorage.setItem('chess_player_color', 'white');
    });
    await page.reload();
    await page.locator('#main-menu-continue-btn').click();
    await waitForPlies(page, 1);
    await expect(page.locator('#board')).toHaveClass(/flipped/);
  });

  test('ohne Computer gibt es keine Farbwahl, mit Einkauf bleibt es bei Weiß', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('chess_player_color', 'black'));
    const helper = new E2EHelper(page);
    await helper.goto();
    await helper.startGame('upgrade');
    await page.waitForFunction(() => 'game' in window);
    expect((await state(page)).playerColor).toBe('white');
    await expect(page.locator('#board')).not.toHaveClass(/flipped/);

    await page.evaluate(() => localStorage.setItem('chess_ai_opponent', 'false'));
    await helper.goto();
    await page.locator('[data-init-mode="classic"]').click({ force: true });
    await expect(page.getByRole('button', { name: 'Sofort spielen', exact: true })).toBeVisible();
    await expect(page.locator('.color-choice')).toHaveCount(0);
    await expect(page.locator('#start-difficulty')).toHaveCount(0);
  });

  test('Schwierigkeit im Startdialog gilt für die Partie und bleibt gespeichert', async ({
    page,
  }) => {
    const helper = new E2EHelper(page);
    await helper.goto();
    const card = page.locator('[data-init-mode="classic"]');
    await card.click({ force: true });
    const level = page
      .getByLabel('Schwierigkeit', { exact: true })
      .and(page.locator('#start-difficulty'));
    await expect(level).toHaveValue('beginner');
    await level.selectOption('medium');
    await page.getByRole('button', { name: 'Sofort spielen', exact: true }).click();

    await expect(page.locator('#status-display')).toContainText('Weiß am Zug');
    const difficulty = await page.evaluate(
      () => (window as unknown as { game: { difficulty: string } }).game.difficulty
    );
    expect(difficulty).toBe('medium');
    await expect(page.locator('.opponent-level')).toHaveText('Mittel');

    await helper.goto();
    await expect(page.locator('#difficulty-select')).toHaveValue('medium');
    await card.click({ force: true });
    await expect(level).toHaveValue('medium');
  });
});
