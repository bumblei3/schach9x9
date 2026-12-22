import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';

async function open(page: Page) {
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
}

test.describe('Einstellungen im Hauptmenü', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('schach9x9_tutorial_seen', '1'));
    await page.goto('/?disable-sw');
    await open(page);
  });

  test('jede Auswahl und jeder Schalter überlebt das Neuladen', async ({ page }) => {
    const read = () =>
      page.evaluate(() =>
        [
          ...document.querySelectorAll<HTMLSelectElement | HTMLInputElement>(
            '#view-settings select, #view-settings input'
          ),
        ].map(e => `${e.id}=${e.type === 'checkbox' ? (e as HTMLInputElement).checked : e.value}`)
      );
    const before = await read();
    await page.evaluate(() => {
      for (const e of document.querySelectorAll<HTMLSelectElement>('#view-settings select')) {
        if (e.id === 'language-select') continue; // lädt die Texte neu, eigener Test
        e.selectedIndex = (e.selectedIndex + 1) % e.options.length;
        e.dispatchEvent(new Event('change', { bubbles: true }));
      }
      document
        .querySelectorAll<HTMLInputElement>('#view-settings input[type=checkbox]')
        .forEach(e => e.click());
    });
    const changed = await read();
    expect(changed.filter((v, i) => v === before[i]).map(v => v.split('=')[0])).toEqual([
      'language-select',
      'volume-slider',
    ]);

    await page.reload();
    await open(page);
    expect(await read()).toEqual(changed);
  });

  test('Brett-Design gilt auch in der Partie danach', async ({ page }) => {
    await page.locator('[data-tab="settings"]').click();
    await page.locator('#theme-select').selectOption('green');
    await page.evaluate(() =>
      (window as unknown as { app: { init: (p: number, m: string) => void } }).app.init(
        0,
        'classic'
      )
    );
    await expect(page.locator('body')).toHaveAttribute('data-theme', 'green');
  });

  test('im Puzzle sind die Partie-Knöpfe weg und danach wieder da', async ({ page }) => {
    await page.locator('[data-mode="daily-puzzle"]').click();
    await expect(page.locator('#puzzle-overlay')).toBeVisible();
    await expect(page.locator('#best-move-btn')).toBeHidden();
    // Beenden lädt die Seite neu.
    await Promise.all([
      page.waitForEvent('load'),
      page.locator('#puzzle-exit-btn').click(),
    ]);
    await open(page);
    await page.evaluate(() =>
      (window as unknown as { app: { init: (p: number, m: string) => void } }).app.init(
        0,
        'classic'
      )
    );
    await expect(page.locator('#best-move-btn')).toBeVisible();
  });
});
