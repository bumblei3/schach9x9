import { defineConfig, devices } from '@playwright/test';
import { resolveChromePath } from './tools/chrome-path.mjs';

// Chromium resolution lives in tools/chrome-path.mjs (shared with the local
// measurement tools): CHROME_PATH, else the system browser if it exists
// (the CI runner path, unchanged), else the newest Playwright-cache build,
// else Playwright's own managed browser.
const chromiumExecutable = resolveChromePath() ?? undefined;

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './e2e',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Wochenlauf: Ein Test, der erst im zweiten Versuch besteht, ist ein Fehler. */
  failOnFlakyTests: !!process.env.FAIL_ON_FLAKY,
  /* Parallel tests on CI: 4 workers per shard (runner has 4 vCPUs) (ci.yml splits into 3 shards). Shared state is
     read-only (dist/ served statically, storageState is a seed), retries
     absorb flakiness. */
  workers: process.env.CI ? 4 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI
    ? [
        ['github'],
        ['html', { outputFolder: 'playwright-report', open: 'never' }],
        ['json', { outputFile: 'test-results/results.json' }],
      ]
    : 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    baseURL: 'http://localhost:3000',

    /* Seed first-run-only state so E2E contexts don't get the auto-show
       tutorial overlay (which covers the board and intercepts clicks) or
       entrance animations. Without this, 26+ specs time out. Per-spec
       addInitScript calls (ki_mentor_level etc.) still run after this and
       layer on top. */
    storageState: './e2e/.storageState.json',

    /* Die Specs prüfen deutsche Texte; ohne das startet die Seite englisch. */
    locale: 'de-DE',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',
  },

  /* Run your local dev server before starting the tests */
  webServer: {
    command: 'npx http-server dist -p 3000 -s -c-1',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 180000,
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: {
          ...(chromiumExecutable ? { executablePath: chromiumExecutable } : {}),
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
      },
    },
    // Firefox and WebKit are not available on this system
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});
