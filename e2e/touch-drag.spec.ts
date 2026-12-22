import { test, expect } from '@playwright/test';
import { E2EHelper } from './helpers/E2EHelper.js';

/**
 * Touch-Drag ist eine beworbene Faehigkeit der README ("Touch-Drag-Support")
 * und in `BoardRenderer` implementiert (touchstart/-move/-end), aber kein
 * einziger Spec aeufert eine Beruehrungsgeste. Dieser Spec deckt die drei
 * Grundfaenge ab: Ziehen ausloest den Zug, Ziel hilft nur bei legalem Zielfeld,
 * ein Tippen ohne Bewegung wählt die Figur aus, zieht aber nicht.
 *
 * Die Gesten ueber CDP (`Input.dispatchTouchEvent`) statt `page.touchscreen`,
 * weil das Touch-Ereignis mit `touches`-Listen erst so die Zelle erreicht, wie
 * es ein Geraet schickt.
 */
test.describe('Touch-Zug per Drag @touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  async function zentrum(page: import('@playwright/test').Page, r: number, c: number) {
    const box = await page.locator(`.cell[data-r="${r}"][data-c="${c}"]`).boundingBox();
    if (!box) throw new Error(`Zelle ${r},${c} nicht messbar`);
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }

  // Eine Geste = eine CDP-Sitzung. Jede neue Sitzung vergisst denTouch-Zustand
  // ("Must send a TouchStart first"), deshalb wird die Sitzung gehalten.
  async function mitBeruehrung(
    page: import('@playwright/test').Page,
    geste: Array<{ typ: 'touchStart' | 'touchMove' | 'touchEnd'; x: number; y: number }>
  ) {
    const client = await page.context().newCDPSession(page);
    for (const schritt of geste) {
      await client.send('Input.dispatchTouchEvent', {
        type: schritt.typ,
        touchPoints: schritt.typ === 'touchEnd' ? [] : [{ x: schritt.x, y: schritt.y }],
      });
      await page.waitForTimeout(120);
    }
  }

  async function startePartie(page: import('@playwright/test').Page) {
    const helper = new E2EHelper(page);
    await helper.goto();
    await helper.startGame('classic');
    // Das Brett ist kurz vor den Figuren da. Ohne Figur nimmt touchstart nichts auf.
    await expect(page.locator('.cell[data-r="7"][data-c="4"] .piece-svg')).toBeVisible();
    await page.waitForFunction(() => {
      const game = (window as unknown as { game?: { phase?: string; isAnimating?: boolean } }).game;
      return game?.phase === 'PLAY' && !game.isAnimating;
    });
  }

  test('Drag von e2 nach e4 setzt den Bauern', async ({ page }) => {
    await startePartie(page);
    const von = await zentrum(page, 7, 4);
    const nach = await zentrum(page, 5, 4);

    await mitBeruehrung(page, [
      { typ: 'touchStart', x: von.x, y: von.y },
      { typ: 'touchMove', x: (von.x + nach.x) / 2, y: (von.y + nach.y) / 2 },
      { typ: 'touchMove', x: nach.x, y: nach.y },
      { typ: 'touchEnd', x: nach.x, y: nach.y },
    ]);

    // Kein fixes Warten: getaktete Wartezeit + exakt `moves === 1` ist eine
    // Rennbedingung (langsamer Runner: Zug noch nicht durch; schnelle
    // KI-Antwort: schon 2 Züge in der Historie). Stattdessen pollen wir auf
    // den beobachtbaren Endeffekt und prüfen den ersten History-Eintrag —
    // der ist unabhängig davon, ob die KI schon geantwortet hat.
    await expect
      .poll(
        async () =>
          page.evaluate(() => {
            const game = (
              window as unknown as { game?: { moveHistory?: { from: any; to: any }[] } }
            ).game;
            const first = game?.moveHistory?.[0];
            const pawn = document
              .querySelector('.cell[data-r="5"][data-c="4"]')
              ?.getAttribute('data-piece');
            return (
              pawn === 'p' &&
              first?.from?.r === 7 &&
              first?.from?.c === 4 &&
              first?.to?.r === 5 &&
              first?.to?.c === 4
            );
          }),
        { timeout: 5000 }
      )
      .toBe(true);
  });

  test('Drag auf ein illegales Feld tut nichts', async ({ page }) => {
    await startePartie(page);
    const von = await zentrum(page, 7, 4);
    const nach = await zentrum(page, 4, 4); // Bauer darf nicht drei Felder
    // Die Markierung verschwindet gleich wieder. Ein Beobachter merkt sie sich, sonst
    // verpasst ein langsamer Runner sie zwischen zwei Abfragen. Er hängt an der Seite,
    // weil ein Neuzeichnen das einzelne Feld ersetzt.
    await page.evaluate(() => {
      new MutationObserver(() => {
        if (document.querySelector('.cell[data-r="4"][data-c="4"].invalid-move')) {
          document.body.dataset.sawInvalid = '1';
        }
      }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });

    await mitBeruehrung(page, [
      { typ: 'touchStart', x: von.x, y: von.y },
      { typ: 'touchMove', x: nach.x, y: nach.y },
      { typ: 'touchEnd', x: nach.x, y: nach.y },
    ]);

    // Erst abwarten, bis das touchend als ungültiges Ziel verarbeitet wurde,
    // dann die Null-Züge-Aussage treffen.
    await expect(page.locator('body')).toHaveAttribute('data-saw-invalid', '1');
    const moves = await page.evaluate(
      () =>
        (window as unknown as { game?: { moveHistory?: unknown[] } }).game?.moveHistory?.length ?? 0
    );
    expect(moves).toBe(0);
  });

  test('Tippen ohne Bewegung wählt aus, zieht aber nicht', async ({ page }) => {
    await startePartie(page);
    const feld = await zentrum(page, 7, 4);

    await mitBeruehrung(page, [
      { typ: 'touchStart', x: feld.x, y: feld.y },
      { typ: 'touchEnd', x: feld.x, y: feld.y },
    ]);

    const zelle = page.locator('.cell[data-r="7"][data-c="4"]');
    await expect(zelle).toHaveClass(/highlight/);
    await expect(zelle).not.toHaveClass(/invalid-move/);
    const moves = await page.evaluate(
      () =>
        (window as unknown as { game?: { moveHistory?: unknown[] } }).game?.moveHistory?.length ?? 0
    );
    expect(moves).toBe(0);
  });
});
