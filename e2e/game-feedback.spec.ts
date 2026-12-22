import { test, expect } from '@playwright/test';

// Playtest-Rückmeldung im Spielende-Fenster (Issue #225): ein Stern speichert
// sofort, der Text hängt sich an, und die Daten überleben ein Neuladen.
test.describe('Game-over feedback', () => {
  test('rating and note are stored on the device and can be copied', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/?disable-sw');
    await page.waitForSelector('#board');
    await page.evaluate(() => localStorage.removeItem('schach9x9_playtest_feedback'));

    await page.locator('[data-mode="classic"]').click();
    await page.waitForSelector('#modal-actions');
    await page.locator('#modal-actions').getByRole('button', { name: 'Sofort spielen' }).click();
    await page.waitForFunction(
      () => (window as any).app?.gameController && (window as any).game?.phase === 'PLAY'
    );

    await page.evaluate(() => (window as any).app.gameController.resign('white'));
    await expect(page.locator('#game-over-overlay')).toBeVisible({ timeout: 10000 });

    const card = page.locator('#game-feedback');
    await expect(card).toBeVisible();
    await card.locator('summary').click();
    await expect(page.locator('#game-feedback-copy')).toBeHidden();

    await card.locator('label', { hasText: '4 Sterne' }).click();
    await page.locator('#game-feedback-note').fill('Shop war unklar');
    await expect(page.locator('#game-feedback-status')).toContainText('Gespeichert');

    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('schach9x9_playtest_feedback') || '[]')
    );
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({
      rating: 4,
      note: 'Shop war unklar',
      result: 'loss',
      mode: 'classic',
    });

    await page.locator('#game-feedback-copy').click();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toContain('★★★★☆');
    expect(clip).toContain('Shop war unklar');

    await page.reload();
    await page.waitForSelector('#board');
    const afterReload = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('schach9x9_playtest_feedback') || '[]')
    );
    expect(afterReload).toHaveLength(1);
  });
});
