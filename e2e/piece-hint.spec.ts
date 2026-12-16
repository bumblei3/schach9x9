import { test, expect } from '@playwright/test';

/** Angetippte 9×9-Figuren erklären ihre Zugweise, ohne das Brett zu verdecken. */
const VIEWPORTS = [
  { name: 'Handy', width: 390, height: 844 },
  { name: 'kleines Handy', width: 320, height: 640 },
  { name: 'Handy quer', width: 844, height: 390 },
  { name: 'Desktop', width: 1280, height: 720 },
];

for (const { name, width, height } of VIEWPORTS) {
  test(`Figuren-Erklärung (${name}, ${width}×${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?disable-sw');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.locator('.gamemode-card[data-mode="classic"]').click();
    await page.locator('#modal-actions .btn-primary').click();
    await expect(page.locator('#main-menu')).not.toHaveClass(/active/);

    const hint = page.locator('#piece-hint');
    const board = page.locator('#board');
    const cell = (r: number, c: number) => page.locator(`.cell[data-r="${r}"][data-c="${c}"]`);
    await expect(hint).toBeHidden();
    // Der Bewertungsbalken kommt nach dem Start dazu und das Brett fährt ein:
    // erst messen, wenn es steht.
    await expect(page.locator('#evaluation-bar-wrapper')).toBeVisible();
    await expect(async () => {
      const first = await board.boundingBox();
      await page.waitForTimeout(250);
      expect(await board.boundingBox()).toEqual(first);
    }).toPass();
    const before = (await board.boundingBox())!;

    // Eigener Erzbischof, gegnerischer Kanzler
    await cell(8, 3).click();
    await expect(hint).toHaveText('Erzbischof: zieht wie Läufer oder Springer');
    await cell(0, 5).click();
    await expect(hint).toHaveText('Kanzler: zieht wie Turm oder Springer');

    const after = (await board.boundingBox())!;
    expect(after).toEqual(before);
    const box = (await hint.boundingBox())!;
    const besideOrBelow = box.y >= after.y + after.height || box.x >= after.x + after.width;
    expect(besideOrBelow, 'Hinweis liegt auf dem Brett').toBe(true);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);

    // Bauer: kein Text
    await cell(7, 4).click();
    await expect(hint).toBeHidden();
  });
}
