/** Unterbau der Zufallsbots: Zufall, Brett lesen, klicken, Funde sammeln. */

/** Fester Zufall: Derselbe Startwert spielt dieselben Partien. */
export function randomFrom(seed) {
  return () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

/** Sammelt gleiche Funde unter einer Überschrift, mit dem ersten Beispiel. */
export class Findings {
  #found = new Map();

  add(variant, kind, detail) {
    const key = `${kind} | ${variant}`;
    const entry = this.#found.get(key) ?? {
      count: 0,
      example: JSON.stringify(detail)?.slice(0, 1200) ?? '',
    };
    entry.count++;
    this.#found.set(key, entry);
  }

  list() {
    return [...this.#found]
      .map(([title, entry]) => ({ title, ...entry }))
      .sort((a, b) => b.count - a.count);
  }
}

/** Testbrowser ohne Tonausgabe melden das von selbst, am Spiel liegt es nicht. */
const HARMLESS = /AudioContext encountered an error|GPU stall due to ReadPixels/;

export function watchErrors(page, variant, findings, log = []) {
  const recent = () => log.slice(-6);
  page.on('pageerror', e =>
    findings.add(variant, 'Ausnahme', { error: String(e.stack ?? e).slice(0, 600), log: recent() })
  );
  page.on('console', m => {
    if (m.type() !== 'error' || HARMLESS.test(m.text())) return;
    findings.add(variant, 'Konsolenfehler', { text: m.text().slice(0, 400), log: recent() });
  });
}

export async function openApp(page, baseUrl) {
  await page.goto(`${baseUrl}/?disable-sw`);
  await page.waitForFunction(() => document.body.classList.contains('app-ready'));
}

/** Einstellungen vor dem Start der Seite, z. B. Spielstufe und Farbe. */
export async function presetStorage(page, values) {
  await page.addInitScript(
    entries => {
      for (const [key, value] of entries) {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
      }
    },
    Object.entries({
      schach9x9_tutorial_seen: '1',
      disable_animations: 'true',
      ki_mentor_level: 'OFF',
      chess_ai_difficulty: 'beginner',
      ...values,
    })
  );
}

export const startMode = (page, mode, points = 0) =>
  page.evaluate(([m, n]) => window.app.init(n, m), [mode, points]);

export const clickCell = (page, r, c) =>
  page.evaluate(
    ([row, col]) =>
      document.querySelector(`#board .cell[data-r="${row}"][data-c="${col}"]`)?.click(),
    [r, c]
  );

/** Felder, auf denen das sichtbare Brett etwas anderes zeigt als der Spielstand. */
export const boardMismatch = page =>
  page.evaluate(() => {
    const { board } = window.game;
    const wrong = [];
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board.length; c++) {
        const cell = document.querySelector(`#board .cell[data-r="${r}"][data-c="${c}"]`);
        const piece = board[r][c];
        const type = cell?.getAttribute('data-piece') ?? null;
        const color = cell?.getAttribute('data-color') ?? null;
        if (!cell) wrong.push([r, c, 'Feld fehlt']);
        else if ((piece?.type ?? null) !== type || (piece?.color ?? null) !== color) {
          wrong.push([r, c, piece && `${piece.color} ${piece.type}`, color && `${color} ${type}`]);
        }
      }
    }
    return wrong;
  });

/** Alles, was nach Zurücknehmen oder Laden wieder gleich sein muss. */
export const snapshot = page =>
  page.evaluate(() => {
    const g = window.game;
    const step = m => `${m.from.r},${m.from.c}-${m.to.r},${m.to.c}`;
    return {
      board: g.board.map(row => row.map(p => (p ? p.color[0] + p.type : '.')).join(' ')),
      moved: g.board.map(row => row.map(p => (p ? (p.hasMoved ? '1' : '0') : '.')).join('')),
      legal: g.phase === 'PLAY' ? g.getAllLegalMoves(g.turn).map(step).sort() : [],
      turn: g.turn,
      phase: g.phase,
      moves: g.moveHistory.length,
      halfMoveClock: g.halfMoveClock,
      positions: g.positionHistory.length,
      captured: ['white', 'black'].map(c => g.capturedPieces[c].map(p => p.type).join('')),
    };
  });

export function difference(before, after) {
  const changed = {};
  for (const key of Object.keys(before)) {
    if (JSON.stringify(before[key]) === JSON.stringify(after[key])) continue;
    changed[key] =
      key === 'legal'
        ? {
            fehlt: before.legal.filter(m => !after.legal.includes(m)),
            neu: after.legal.filter(m => !before.legal.includes(m)),
          }
        : { vorher: before[key], nachher: after[key] };
  }
  return Object.keys(changed).length ? changed : null;
}

/** Wartet, bis eine Bedingung in der Seite gilt. Liefert `false` statt eines Fehlers. */
export const until = (page, check, arg, timeout = 8000) =>
  page.waitForFunction(check, arg, { timeout, polling: 40 }).then(
    () => true,
    () => false
  );
