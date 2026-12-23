import { test, expect, type Page } from '@playwright/test';

/**
 * Tipps mit der Suchtiefe echter Nutzer. In automatisierten Browsern
 * (`navigator.webdriver`) sucht der Tutor nur kurz und zeigt notfalls
 * Platzhalter; das hat Zeitüberschreitungen in allen anderen Specs verdeckt.
 */
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
    const counter = window as unknown as { __searches: number };
    counter.__searches = 0;
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (
      this: Worker,
      message: { type?: string; id?: unknown }
    ) {
      // Die Zugprüfung des Tutors sucht nach jedem Zug selbst und zählt hier nicht.
      const isMoveCheck = String(message?.id).startsWith('review-');
      if (message?.type === 'getTopMoves' && !isMoveCheck) counter.__searches++;
      return original.call(this, message);
    };
  });
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await page.locator('.gamemode-card[data-mode="classic"]').click();
  await page.locator('#modal-actions .btn-primary').click();
  await expect(page.locator('#status-display')).toContainText('Weiß am Zug');
});

const searches = (page: Page) =>
  page.evaluate(() => (window as unknown as { __searches: number }).__searches);

test('Taste H sucht einmal und zeigt Tipps', async ({ page }) => {
  const warnings: string[] = [];
  page.on('console', m => /timed out|empty array/.test(m.text()) && warnings.push(m.text()));
  await page.keyboard.press('h');
  await expect(page.locator('#tutor-overlay')).toContainText('Bester Zug', { timeout: 12000 });
  expect(await searches(page)).toBe(1);
  expect(warnings).toEqual([]);
});

test('ein Tipp für eine alte Stellung erscheint nicht mehr', async ({ page }) => {
  // In einem Rutsch, damit die Suche beim Zug sicher noch läuft.
  await page.evaluate(() => {
    const click = (r: number, c: number) =>
      document.querySelector<HTMLElement>(`.cell[data-r="${r}"][data-c="${c}"]`)!.click();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true }));
    click(7, 4);
    click(5, 4);
  });
  await expect(page.locator('.cell[data-r="5"][data-c="4"]')).toHaveAttribute('data-piece', 'p');
  expect(await searches(page)).toBe(1);
  await page.waitForTimeout(3000);
  await expect(page.locator('#tutor-overlay:not(.hidden)')).toHaveCount(0);
});

for (const [key, id] of [
  ['b', 'best-move-btn'],
  ['t', 'threats-btn'],
  ['o', 'opportunities-btn'],
] as const) {
  test(`Taste ${key.toUpperCase()} schaltet ein und beim zweiten Druck aus`, async ({ page }) => {
    const button = page.locator(`#${id}`);
    await page.keyboard.press(key);
    await expect(button).toHaveClass(/active/);
    await page.keyboard.press(key);
    await expect(button).not.toHaveClass(/active/);
  });
}
