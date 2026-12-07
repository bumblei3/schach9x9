/**
 * Shared Chromium resolution for the local measurement tools and the
 * Playwright config. Order:
 *
 * 1. `CHROME_PATH`, if it points at an existing file.
 * 2. `/usr/bin/chromium-browser`, if it exists (the CI runner path; a
 *    dangling symlink to a meanwhile-deleted browser revision does not
 *    count, because `existsSync` follows the link).
 * 3. The newest `chromium-<rev>` build in the Playwright cache
 *    (`PLAYWRIGHT_CACHE_DIR` or `~/.cache/ms-playwright`).
 *
 * Returns `null` when nothing resolves — callers either let Playwright use
 * its managed browser or fail with a hint to run
 * `npx playwright install chromium`.
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function resolveChromePath() {
  const explicit = process.env.CHROME_PATH;
  if (explicit && existsSync(explicit)) return explicit;

  const system = '/usr/bin/chromium-browser';
  if (existsSync(system)) return system;

  const cacheDir =
    process.env.PLAYWRIGHT_CACHE_DIR ?? join(process.env.HOME ?? '', '.cache', 'ms-playwright');
  let best = null;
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
  return best?.path ?? null;
}
