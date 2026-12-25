import { expect, test } from '@playwright/test';

/** Während der Tutor nach dem Zug noch rechnet, ist weiter derselbe Spieler am Zug. */
test('schnelle Klicks stören den laufenden Zug nicht', async ({ page }) => {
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
    }
    return game.moveHistory.map((m: any) => m.piece.color);
  });
  expect(colors[0]).toBe('white');
  expect(colors.filter((c: string) => c === 'white')).toHaveLength(1);
});

test('„Rückgängig“ während der Tutor rechnet wird danach ausgeführt', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('ki_mentor_level', 'OFF'));
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.evaluate(() => (window as any).app.init(0, 'classic'));
  await page.waitForFunction(() => (window as any).game?.phase === 'PLAY');

  const during = await page.evaluate(async () => {
    const game = (window as any).game;
    const tutor = game.tutorController;
    const original = tutor.checkBlunder.bind(tutor);
    let started = (): void => {};
    const checking = new Promise<void>(resolve => (started = resolve));
    tutor.checkBlunder = async (move: unknown) => {
      started();
      await new Promise(resolve => setTimeout(resolve, 800));
      return original(move);
    };
    const click = (r: number, c: number) =>
      document.querySelector<HTMLElement>(`#board .cell[data-r="${r}"][data-c="${c}"]`)!.click();
    click(7, 4);
    click(5, 4);
    await checking;
    for (let i = 0; i < 3; i++) document.getElementById('undo-btn')!.click();
    return game.moveHistory.length;
  });
  expect(during).toBe(1);

  const pawn = page.locator('#board .cell[data-r="7"][data-c="4"]');
  await expect(pawn).toHaveAttribute('data-piece', 'p');
  // Auch die KI darf auf den zurückgenommenen Zug nicht mehr antworten.
  await page.waitForTimeout(2500);
  const after = await page.evaluate(() => {
    const game = (window as any).game;
    return { moves: game.moveHistory.length, turn: game.turn };
  });
  expect(after).toEqual({ moves: 0, turn: 'white' });
});

for (const delay of [300, 1100]) {
  test(`zurückgenommen nach ${delay} ms: der Computer antwortet nur auf den neuen Zug`, async ({
    page,
  }) => {
    await page.addInitScript(() => localStorage.setItem('ki_mentor_level', 'OFF'));
    await page.goto('/?disable-sw');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.evaluate(() => (window as any).app.init(0, 'classic'));
    await page.waitForFunction(() => (window as any).game?.phase === 'PLAY');
    const play = (from: number[], to: number[]) =>
      page.evaluate(
        squares => {
          for (const [r, c] of squares)
            document
              .querySelector<HTMLElement>(`#board .cell[data-r="${r}"][data-c="${c}"]`)!
              .click();
        },
        [from, to]
      );

    await play([7, 4], [5, 4]);
    await page.waitForFunction(() => (window as any).game.turn === 'black');
    await page.waitForTimeout(delay);
    await page.evaluate(() => document.getElementById('undo-btn')!.click());
    await page.waitForFunction(() => (window as any).game.moveHistory.length === 0);
    await play([7, 3], [6, 3]);
    await page.waitForFunction(() => (window as any).game.moveHistory.length === 2, null, {
      timeout: 20000,
    });
    await page.waitForTimeout(1500);
    const moves = await page.evaluate(() =>
      (window as any).game.moveHistory.map((m: any) => `${m.piece.color} ${m.from.r}${m.from.c}`)
    );
    expect(moves).toHaveLength(2);
    expect(moves[0]).toBe('white 73');
    expect(moves[1]).toMatch(/^black/);
  });
}

for (const action of ['neue Partie', 'Aufgeben'] as const) {
  test(`${action} direkt nach dem Zug: der Computer zieht nicht mehr`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('ki_mentor_level', 'OFF'));
    await page.goto('/?disable-sw');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.evaluate(() => (window as any).app.init(0, 'classic'));
    await page.waitForFunction(() => (window as any).game?.phase === 'PLAY');
    await page.evaluate(() => {
      for (const [r, c] of [
        [7, 4],
        [5, 4],
      ])
        document.querySelector<HTMLElement>(`#board .cell[data-r="${r}"][data-c="${c}"]`)!.click();
    });
    await page.waitForFunction(() => (window as any).game.turn === 'black');
    await page.evaluate(name => {
      const { app, game } = window as any;
      if (name === 'Aufgeben') game.gameController.resign('white');
      else app.init(0, 'classic');
    }, action);
    await page.waitForTimeout(3500);
    const moves = await page.evaluate(() => (window as any).game.moveHistory.length);
    expect(moves).toBe(action === 'Aufgeben' ? 1 : 0);
  });
}

test('neue Partie während der Computer gerade zieht: sein Zug bleibt in der alten', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('ki_mentor_level', 'OFF');
    localStorage.setItem('disable_animations', 'false');
  });
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.evaluate(() => (window as any).app.init(0, 'classic'));
  await page.waitForFunction(() => (window as any).game?.phase === 'PLAY');
  await page.evaluate(async () => {
    const { app, game } = window as any;
    for (const [r, c] of [
      [7, 4],
      [5, 4],
    ])
      document.querySelector<HTMLElement>(`#board .cell[data-r="${r}"][data-c="${c}"]`)!.click();
    while (game.turn !== 'black' || !game.isAnimating)
      await new Promise(resolve => setTimeout(resolve, 5));
    await app.init(0, 'classic');
  });
  await page.waitForTimeout(3000);
  const state = await page.evaluate(() => {
    const { game } = window as any;
    const cells = [...document.querySelectorAll<HTMLElement>('#board .cell')];
    return {
      moves: game.moveHistory.length,
      drawn: cells.every(
        cell =>
          (cell.dataset.piece ?? '') ===
          (game.board[Number(cell.dataset.r)][Number(cell.dataset.c)]?.type ?? '')
      ),
      thinking: !document.getElementById('spinner-overlay')!.classList.contains('hidden'),
    };
  });
  expect(state).toEqual({ moves: 0, drawn: true, thinking: false });
});
