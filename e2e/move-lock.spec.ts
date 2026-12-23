import { expect, test } from '@playwright/test';

/** Während der Tutor nach dem Zug noch rechnet, ist weiter derselbe Spieler am Zug. */
test('schnelle Klicks und „Rückgängig“ stören den laufenden Zug nicht', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ki_mentor_level', 'OFF'));
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.evaluate(() => (window as any).app.init(0, 'classic'));
  await page.waitForFunction(() => (window as any).game?.phase === 'PLAY');

  const colors = await page.evaluate(async () => {
    const game = (window as any).game;
    const tutor = game.tutorController;
    const original = tutor.checkBlunder.bind(tutor);
    tutor.checkBlunder = async (move: unknown) => {
      await new Promise(resolve => setTimeout(resolve, 500));
      return original(move);
    };
    const click = (r: number, c: number) =>
      document.querySelector<HTMLElement>(`#board .cell[data-r="${r}"][data-c="${c}"]`)!.click();
    click(7, 4);
    click(5, 4);
    for (let i = 0; i < 8; i++) {
      await new Promise(resolve => setTimeout(resolve, 100));
      if (game.turn !== 'white') break;
      click(7, 0);
      click(6, 0);
      document.getElementById('undo-btn')!.click();
    }
    return game.moveHistory.map((m: any) => m.piece.color);
  });
  expect(colors[0]).toBe('white');
  expect(colors.filter((c: string) => c === 'white')).toHaveLength(1);
});
