#!/usr/bin/env node
/**
 * playtest-games.mjs — Maschinen-Baseline: vollständige Spiele im Browser.
 *
 * Spielt N Partien Classic 9×9 (und optional Standard 8×8) im Hotseat-Modus
 * (beide Seiten vom Bot) über die echte UI und bricht sie spielbar durch,
 * bis Game Over oder ein Plies-Limit. Messung: Länge, Ergebnis, Dauer,
 * Konsolenfehler. Das ersetzt den unvollständigen
 * `playtest-baseline.mjs`-Scratch und liefert den ersten Datenpunkt zu
 * „kann eine Partie im Browser überhaupt zu Ende gespielt werden“.
 *
 * Das ist KEIN menschlicher Playtest: ein Bot spielt beide Seiten, also
 * sagt das nichts über Spaß, Schwierigkeit oder Verständnis. Es prüft
 * Spielablauf, Game-End-Flow und Stabilität.
 *
 * Aufruf: node scripts/playtest-games.mjs [--games 5] [--mode classic|standard]
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format as formatMd } from 'prettier/standalone';
import * as prettierMarkdown from 'prettier/plugins/markdown';

const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const GAME_COUNT = Number(arg('games', 5));
const MODE = arg('mode', 'classic');
const MAX_PLIES = 240;
const PORT = 5051;

const distIndex = join(rootDir, 'dist', 'index.html');
if (!statSync(distIndex, { throwIfNoEntry: false })) {
  console.error('✗ dist/ fehlt — zuerst `npm run build`.');
  process.exit(1);
}

const cacheDir = process.env.PLAYWRIGHT_CACHE_DIR ?? join(process.env.HOME ?? '', '.cache', 'ms-playwright');
function findChrome() {
  const explicit = process.env.CHROME_PATH;
  if (explicit && statSync(explicit, { throwIfNoEntry: false })) return explicit;
  for (const entry of readdirSync(cacheDir, { throwIfNoEntry: false }) ?? []) {
    const cand = join(cacheDir, entry, 'chrome-linux64', 'chrome');
    if (statSync(cand, { throwIfNoEntry: false })) return cand;
  }
  return null;
}
const chromePath = findChrome();
if (!chromePath) {
  console.error('✗ Kein Playwright-Chromium gefunden (npx playwright install chromium).');
  process.exit(1);
}

function isUp(url) {
  return fetch(url).then(r => r.ok).catch(() => false);
}
let server = null;
if (!(await isUp(`http://localhost:${PORT}/`))) {
  server = spawn('npx', ['--no-install', 'http-server', '-p', String(PORT), '-s', '-c-1', 'dist'], {
    cwd: rootDir,
    detached: true,
    stdio: 'ignore',
  });
  const t0 = Date.now();
  while (!(await isUp(`http://localhost:${PORT}/`))) {
    if (Date.now() - t0 > 30000) {
      console.error('✗ Server auf Port 5051 antwortet nicht.');
      process.exit(1);
    }
    await new Promise(r => setTimeout(r, 200));
  }
}

const browser = await chromium.launch({ executablePath: chromePath, headless: true });

async function tryMove(page, prevMoves, move) {
  const fromSel = `.cell[data-r="${move.from.r}"][data-c="${move.from.c}"]`;
  const toSel = `.cell[data-r="${move.to.r}"][data-c="${move.to.c}"]`;
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.locator(fromSel).click();
    try {
      await page.locator(toSel).waitFor({ state: 'visible', timeout: 2000 });
      await page.locator(`${toSel}.valid-move`).waitFor({ state: 'visible', timeout: 3000 });
    } catch {
      await page.waitForTimeout(150);
      continue;
    }
    if (await page.locator('#promotion-modal').isVisible().catch(() => false)) {
      await page.locator('#promotion-modal [data-promotion="q"]').click().catch(() => {});
    } else {
      await page.locator(toSel).click();
    }
    try {
      await page.waitForFunction(
        prev => window.game.moveHistory.length > prev || window.game.phase === 'GAME_OVER',
        prevMoves,
        { timeout: 6000 }
      );
      return true;
    } catch {
      await page.waitForTimeout(150);
    }
  }
  return false;
}

async function playGame(browser, mode) {
  const page = await browser.newPage();
  const errors = [];
  page.on('console', m => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', e => errors.push(String(e)));

  await page.addInitScript(() => {
    localStorage.setItem('schach9x9_tutorial_seen', '1');
    localStorage.setItem('disable_animations', 'true');
    localStorage.setItem('ki_mentor_level', 'OFF');
  });

  await page.goto(`http://localhost:${PORT}/?disable-sw`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.body.classList.contains('app-ready'), null, { timeout: 30000 });

  await page.click(`.gamemode-card[data-mode="${MODE === 'standard' ? 'standard8x8' : 'classic'}"]`, { force: true });
  await page.locator('#modal-actions').getByRole('button', { name: 'Sofort spielen', exact: true }).click();
  await page.waitForFunction(() => window.game?.phase === 'PLAY', null, { timeout: 20000 });

  // Hotseat: beide Seiten am Bot, keine KI-Zeit im Messwert.
  await page.evaluate(() => {
    window.game.isAI = false;
  });

  const started = Date.now();
  let plies = 0;
  let result = 'kein Game-Over';

  while (plies < MAX_PLIES) {
    const state = await page.evaluate(() => ({
      phase: window.game.phase,
      turn: window.game.turn,
      moves: window.game.moveHistory.length,
    }));

    if (state.phase === 'GAME_OVER') {
      result = await page.evaluate(() => {
        const overlay = document.querySelector('#game-over-overlay');
        const text = overlay?.innerText?.trim() ?? '';
        const winner = window.game.winner;
        return text.split('\n').filter(Boolean)[0] || `winner=${winner}`;
      });
      break;
    }

    const move = await page.evaluate(({ color }) => {
      const g = window.game;
      const values = { p: 1, n: 3, b: 3, a: 5, c: 5, e: 7, r: 5, q: 9, k: 0 };
      const center = { r: 4, c: 4 };
      const all = g.getAllLegalMoves(color);
      if (!all.length) return null;
      const captures = all.filter(m => {
        const t = g.board[m.to.r]?.[m.to.c];
        return t && t.color !== color;
      });
      const pool = captures.length
        ? captures.slice().sort((x, y) => (values[g.board[y.to.r][y.to.c]?.type] ?? 0) - (values[g.board[x.to.r][x.to.c]?.type] ?? 0))
        : all
            .slice()
            .map(m => ({ m, d: Math.hypot(m.to.r - center.r, m.to.c - center.c) + Math.random() * 1.2 }))
            .sort((a, b) => a.d - b.d)
            .map(x => x.m);
      return pool[0];
    }, { color: state.turn });

    if (!move) {
      result = 'keine legalen Züge';
      break;
    }

    // UI-Klick: von, warten bis das Zielfeld als Zugfeld markiert ist, dann zu.
    // Bei flackernden Repaints wird einmal wiederholt, statt die Partie abzubrechen.
    if (!(await tryMove(page, state.moves, move))) {
      result = 'Zug wurde nicht angenommen';
      break;
    }
    plies++;
  }

  const durationMs = Date.now() - started;
  await page.close();
  return { mode, plies, result, durationMs, errors: [...new Set(errors)] };
}

const results = [];
for (let i = 0; i < GAME_COUNT; i++) {
  process.stdout.write(`Spiel ${i + 1}/${GAME_COUNT} (${MODE}) … `);
  try {
    const r = await playGame(browser, MODE);
    results.push(r);
    console.log(`${r.plies} Züge, ${Math.round(r.durationMs / 1000)} s, ${r.result.slice(0, 60)}`);
  } catch (e) {
    results.push({ mode: MODE, plies: 0, result: `FEHLER: ${e.message}`, durationMs: 0, errors: [String(e)] });
    console.log('FEHLER', e.message);
  }
}
await browser.close();
if (server) {
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch {
    server.kill('SIGTERM');
  }
}

const totalPly = results.reduce((s, r) => s + r.plies, 0);
const finished = results.filter(r => !r.result.startsWith('kein Game-Over') && !r.result.startsWith('Zug') && !r.result.startsWith('FEHLER')).length;
const errors = results.flatMap(r => r.errors);
const rawMd = [
  '# Maschinen-Baseline — vollständige Spiele',
  '',
  `Stand: ${new Date().toISOString().slice(0, 10)} · ${GAME_COUNT} Partien ${MODE === 'classic' ? 'Classic 9×9' : 'Standard 8×8'} · Hotseat, beide Seiten Bot`,
  '',
  'Das ist **kein menschlicher Playtest**. Ein Bot spielt beide Seiten; die Zahlen zeigen',
  'nur, ob Partien im Browser zu Ende gespielt werden, wie lang sie laufen und ob',
  'Konsolenfehler auftreten. Sie ersetzen keine Spielerdaten.',
  '',
  '| # | Züge | Dauer | Ergebnis |',
  '| --- | ---: | ---: | --- |',
  ...results.map((r, i) => `| ${i + 1} | ${r.plies} | ${(r.durationMs / 1000).toFixed(1)} s | ${r.result.replace(/\|/g, '/')} |`),
  '',
  `**Züge gesamt:** ${totalPly} · **zu Ende gespielt:** ${finished}/${results.length} · **Konsolenfehler:** ${errors.length}`,
  '',
  errors.length ? '```' + '\n' + errors.slice(0, 20).join('\n') + '\n```' : 'Keine Konsolenfehler.',
  '',
  '## Grenzen des Bot',
  '',
  'Der Bot hat kein Gedächtnis und wiederholt Züge; Partien enden hier häufig',
  'durch Stellungswiederholung. Das ist eine Eigenschaft des Bot, nicht des Spiels.',
  'Die Zahlen messen Ablauf, Game-End-Flow und Stabilität — nicht Ausgang oder',
  'Spielqualität. Für „Züge bis Matt“ braucht es Spieler, wie im Protokoll verdient.',
  '',
].join('\n');

const md = await formatMd(rawMd, {
  parser: 'markdown',
  plugins: [prettierMarkdown.default ?? prettierMarkdown],
});

mkdirSync(join(rootDir, 'docs'), { recursive: true });
writeFileSync(join(rootDir, 'docs/PLAYTEST_MASCHINE.md'), md);
console.log(`\n→ docs/PLAYTEST_MASCHINE.md (${results.length} Partien, ${errors.length} Fehler)`);
process.exit(errors.length || results.some(r => /FEHLER|kein Game-Over|Zug wurde/.test(r.result)) ? 1 : 0);