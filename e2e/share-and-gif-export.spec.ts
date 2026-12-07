import { test, expect } from '@playwright/test';
import { E2EHelper, domClick } from './helpers/E2EHelper.js';
import { statSync } from 'node:fs';

/**
 * Zwei beworbene Aktionsleisten-Funktionen hatten keinerlei E2E-Abdeckung:
 *
 *   1. Position teilen (#share-position-btn) — schreibt einen `?fen=…`-Link
 *      plus die FEN in die Zwischenablage (Fallback: Spiel-Log).
 *   2. GIF-Replay-Export (#export-gif-btn) — lädt `schach9x9-replay.gif`
 *      aus dem Zugverlauf herunter.
 *
 * Beide laufen über den echten UI-Pfad (Overflow-Menü in der laufenden
 * Partie), analog zum PGN-Export in `postgame-features.spec.ts`.
 */

type PWPage = import('@playwright/test').Page;

/** Wait until the engine has produced a playable position (cells exist). */
async function waitGame(page: PWPage) {
  await page.waitForFunction(
    () => (window as unknown as { game?: { phase?: string } }).game?.phase === 'PLAY',
    { timeout: 20000 }
  );
  await expect(page.locator('.cell[data-r="7"][data-c="4"]')).toBeVisible({ timeout: 10000 });
}

async function waitForMoves(page: PWPage, min: number) {
  await page.waitForFunction(
    m =>
      ((window as unknown as { game?: { moveHistory?: unknown[] } }).game?.moveHistory?.length ??
        0) >= m,
    min,
    { timeout: 30000 }
  );
}

test.describe('Share position & GIF export', () => {
  test('share button copies a fen share-link plus the FEN to the clipboard', async ({ page }) => {
    const helper = new E2EHelper(page);
    await page.addInitScript(() => {
      const w = window as unknown as { __sharePayload?: string };
      const orig = navigator.clipboard?.writeText?.bind(navigator.clipboard);
      if (orig) {
        navigator.clipboard.writeText = (t: string) => {
          w.__sharePayload = t;
          return orig(t);
        };
      }
    });

    await helper.goto();
    await helper.startGame('classic');
    await waitGame(page);
    await helper.clickCell(7, 4); // e2
    await helper.clickCell(5, 4); // e4 — mindestens ein Zug für moveHistory
    await waitForMoves(page, 1);

    await domClick(page, '#action-more-btn');
    await expect(page.locator('#share-position-btn')).toBeVisible();
    await domClick(page, '#share-position-btn');

    await page.waitForFunction(
      () => (window as unknown as { __sharePayload?: string }).__sharePayload !== undefined,
      { timeout: 10000 }
    );
    const payload = await page.evaluate(
      () => (window as unknown as { __sharePayload?: string }).__sharePayload ?? ''
    );
    expect(payload).toContain('?fen=');
    const [url, fenLine] = payload.split('\n\nFEN: ');
    expect(url).toContain('fen=');
    expect(fenLine).toBeTruthy();
    expect(fenLine!.split(' ').length).toBeGreaterThan(1); // FEN: Brett + Zugseite + …
  });

  test('gif export downloads a non-empty replay gif', async ({ page }) => {
    test.setTimeout(90_000);
    const helper = new E2EHelper(page);
    await helper.goto();
    await helper.startGame('classic');
    await waitGame(page);
    await helper.clickCell(7, 4); // e2
    await helper.clickCell(5, 4); // e4
    await waitForMoves(page, 2); // auf die KI-Antwort warten — echter Verlauf

    await domClick(page, '#action-more-btn');
    await expect(page.locator('#export-gif-btn')).toBeVisible();

    const downloadPromise = page.waitForEvent('download', { timeout: 60000 });
    await domClick(page, '#export-gif-btn');
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('schach9x9-replay.gif');
    const path = await download.path();
    expect(path).toBeTruthy();
    expect(statSync(path!).size).toBeGreaterThan(0);
  });
});
