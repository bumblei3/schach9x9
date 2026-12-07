import { defineConfig, devices } from '@playwright/test';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Chromium executable resolution, in order:
 * 1. `CHROME_PATH` env (same knob the tool scripts use), if it exists.
 * 2. `/usr/bin/chromium-browser`, if it exists — this is the CI runner path
 *    and stays first among the fallbacks so CI keeps launching the exact
 *    browser it launches today.
 * 3. The newest Playwright-managed Chromium in the local cache
 *    (`PLAYWRIGHT_CACHE_DIR` or `~/.cache/ms-playwright`). This is the local
 *    fallback: a system symlink can outlive the browser revision it points
 *    to (the previous hardcoded 1248 target vanished while 1255 stayed).
 * 4. `undefined` — Playwright's own managed browser.
 */
function resolveChromiumExecutable(): string | undefined {
  const explicit = process.env.CHROME_PATH;
  if (explicit && existsSync(explicit)) return explicit;
  const system = '/usr/bin/chromium-browser';
  if (existsSync(system)) return system;
  const cacheDir =
    process.env.PLAYWRIGHT_CACHE_DIR ?? join(process.env.HOME ?? '', '.cache', 'ms-playwright');
  let best: { rev: number; path: string } | null = null;
  for (const entry of readdirSync(cacheDir, { throwIfNoEntry: false }) ?? []) {
    const match = /^chromium-(\d+)$/.exec(entry);
    if (!match) continue;
    for (const sub of ['chrome-linux64/chrome', 'chrome-linux/chrome']) {
      const candidate = join(cacheDir, entry, sub);
      if (existsSync(candidate)) {
        const rev = Number(match[1]);
        if (!best || rev > best.rev) best = { rev, path: candidate };
        break;
      }
    }
  }
  return best?.path;
}

const chromiumExecutable = resolveChromiumExecutable();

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
  /* Parallel tests on CI: 2 workers on 2-CPU runners. Shared state is
     read-only (dist/ served statically, storageState is a seed), retries
     absorb flakiness. */
  workers: process.env.CI ? 2 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI
    ? [['github'], ['html', { outputFolder: 'playwright-report', open: 'never' }]]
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
