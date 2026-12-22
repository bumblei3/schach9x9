import { test, expect, Page } from '@playwright/test';
import { domClick } from './helpers/E2EHelper.js';

/**
 * Konsolen-Gate für die Kernabläufe.
 *
 * Die übrigen Specs prüfen DOM und Spielzustand — Konsolenfehler und
 * Page-Errors während des Spielens gingen bisher still durch die CI
 * (z. B. der Phantom-ID-Fund zur Eröffnungsbuch-Section). Dieser Spec
 * fährt die Kernpfade (Classic bis Replay, Setup-Kauf, Kampagnenstart,
 * 3D-Umschaltung) und schlägt bei jedem `console.error`, `pageerror`
 * oder fehlgeschlagenen Request fehl. Bewusst _nicht_ geprüft:
 * `console.warning` — die Headless-WebGL-Treiberwarnungen (ReadPixels)
 * sind Umgebungsrauschen, keine App-Fehler.
 */

let errors: string[] = [];

function watch(page: Page): void {
  page.on('console', m => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  page.on('pageerror', e => errors.push(`pageerror: ${String(e)}`));
  page.on('requestfailed', r => {
    if (!r.url().includes('favicon')) {
      errors.push(`requestfailed: ${r.url()} ${r.failure()?.errorText ?? ''}`);
    }
  });
}

async function startClassic(page: Page): Promise<void> {
  await page.locator('[data-mode="classic"]').click();
  await page.waitForSelector('#modal-actions');
  await page.locator('#modal-actions').getByRole('button', { name: 'Sofort spielen' }).click();
  await page.waitForFunction(() => document.querySelectorAll('#board .cell').length > 0);
}

test.describe('Console-clean @console', () => {
  test.beforeEach(async ({ page }) => {
    errors = [];
    watch(page);
    await page.addInitScript(() => {
      localStorage.setItem('schach9x9_tutorial_seen', '1');
      localStorage.setItem('ki_mentor_level', 'OFF');
      localStorage.setItem('disable_animations', 'true');
    });
    await page.goto('/?disable-sw');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test.afterEach(() => {
    expect(errors, errors.join('\n')).toEqual([]);
  });

  test('Classic-Partie bis Replay', async ({ page }) => {
    await startClassic(page);
    await page.locator('.cell[data-r="7"][data-c="4"]').click();
    await page.locator('.cell[data-r="5"][data-c="4"]').click();
    await page.waitForFunction(() => ((window as any).game?.moveHistory?.length ?? 0) >= 2, {
      timeout: 30000,
    });
    await page.evaluate(() => {
      (window as any).app.gameController.resign('white');
    });
    await expect(page.locator('#game-over-overlay')).toBeVisible({ timeout: 10000 });
    await page.locator('#postgame-analysis-btn').click();
    await page.locator('#game-over-stats button', { hasText: 'Partie durchsehen' }).click();
    await expect(page.locator('#replay-overlay')).toBeVisible({ timeout: 10000 });
  });

  test('Setup-Kauf', async ({ page }) => {
    await page.locator('[data-mode="setup"]').click();
    await page.waitForFunction(() => (window as any).game?.phase === 'SETUP_WHITE_KING');
    await page.locator('.cell[data-r="8"][data-c="4"]').click();
    await page.waitForFunction(() => (window as any).game.phase === 'SETUP_WHITE_PIECES', {
      timeout: 10000,
    });
    await expect(page.locator('#shop-panel')).toBeVisible();
    await page.locator('.shop-item[data-piece="n"]').click();
    await page.locator('.cell[data-r="6"][data-c="4"]').click();
    await expect(page.locator('#points-display')).toHaveText('22');
  });

  test('Kampagnen-Level startet', async ({ page }) => {
    await page.locator('#campaign-start-btn').click();
    await expect(page.locator('#campaign-overlay')).toBeVisible({ timeout: 10000 });
    await page.locator('#campaign-overlay .campaign-level-card.unlocked').first().click();
    await page.waitForFunction(() => (window as any).app?.game?.phase === 'PLAY', {
      timeout: 20000,
    });
  });

  test('3D-Umschaltung', async ({ page }) => {
    test.setTimeout(90_000);
    await startClassic(page);
    await domClick(page, '#action-more-btn');
    await domClick(page, '#toggle-3d-btn');
    await expect(page.locator('#battle-chess-3d-container')).toHaveClass(/active/);
    await expect(page.locator('#battle-chess-3d-container canvas')).toBeVisible({
      timeout: 20000,
    });
  });
});
