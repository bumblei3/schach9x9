import { test, expect, type Page } from '@playwright/test';

/**
 * Handy-Layout (390×844): Das Menü zeigt die empfohlenen Modi ohne Scrollen,
 * und neben dem Brett überdeckt der Bewertungsbalken keine Koordinaten.
 */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

type Box = { x: number; y: number; width: number; height: number };

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** Box des Textes selbst; die Label-Elemente sind breiter als ihre Ziffer. */
const textBoxes = (page: Page, selector: string): Promise<Box[]> =>
  page.locator(selector).evaluateAll(els =>
    els.map(el => {
      const range = document.createRange();
      range.selectNodeContents(el);
      const { x, y, width, height } = range.getBoundingClientRect();
      return { x, y, width, height };
    })
  );

test.describe('Handy-Layout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/?disable-sw');
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  });

  test('Klassisch 9×9 ist im Menü ohne Scrollen sichtbar', async ({ page }) => {
    const card = page.locator('.gamemode-card[data-mode="classic"]');
    await expect(card).toBeInViewport({ ratio: 1 });

    const overflow = await page
      .locator('.menu-content-area')
      .evaluate(el => el.scrollWidth - el.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('Erfolge steht als Tab in der Navigation, nicht als Spalte daneben', async ({ page }) => {
    const button = page.locator('.menu-nav #achievements-menu-btn');
    await expect(button).toBeInViewport({ ratio: 1 });
    expect((await button.boundingBox())!.height).toBeLessThan(80);

    await button.click();
    await expect(page.locator('#achievements-modal')).toBeVisible();
    await expect(page.locator('.menu-tab-btn.active')).toHaveAttribute('data-tab', 'play');
  });

  test('Bewertungsbalken überdeckt weder Koordinaten noch Brett', async ({ page }) => {
    await page.locator('.gamemode-card[data-mode="classic"]').click();
    await page.locator('#modal-actions .btn-primary').click();
    await expect(page.locator('#main-menu')).not.toHaveClass(/active/);
    await expect(page.locator('.row-labels .coord-label')).toHaveCount(9);
    // Einfahr-Animation des Balkens abwarten, sonst misst man unterwegs.
    await page
      .locator('#evaluation-bar-wrapper')
      .evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));

    const board = (await page.locator('#board').boundingBox())!;
    expect(board.x).toBeGreaterThanOrEqual(0);
    expect(board.x + board.width).toBeLessThanOrEqual(390);

    const labels = await textBoxes(page, '.row-labels .coord-label, .col-labels .coord-label');
    expect(labels).toHaveLength(18);

    for (const selector of ['.evaluation-bar', '#eval-bar-score']) {
      const box = (await page.locator(selector).boundingBox())!;
      expect(overlaps(box, board), `${selector} liegt auf dem Brett`).toBe(false);
      const hit = labels.filter(label => overlaps(box, label));
      expect(hit, `${selector} überdeckt Koordinaten`).toEqual([]);
    }
  });
});
