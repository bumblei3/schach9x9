import { test, expect } from '@playwright/test';
import { E2EHelper } from './helpers/E2EHelper.js';

test.describe('Post-Game Analysis (Blunder/Accuracy)', () => {
  let helper: E2EHelper;

  test.beforeEach(async ({ page }) => {
    helper = new E2EHelper(page);
    await helper.goto();
  });

  test('zeigt Ergebnis und „Fehler ansehen“ nach der Partie', async ({ page }) => {
    await helper.startGame('classic');

    // Force a game end via resign — this triggers showPostGameStats in the
    // game-over overlay (same path a real finished game takes). Wait for the
    // controller to be ready (App.init is async).
    await page.waitForFunction(
      () =>
        (window as unknown as { app?: { gameController?: unknown } }).app?.gameController != null,
      { timeout: 10000 }
    );
    await page.evaluate(() => {
      const app = (
        window as unknown as { app: { gameController: { resign: (c: string) => void } } }
      ).app;
      app.gameController.resign('white');
    });

    // Game-over overlay should appear.
    await expect(page.locator('#game-over-overlay')).toBeVisible({ timeout: 10000 });

    // No accuracy yet: nothing has been analysed.
    const stats = page.locator('#game-over-stats');
    await expect(stats).toBeVisible({ timeout: 10000 });
    await expect(stats).not.toContainText('%');

    await expect(page.locator('#game-over-result')).toHaveText('Du hast verloren');
    await expect(page.locator('#winner-text')).toContainText('Weiß gibt auf');
    // Ohne Züge gibt es nichts zu zeichnen.
    await expect(page.locator('#postgame-charts-btn')).toBeHidden();

    const btn = page.locator('#postgame-analysis-btn');
    await expect(btn).toBeVisible({ timeout: 10000 });
  });

  test('Partie ohne Züge: keine erfundene Bewertung', async ({ page }) => {
    await helper.startGame('classic');

    await page.waitForFunction(
      () =>
        (window as unknown as { app?: { gameController?: unknown } }).app?.gameController != null,
      { timeout: 10000 }
    );
    await page.evaluate(() => {
      const app = (
        window as unknown as { app: { gameController: { resign: (c: string) => void } } }
      ).app;
      app.gameController.resign('white');
    });
    await expect(page.locator('#postgame-analysis-btn')).toBeVisible({ timeout: 10000 });

    await page.locator('#postgame-analysis-btn').click();

    // No moves were played, so there is nothing to rate.
    await expect(page.locator('#game-over-stats')).toContainText('keine Züge');
  });

  test('Fehler aus der Partie wird zur Aufgabe und lässt sich lösen', async ({ page }) => {
    test.setTimeout(60_000);
    // Sonst liegt die Patzer-Warnung des Mentors über dem Analyse-Knopf.
    await page.evaluate(() => localStorage.setItem('ki_mentor_level', 'OFF'));
    await helper.startGame('classic');
    await page.waitForFunction(
      () => (window as unknown as { app?: { gameController?: unknown } }).app?.gameController
    );

    // Weiß kann die Dame auf h8 schlagen und zieht stattdessen den König.
    await page.evaluate(async () => {
      /* eslint-disable @typescript-eslint/no-explicit-any */
      const { app, game } = window as any;
      const put = (r: number, c: number, type: string, color: string) => {
        game.board[r][c] = { type, color, hasMoved: true };
      };
      game.board = Array.from({ length: 9 }, () => Array(9).fill(null));
      put(8, 4, 'k', 'white');
      put(8, 7, 'r', 'white');
      put(6, 0, 'p', 'white');
      put(0, 0, 'k', 'black');
      put(1, 7, 'q', 'black');
      put(2, 0, 'p', 'black');
      game.isAI = false;
      await game.executeMove({ r: 8, c: 4 }, { r: 8, c: 3 });
      game.isAI = true;
      app.gameController.resign('white');
    });

    await page.locator('#postgame-analysis-btn').click();
    const modal = page.locator('#game-over-overlay');
    await expect(modal.locator('.analysis-summary')).toContainText('Patzer', { timeout: 30_000 });
    await expect(modal.locator('.analysis-summary')).toContainText('0%');
    await modal.getByRole('button', { name: 'Fehler üben (1)' }).click();

    const status = page.locator('#puzzle-status');
    const cell = (r: number, c: number) => page.locator(`.cell[data-r="${r}"][data-c="${c}"]`);
    await expect(page.locator('#puzzle-description')).toContainText('e1–d1');
    // Die Diagramme der letzten Partie verdeckten sonst auf dem Handy das Brett.
    await expect(page.locator('#game-over-overlay')).toBeHidden();
    await expect(page.locator('#move-heatmap-panel')).toBeHidden();
    await expect(page.locator('#material-graph-container')).toBeHidden();

    // Derselbe Zug wie in der Partie zählt nicht.
    await cell(8, 4).click();
    await cell(8, 3).click();
    await expect(status).toHaveClass(/error/);
    await expect(cell(8, 4)).toHaveAttribute('data-piece', 'k');

    await cell(8, 7).click();
    await cell(1, 7).click();
    await expect(status).toHaveClass(/success/);
    await expect(status).toContainText('Das gewinnt die Dame.');
    await expect(cell(1, 7)).toHaveAttribute('data-color', 'white');

    // Die Aufgabe bleibt nach dem Neuladen im Puzzle-Menü.
    await page.reload();
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.locator('.gamemode-card[data-mode="puzzle"]').click();
    await expect(page.locator('#own-mistakes')).toContainText('0 heute fällig, 1 insgesamt');
    await page.locator('#own-mistakes-start').click();
    await expect(page.locator('#puzzle-title')).toHaveText('Dein Fehler, deine Aufgabe');
  });
});
