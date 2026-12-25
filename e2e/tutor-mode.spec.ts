import { test, expect } from '@playwright/test';
import { E2EHelper } from './helpers/E2EHelper.js';

/**
 * Tutor-Modus („Rate den Zug!").
 *
 * `MoveAnalyzer` wertet `game.tutorMode === 'guess_the_move'` aus, aber der
 * Einstellungs-Eintrag fehlte im Markup — der Modus war nur über Tests
 * erreichbar. Gleiches Muster wie KI-Mentor/Schwierigkeit: Wahl speichern,
 * anwenden, in `initGame` übernehmen.
 */

test.describe('Tutor-Modus', () => {
  let helper: E2EHelper;

  test.beforeEach(async ({ page }) => {
    helper = new E2EHelper(page);
    await helper.goto();
  });

  test('Rate den Zug! ist wählbar und wird beim Start übernommen', async ({ page }) => {
    // Die Wahl steht im Hauptmenü, nicht mitten im Spiel.
    await page.locator('.menu-tab-btn[data-tab="settings"]').click();
    const select = page.locator('#tutor-mode-select');
    await expect(select).toBeVisible();
    await expect(select).toHaveValue('');

    await select.selectOption('guess_the_move');
    await expect(select).toHaveValue('guess_the_move');

    await page.locator('.menu-tab-btn[data-tab="play"]').click();
    await helper.startGame('classic');
    await page.waitForFunction(() => !!(window as any).app?.game, { timeout: 15000 });

    // `initGame` hat den gespeicherten Wert übernommen.
    await expect(
      page.evaluate(() => (window as any).app.game.tutorMode === 'guess_the_move')
    ).resolves.toBe(true);

    // …die Wahl übersteht einen Reload (Select steht aus dem Speicher) …
    await page.reload();
    await page.waitForFunction(() => document.body.classList.contains('app-ready'), {
      timeout: 20000,
    });
    await page.locator('.menu-tab-btn[data-tab="settings"]').click();
    await expect(page.locator('#tutor-mode-select')).toHaveValue('guess_the_move');
    await expect(page.evaluate(() => localStorage.getItem('chess_tutor_mode'))).resolves.toBe(
      'guess_the_move'
    );

    // … und nach einem erneuten Start greift der Modus wieder.
    await page.locator('.menu-tab-btn[data-tab="play"]').click();
    await helper.startGame('classic');
    await page.waitForFunction(() => !!(window as any).app?.game, { timeout: 15000 });
    await expect(
      page.evaluate(() => (window as any).app.game.tutorMode === 'guess_the_move')
    ).resolves.toBe(true);
  });

  // Aufbau [Reihe, Spalte, Figur, Farbe, schon gezogen], danach der eigene Zug.
  const kings = [
    [7, 4, 'k', 'white', false],
    [0, 4, 'k', 'black', true],
  ];
  for (const [name, pieces, from, to, promotion] of [
    ['Rochade', [...kings, [7, 7, 'r', 'white', false]], [7, 4], [7, 6], ''],
    [
      'En passant',
      [...kings, [3, 0, 'p', 'white', true], [3, 1, 'p', 'black', true]],
      [3, 0],
      [2, 1],
      '',
    ],
    ['Umwandlung', [...kings, [1, 0, 'p', 'white', true]], [1, 0], [0, 0], 'n'],
  ] as const) {
    test(`Rate den Zug! zählt auch: ${name}`, async ({ page }) => {
      await page.evaluate(() => (window as any).app.init(0, 'standard8x8'));
      await page.waitForFunction(() => (window as any).game?.phase === 'PLAY');
      const result = await page.evaluate(
        async ([pieces, from, to, promotion]) => {
          const game = (window as any).game;
          game.tutorMode = 'guess_the_move';
          game.isAI = false;
          for (const row of game.board) row.fill(null);
          for (const [r, c, type, color, hasMoved] of pieces as any[])
            game.board[r][c] = { type, color, hasMoved };
          game.lastMove = {
            from: { r: 1, c: 1 },
            to: { r: 3, c: 1 },
            piece: { type: 'p', color: 'black' },
            isDoublePawnPush: game.board[3][1] !== null,
          };
          const square = ([r, c]: any) => ({ r, c });
          await game.moveController.executeMove(
            square(from),
            square(to),
            false,
            promotion || undefined
          );
          const [r, c] = to as any;
          return { type: game.board[r][c]?.type, total: game.guesses?.total };
        },
        [pieces, from, to, promotion] as any
      );
      expect(result.total).toBe(1);
      if (promotion) expect(result.type).toBe(promotion);
    });
  }

  test('warnt vor dem erstickten Matt durch den Erzbischof (9×9)', async ({ page }) => {
    await page.evaluate(() => (window as any).app.init(0, 'classic'));
    await page.waitForFunction(() => (window as any).game?.phase === 'PLAY');
    await page.evaluate(() => {
      const game = (window as any).game;
      const step = (from: number[], to: number[]) => {
        game.board[to[0]][to[1]] = { ...game.board[from[0]][from[1]], hasMoved: true };
        game.board[from[0]][from[1]] = null;
      };
      step([8, 3], [3, 5]); // Erzbischof d1–f6, es droht g8 matt
      Object.assign(game, { isAI: false, turn: 'black', kiMentorEnabled: true });
      (document.querySelector('.cell[data-r="1"][data-c="0"]') as HTMLElement).click();
      (document.querySelector('.cell[data-r="2"][data-c="0"]') as HTMLElement).click();
    });
    await expect(page.locator('#modal-message')).toContainText('Darauf setzt f6–g8 dich matt.');
  });
});
