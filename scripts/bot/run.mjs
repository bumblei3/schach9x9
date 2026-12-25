#!/usr/bin/env node
/**
 * Zufallsbots im echten Browser. Sie suchen kaputte Spielstände, nicht schlechtes Spiel.
 *
 * Vorher `npm run build`, dann `npm run bot`, wahlweise mit
 *   --seconds 55         Laufzeit je Bot, sie laufen nacheinander
 *   --seed 1             anderer Startwert, andere Partien
 *   --only play,rush     play: ganze Partien, rush: ungeduldig, areas: Puzzles, Uhr, 3D, Handy …
 *   --match final_battle nur Varianten, deren Name das enthält
 *   --workers 8          Partien gleichzeitig
 *   --dist dist          Ordner mit dem Build
 *
 * Endet mit 1, wenn etwas auffällt. Wegen der Wartezeiten im Browser trifft derselbe
 * Startwert nicht immer genau dieselbe Lücke.
 */
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync } from 'node:fs';
import { cpus } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from '@playwright/test';
import { resolveChromePath } from '../../tools/chrome-path.mjs';
import { areas } from './areas.mjs';
import { playGame, variants as playVariants } from './play.mjs';
import { rushGame, variants as rushVariants } from './rush.mjs';
import { Findings, openApp, presetStorage, randomFrom, watchErrors } from './shared.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const { values: options } = parseArgs({
  options: {
    seconds: { type: 'string', default: '55' },
    seed: { type: 'string', default: '1' },
    only: { type: 'string', default: 'play,rush,areas' },
    match: { type: 'string', default: '' },
    workers: { type: 'string', default: String(Math.min(16, Math.max(2, cpus().length - 1))) },
    dist: { type: 'string', default: join(root, 'dist') },
    port: { type: 'string', default: '5077' },
  },
});
const seconds = Number(options.seconds);
const seed = Number(options.seed);
const baseUrl = `http://localhost:${options.port}`;

const bots = {
  play: { variants: playVariants, run: playGame },
  rush: { variants: rushVariants, run: rushGame },
  areas: {
    variants: areas,
    run: async (tools, area) => {
      await presetStorage(tools.page, area.storage);
      await openApp(tools.page, baseUrl);
      await area.run(tools);
    },
  },
};
const chosen = options.only.split(',');
const unknown = chosen.filter(name => !bots[name]);
if (unknown.length) throw new Error(`Unbekannter Bot: ${unknown.join(', ')}`);
for (const name of chosen) {
  bots[name].variants = bots[name].variants.filter(v => v.name.includes(options.match));
  if (!bots[name].variants.length)
    throw new Error(`${name}: keine Variante mit „${options.match}“`);
}
if (!existsSync(join(options.dist, 'index.html'))) {
  throw new Error(`Kein Build in ${options.dist}, zuerst \`npm run build\`.`);
}

const server = spawn(
  process.execPath,
  [join(root, 'node_modules/http-server/bin/http-server'), options.dist, '-p', options.port, '-s'],
  { stdio: 'ignore' }
);
const answers = () =>
  fetch(baseUrl).then(
    r => r.ok,
    () => false
  );
for (let i = 0; i < 100 && !(await answers()); i++) await new Promise(r => setTimeout(r, 100));

const browser = await chromium.launch({
  executablePath: resolveChromePath() ?? undefined,
  // 3D ohne Grafikkarte
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const findings = new Findings();
const totals = {};

async function runVariant(bot, variant, number, over) {
  const context = await browser.newContext(variant.context);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const log = [];
  watchErrors(page, variant.name, findings, log);
  const total = (totals[variant.name] ??= {});
  try {
    await bot.run(
      {
        page,
        baseUrl,
        over,
        log,
        random: randomFrom(seed * 1000 + number * 7 + 1),
        report: (kind, detail) => findings.add(variant.name, kind, detail),
        count: what => (total[what] = (total[what] ?? 0) + 1),
      },
      variant
    );
  } catch (error) {
    // Kurz vor Schluss bricht das Zeitende laufende Schritte ab.
    if (!over()) findings.add(variant.name, 'Bot-Abbruch', String(error?.stack ?? error));
  } finally {
    await context.close().catch(() => {});
  }
}

try {
  for (const name of chosen) {
    const bot = bots[name];
    const end = Date.now() + seconds * 1000;
    const over = () => Date.now() > end;
    let next = 0;
    await Promise.all(
      Array.from({ length: Number(options.workers) }, async () => {
        while (!over()) {
          const number = next++;
          // Mit dem Startwert versetzt: Kurze Läufe beginnen nicht immer bei denselben Varianten.
          const variant = bot.variants[(number + seed * 7) % bot.variants.length];
          await runVariant(bot, variant, number, over);
        }
      })
    );
  }
} finally {
  await browser.close();
  server.kill();
}

const found = findings.list();
const lines = [
  `## Zufallsbots (${chosen.join(', ')}, Startwert ${seed})`,
  '',
  '| Variante | gespielt |',
  '| --- | --- |',
  ...Object.entries(totals).map(
    ([name, total]) =>
      `| ${name} | ${Object.entries(total)
        .map(([what, n]) => `${n} ${what}`)
        .join(', ')} |`
  ),
  '',
  found.length ? `**${found.length} Auffälligkeiten**` : '**Keine Auffälligkeit**',
  ...found.map(f => `\n### ${f.count}× ${f.title}\n\n\`\`\`\n${f.example}\n\`\`\``),
];
console.log(lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
}
process.exitCode = found.length ? 1 : 0;
