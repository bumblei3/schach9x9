import { test, expect, type Page } from '@playwright/test';

/**
 * Bedienung mit dem Finger. `tap()` schickt echte Touch-Ereignisse; `click()`
 * ist auch mit hasTouch eine Maus und hat die Fehler hier jahrelang verdeckt:
 * Antippen wählte keine Figur aus, und eine unsichtbare Abdeckung fing jedes
 * Tippen in Shop und „Mehr“-Menü ab.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const cell = (page: Page, r: number, c: number) =>
  page.locator(`.cell[data-r="${r}"][data-c="${c}"]`);

async function startMode(page: Page, mode: string) {
  const card = page.locator(`.gamemode-card[data-mode="${mode}"]`);
  if (!(await card.isVisible())) await page.locator('#toggle-more-modes').tap();
  await card.tap();
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
});

test('Figur antippen, Ziel antippen: der Zug wird ausgeführt', async ({ page }) => {
  await startMode(page, 'classic');
  await page.locator('#modal-actions .btn-primary').tap();

  await cell(page, 8, 3).tap();
  await expect(page.locator('#piece-hint')).toContainText('Erzbischof');

  await cell(page, 7, 4).tap();
  await expect(cell(page, 5, 4)).toHaveClass(/valid-move/);
  await cell(page, 5, 4).tap();
  await expect(cell(page, 5, 4)).toHaveAttribute('data-piece', 'p');
  await expect(cell(page, 7, 4)).not.toHaveAttribute('data-piece', 'p');
});

test('„Mehr“-Menü ist antippbar und schließt über die Abdunklung', async ({ page }) => {
  await startMode(page, 'classic');
  await page.locator('#modal-actions .btn-primary').tap();
  const menu = page.locator('#action-overflow-menu');

  await page.locator('#action-more-btn').tap();
  await expect(menu).toBeVisible();
  await page.touchscreen.tap(195, 200);
  await expect(menu).toBeHidden();

  await page.locator('#action-more-btn').tap();
  await page.locator('#info-toggle-btn').tap({ trial: true });
  await page.locator('#threats-btn').tap({ trial: true });
});

test('Aufstellen: König setzen, Figur kaufen und aufs Brett stellen', async ({ page }) => {
  await startMode(page, 'setup');
  await cell(page, 7, 4).tap();
  await expect(page.locator('.cell[data-piece="k"][data-color="white"]')).toHaveCount(1);
  // Erst setzt die KI ihren König, dann beginnt der Einkauf.
  await page.waitForFunction(
    () => (window as unknown as { game?: { phase?: string } }).game?.phase === 'SETUP_WHITE_PIECES'
  );

  await page.locator('.shop-item[data-piece="r"]').tap();
  await cell(page, 8, 3).tap();
  await expect(cell(page, 8, 3)).toHaveAttribute('data-piece', 'r');
  await expect(page.locator('#points-display')).toHaveText('20');
});

test('Puzzle-Liste zeigt ganze Karten', async ({ page }) => {
  await startMode(page, 'puzzle');
  const cards = page.locator('.puzzle-card');
  await expect(cards.first()).toBeVisible();
  const cut = await cards.evaluateAll(
    els => els.filter(e => e.scrollHeight > e.clientHeight + 1).length
  );
  expect(cut).toBe(0);
  await cards.first().tap();
  await expect(page.locator('#puzzle-overlay')).toBeVisible();
});

test('Einstellungen stehen nur im Einstellungs-Tab', async ({ page }) => {
  await expect(page.locator('#clock-toggle')).toBeHidden();
  await expect(page.locator('#difficulty-select')).toBeHidden();
  await page.locator('.menu-tab-btn[data-tab="credits"]').tap();
  await expect(page.locator('#view-credits')).toBeVisible();
  await expect(page.locator('#difficulty-select')).toBeHidden();
  await page.locator('.menu-tab-btn[data-tab="settings"]').tap();
  await expect(page.locator('#difficulty-select')).toBeVisible();
});

test('„Bester Zug“ verdeckt das offene „Mehr“-Menü nicht', async ({ page }) => {
  await startMode(page, 'classic');
  await page.locator('#modal-actions .btn-primary').tap();
  await cell(page, 7, 4).tap();
  await cell(page, 5, 4).tap();
  const feedback = page.locator('.tutor-feedback');
  await expect(feedback).toBeVisible();
  await page.locator('#action-more-btn').tap();
  await expect(page.locator('#action-overflow-menu')).toBeVisible();
  // Nicht toBeHidden(): Die Meldung verschwindet nach einigen Sekunden ohnehin.
  const visibility = await feedback.evaluate(el => getComputedStyle(el).visibility);
  expect(visibility).toBe('hidden');
});

for (const size of [
  { width: 320, height: 500 },
  { width: 360, height: 560 },
  { width: 390, height: 664 },
]) {
  test(`Niedriges Handy ${size.width}×${size.height}: Zugbewertung verdeckt das Brett nicht`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await startMode(page, 'classic');
    await page.locator('#modal-actions .btn-primary').tap();
    await cell(page, 7, 4).tap();
    await cell(page, 5, 4).tap();
    const feedback = page.locator('.tutor-feedback');
    await expect(feedback).toBeVisible();
    // Längster Fall: grober Fehler mit besserem Zug
    await feedback.evaluate(el => {
      el.querySelector('.tutor-feedback-body')!.textContent =
        'Der Kanzler auf e4 kann geschlagen werden und ist ungedeckt';
      el.insertAdjacentHTML(
        'beforeend',
        '<div class="tutor-feedback-better">Besser war: b1→c3</div>'
      );
    });
    await expect
      .poll(async () => {
        const box = (await feedback.boundingBox())!;
        const board = (await page.locator('#board').boundingBox())!;
        return box.y + box.height <= board.y || box.y >= board.y + board.height;
      })
      .toBe(true);
    expect(await feedback.evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
  });
}

test('Kampagne: × steht auf dem Handy oben rechts neben dem Titel', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 });
  await page.locator('#campaign-start-btn').tap();
  const close = page.locator('#campaign-close-btn');
  await expect(close).toBeVisible();
  const x = (await close.boundingBox())!;
  const army = (await page.locator('#campaign-army-toggle').boundingBox())!;
  expect(x.y + x.height).toBeLessThanOrEqual(army.y);
  expect(x.x).toBeGreaterThan(260);
  await close.tap();
  await expect(page.locator('#campaign-overlay')).toBeHidden();
});

for (const size of [
  { width: 320, height: 500 },
  { width: 360, height: 560 },
  { width: 390, height: 664 },
  { width: 430, height: 765 },
]) {
  test(`Handy ${size.width}×${size.height}: Der Puzzle-Kasten verdeckt das Brett nicht`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await startMode(page, 'daily-puzzle');
    const panel = page.locator('#puzzle-overlay');
    await expect(panel).toBeVisible();
    // Erst nach dem Einblenden messen, sonst steht der Kasten noch zu tief.
    await panel.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    const boardIsFree = () =>
      expect
        .poll(async () => {
          const board = (await page.locator('#board').boundingBox())!;
          return board.y + board.height <= (await panel.boundingBox())!.y;
        })
        .toBe(true);
    await page.locator('#puzzle-description').evaluate(el => {
      el.textContent =
        'Both sides have made only two moves. Where does the archbishop already deliver mate?';
    });
    await boardIsFree();
    // Gelöst: ein Knopf mehr
    await page.locator('#puzzle-next-btn').evaluate(el => el.classList.remove('hidden'));
    await boardIsFree();
    await expect(page.locator('#puzzle-exit-btn')).toBeInViewport({ ratio: 1 });
  });
}

test('Spielende: Die Zugbewertung liegt nicht über dem Fenster', async ({ page }) => {
  await startMode(page, 'classic');
  await page.locator('#modal-actions .btn-primary').tap();
  await cell(page, 7, 4).tap();
  await cell(page, 5, 4).tap();
  const feedback = page.locator('.tutor-feedback');
  await expect(feedback).toBeVisible();
  await page.evaluate(() => (window as any).app.gameController.resign('white'));
  await expect(page.locator('#game-over-overlay')).toBeVisible();
  expect(await feedback.evaluate(el => getComputedStyle(el).visibility)).toBe('hidden');
});

for (const next of ['classic', 'campaign']) {
  test(`Puzzle über das Menü verlassen: ${next} startet ohne Puzzle-Kasten`, async ({ page }) => {
    await startMode(page, 'daily-puzzle');
    await expect(page.locator('#puzzle-overlay')).toBeVisible();
    await page.locator('#menu-btn').tap();
    if (next === 'classic') {
      await startMode(page, 'classic');
      await page.locator('#modal-actions .btn-primary').tap();
    } else {
      await page.locator('#campaign-start-btn').tap();
      await page.locator('.campaign-level-card').first().tap();
      await page.getByRole('button', { name: 'Mission starten' }).tap();
    }
    await expect(page.locator('#puzzle-overlay')).toBeHidden();
    await expect(page.locator('.player-info.opponent')).toBeVisible();
    await expect(page.locator('#action-more-btn')).toBeVisible();
  });
}

test('Zwei Puzzles nacheinander: Der Kasten ist beim zweiten wieder da', async ({ page }) => {
  await startMode(page, 'daily-puzzle');
  await expect(page.locator('#puzzle-overlay')).toBeVisible();
  await page.locator('#menu-btn').tap();
  await startMode(page, 'daily-puzzle');
  await expect(page.locator('#puzzle-overlay')).toBeVisible();
});
