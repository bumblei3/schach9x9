import { test, expect } from '@playwright/test';

/** Die Beschriftung muss in jedem Dialogknopf Platz haben, auf jedem Gerät. */
for (const [name, width, height] of [
  ['Desktop', 1920, 1080],
  ['Laptop', 1366, 650],
  ['Tablet', 820, 1180],
  ['Handy', 390, 844],
  ['kleines Handy', 360, 560],
  ['Handy quer', 844, 390],
] as const) {
  for (const locale of ['de', 'en']) {
    test(`Startdialog „Klassisch 9×9“ ist lesbar: ${name}, ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(l => localStorage.setItem('chess_locale', l), locale);
      await page.goto('/?disable-sw');
      await page.waitForFunction(() => document.body.classList.contains('app-ready'));
      await page.locator('.gamemode-card[data-mode="classic"]').click();

      const buttons = page.locator('#modal-actions button');
      await expect(buttons).toHaveCount(3);
      const broken = await buttons.evaluateAll(els =>
        els
          .filter(el => {
            const range = document.createRange();
            range.selectNodeContents(el);
            const text = range.getBoundingClientRect();
            const box = el.getBoundingClientRect();
            const fits = text.left >= box.left && text.right <= box.right;
            const oneLine = range.getClientRects().length === 1;
            const onScreen = box.top >= 0 && box.bottom <= innerHeight;
            return !(fits && oneLine && onScreen);
          })
          .map(el => el.textContent)
      );
      expect(broken).toEqual([]);
    });
  }
}
