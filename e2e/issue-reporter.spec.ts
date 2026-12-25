import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { domClick } from './helpers/E2EHelper.js';

// Nicht hardcodieren: die Version steht in package.json und ändert sich mit
// jedem Release.
const APP_VERSION = (JSON.parse(readFileSync('package.json', 'utf8')) as { version: string })
  .version;

test('settings issue reporter prefills a GitHub issue', async ({ page }) => {
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));

  await page.evaluate(() => {
    const opened: string[] = [];
    (window as unknown as { __opened: string[] }).__opened = opened;
    window.open = (url?: string | URL) => {
      opened.push(String(url ?? ''));
      return { closed: false, focus() {} } as Window;
    };
  });

  await domClick(page, '.menu-tab-btn[data-tab="settings"]');
  await domClick(page, '#report-issue-btn');
  await expect(page.locator('#issue-report-overlay')).toBeVisible();

  await page.locator('#issue-report-open').click();
  await expect(page.locator('#issue-report-error')).toBeVisible();

  await domClick(page, '#issue-report-cancel');
  await expect(page.locator('#issue-report-overlay')).toBeHidden();

  await domClick(page, '.menu-tab-btn[data-tab="play"]');
  await domClick(page, '.gamemode-card[data-mode="classic"]');
  await page
    .locator('#modal-actions')
    .getByRole('button', { name: 'Sofort spielen', exact: true })
    .click();
  await expect(page.locator('#main-menu')).not.toHaveClass(/active/);
  await domClick(page, '#menu-btn');
  await domClick(page, '.menu-tab-btn[data-tab="settings"]');
  await domClick(page, '#report-issue-btn');
  await page.locator('#issue-report-summary').fill('Matt zählt nicht');
  await page.locator('#issue-report-detail').fill('Kapitel 19 erkennt das Matt nicht.');
  await page.locator('#issue-report-open').click();

  const url = await page.evaluate(() => (window as unknown as { __opened: string[] }).__opened[0]);
  expect(url).toContain('https://github.com/bumblei3/schach9x9/issues/new?');
  const decoded = decodeURIComponent(url.replace(/\+/g, ' '));
  expect(decoded).toContain('[Fehler] Matt zählt nicht');
  expect(decoded).toContain('Modus: classic');
  expect(decoded).toContain(`Version: ${APP_VERSION}`);
  await expect(page.locator('#issue-report-overlay')).toBeHidden();
});

test('„Fehler melden“ in der Partie kopiert Konsole und Stellung', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await domClick(page, '.gamemode-card[data-mode="classic"]');
  await page.locator('#modal-actions .btn-primary').click();
  await expect(page.locator('#status-display')).toContainText('Weiß am Zug');
  await page.evaluate(() => console.warn('[AI] requestTopMoves timed out'));
  await page.keyboard.press('t');
  await page.locator('.cell[data-r="7"][data-c="4"]').click();
  await page.locator('.cell[data-r="5"][data-c="4"]').click();
  await expect(page.locator('.cell[data-r="5"][data-c="4"]')).toHaveAttribute('data-piece', 'p');

  await page.locator('#action-more-btn').click();
  await page.locator('#feedback-btn', { hasText: 'Fehler melden' }).click();
  await page.locator('#issue-report-copy').click();
  await expect(page.locator('body')).toContainText('Bericht kopiert.');

  const report = await page.evaluate(() => navigator.clipboard.readText());
  expect(report).toContain('WARN [AI] requestTopMoves timed out');
  expect(report).toContain('Modus: classic');
  expect(report).toMatch(
    /Partie: classic \(#1\)[\s\S]*Taste: t\n[\s\S]*Feld: e2\n[\s\S]*Feld: e4\n[\s\S]*Zug: white e2–e4/
  );
  expect(report).toContain(`Version: ${APP_VERSION}`);
});

test('GitHub öffnet sich ohne falsche Meldung „Popup blockiert“', async ({ page, context }) => {
  await context.route('https://github.com/**', route =>
    route.fulfill({ contentType: 'text/html', body: '<title>Issue</title>' })
  );
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await domClick(page, '.menu-tab-btn[data-tab="settings"]');
  await domClick(page, '#report-issue-btn');
  await page.locator('#issue-report-detail').fill('Der Knopf reagiert nicht.');
  const popup = context.waitForEvent('page');
  await page.locator('#issue-report-open').click();
  await (
    await popup
  ).waitForURL(
    url => url.origin === 'https://github.com' && url.pathname === '/bumblei3/schach9x9/issues/new'
  );
  await expect(page.locator('#issue-report-overlay')).toBeHidden();
  await expect(page.locator('body')).not.toContainText('Popup blockiert');
});

test('Dialog bleibt im Handy-Querformat bedienbar', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/?disable-sw');
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
  await domClick(page, '.menu-tab-btn[data-tab="settings"]');
  await domClick(page, '#report-issue-btn');
  await page.locator('#issue-report-cancel').click({ timeout: 5000 });
  await expect(page.locator('#issue-report-overlay')).toBeHidden();
});
