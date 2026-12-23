import { expect, test, type Page } from '@playwright/test';

/** Während der Computer aufbaut, darf der Spieler die Phase nicht beenden. */

const start = async (page: Page, mode: string): Promise<void> => {
  await page.addInitScript(() => localStorage.setItem('ki_mentor_level', 'OFF'));
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.evaluate(m => (window as any).app.init(15, m), mode);
};
const phase = (page: Page): Promise<string> => page.evaluate(() => (window as any).game.phase);
/** „Fertig“ und bei übrigen Punkten „Weiter“. */
const finish = (page: Page): Promise<void> =>
  page.evaluate(() => {
    document.getElementById('finish-setup-btn')!.click();
    const buttons = document.querySelectorAll<HTMLElement>(
      '#generic-modal:not(.hidden) #modal-actions button'
    );
    buttons[buttons.length - 1]?.click();
  });
const blackPieces = (page: Page): Promise<string> =>
  page.evaluate(() =>
    (window as any).game.board
      .flat()
      .filter((p: any) => p?.color === 'black')
      .map((p: any) => p.type)
      .sort()
      .join('')
  );

test('ungeduldiges „Fertig“ startet die Partie nicht vor dem Einkauf des Computers', async ({
  page,
}) => {
  await start(page, 'setup');
  await page.waitForFunction(() => (window as any).game?.phase === 'SETUP_WHITE_KING');
  await page.evaluate(() =>
    document.querySelector<HTMLElement>('#board .cell[data-r="7"][data-c="4"]')!.click()
  );
  await page.waitForFunction(() => (window as any).game.phase === 'SETUP_WHITE_PIECES');
  await finish(page);
  expect(await phase(page)).toBe('SETUP_WHITE_UPGRADES');
  await finish(page);
  expect(await phase(page)).toBe('SETUP_BLACK_PIECES');
  for (let i = 0; i < 3; i++) await finish(page);
  expect(await phase(page)).toBe('SETUP_BLACK_PIECES');

  await page.waitForFunction(() => (window as any).game.phase === 'PLAY');
  const army = await blackPieces(page);
  expect(army.length).toBeGreaterThan(1);
  await page.waitForTimeout(1500);
  expect(await blackPieces(page)).toBe(army);
});

test('8×8 mit Upgrades: auch der Computer verbessert seine Figuren', async ({ page }) => {
  await start(page, 'upgrade8x8');
  await page.waitForFunction(() => (window as any).game?.phase === 'SETUP_WHITE_UPGRADES');
  const before = await blackPieces(page);
  await finish(page);
  await page.waitForFunction(() => (window as any).game.phase === 'PLAY');
  expect(await blackPieces(page)).not.toBe(before);
});

test('neue Partie während der Computer aufbaut: er baut dort nicht weiter', async ({ page }) => {
  await start(page, 'upgrade');
  await page.waitForFunction(() => (window as any).game?.phase === 'SETUP_WHITE_UPGRADES');
  await finish(page);
  expect(await phase(page)).toBe('SETUP_BLACK_UPGRADES');
  await page.evaluate(() => (window as any).app.init(15, 'upgrade'));
  const before = await blackPieces(page);
  await page.waitForTimeout(1800);
  expect(await phase(page)).toBe('SETUP_WHITE_UPGRADES');
  expect(await blackPieces(page)).toBe(before);
});
