import { test, expect } from '@playwright/test';

test('Bestenliste liegt über dem Hauptmenü und lässt sich schließen', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('schach9x9_tutorial_seen', '1');
    localStorage.setItem(
      'schach9x9_leaderboard',
      JSON.stringify([{ result: 'win', moveCount: 31, difficulty: 'hard', date: '2026-12-20' }])
    );
  });
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));

  await page.locator('#leaderboard-btn').click();
  await expect(page.locator('#leaderboard-list')).toContainText('31 Züge — Schwer');

  // Echter Klick: schlägt fehl, wenn das Menü darüber liegt.
  await page.locator('#leaderboard-close-btn').click({ timeout: 5000 });
  await expect(page.locator('#leaderboard-overlay')).toHaveClass(/hidden/);
  await expect(page.locator('#main-menu')).toHaveClass(/active/);
});
