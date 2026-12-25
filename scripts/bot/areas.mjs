/**
 * Bot für alles neben der normalen Partie: Puzzles, Tagespuzzle, Eröffnungstrainer,
 * eigene Fehler, Uhr, 3D-Ansicht und Handy.
 */
import { boardMismatch, clickCell, openApp, startMode, until } from './shared.mjs';

const puzzleState = page =>
  page.evaluate(() => {
    const g = window.game;
    const s = g.puzzleState;
    return {
      active: s?.active,
      solved: s?.solved,
      next: s?.solution?.[s.currentMoveIndex] ?? null,
      moves: g.moveHistory.length,
      turn: g.turn,
      status: document.getElementById('puzzle-status')?.textContent?.trim(),
      board: JSON.stringify(g.board.map(r => r.map(p => p && p.color[0] + p.type))),
      legal: g.getAllLegalMoves(g.turn).map(m => [m.from.r, m.from.c, m.to.r, m.to.c]),
    };
  });

const settled = page =>
  until(page, () => {
    const g = window.game;
    return !g.isAnimating && !(g.activeMove && g.activeMove === g.moveHistory);
  });

const promote = page =>
  page.evaluate(() => {
    const options = [...document.querySelectorAll('#promotion-options button')];
    const visible = options.find(b => b.offsetParent);
    visible?.click();
    return !!visible;
  });

async function play(page, [fr, fc, tr, tc]) {
  await clickCell(page, fr, fc);
  await clickCell(page, tr, tc);
  // Der Dialog zur Umwandlung kommt erst nach der Animation.
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(25);
    if (await promote(page)) return;
    if (await page.evaluate(() => !window.game.activeMove)) return;
  }
}

/** Löst ein Puzzle bis zum Ende, vorher auf Wunsch mit einem falschen Zug. */
async function solve(page, report, { wrongFirst, random }) {
  let state = await puzzleState(page);
  if (wrongFirst && state.next) {
    const { from, to } = state.next;
    const right = [from.r, from.c, to.r, to.c].join();
    const others = state.legal.filter(m => m.join() !== right);
    if (others.length) {
      const wrong = others[Math.floor(random() * others.length)];
      const before = state;
      await play(page, wrong);
      await settled(page);
      await page.waitForTimeout(750);
      await settled(page);
      state = await puzzleState(page);
      // Auch ein anderer Zug kann mattsetzen oder das Matt weiter erzwingen.
      if (state.solved) return true;
      if (state.active && state.moves === 0 && state.board !== before.board) {
        report('Falscher Zug wird nicht ganz zurückgenommen', { wrong });
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    if (
      !(await until(page, () =>
        window.game.puzzleState?.solver
          ? window.game.turn === window.game.puzzleState.solver || window.game.puzzleState.solved
          : true
      ))
    ) {
      report('Gegner antwortet im Puzzle nicht', await puzzleState(page));
      return false;
    }
    await settled(page);
    state = await puzzleState(page);
    if (state.solved) return true;
    if (!state.next) {
      report('Puzzle ohne nächsten Lösungszug', state);
      return false;
    }
    const { from, to } = state.next;
    await play(page, [from.r, from.c, to.r, to.c]);
    const moved = await until(
      page,
      n => window.game.moveHistory.length > n || window.game.puzzleState?.solved,
      state.moves
    );
    if (!moved) {
      report('Lösungszug wird nicht angenommen', state);
      return false;
    }
    await settled(page);
  }
  report('Puzzle lässt sich mit der eigenen Lösung nicht lösen', await puzzleState(page));
  return false;
}

async function checkBoard(page, report, where) {
  const wrong = await boardMismatch(page);
  if (wrong.length) report('Brett zeigt etwas anderes', { where, wrong });
}

async function puzzles({ page, random, report, over, count }) {
  await startMode(page, 'puzzle');
  const total = await page.evaluate(() => {
    // Über das Ende hinaus lädt nichts mehr, so zählt der Bot die vorhandenen.
    const { gameController } = window.game;
    let n = 0;
    for (; n < 300; n++) {
      window.game.puzzleState = null;
      gameController.loadPuzzle(n);
      // Hinter dem Katalog erfindet das Spiel neue, davon reichen ein paar.
      const id = String(window.game.puzzleState?.id ?? '');
      if (!id) break;
      if (id.startsWith('proc-')) return n + 5;
    }
    return n;
  });
  const first = Math.floor(random() * total);
  for (let i = 0; i < total && !over(); i++) {
    const index = (first + i) % total;
    await page.evaluate(n => window.game.gameController.loadPuzzle(n), index);
    await page.waitForTimeout(60);
    await checkBoard(page, report, `Puzzle ${index}`);
    const withIndex = (kind, detail) => report(kind, { index, detail });
    if (await solve(page, withIndex, { wrongFirst: random() < 0.5, random })) count('gelöst');
    await checkBoard(page, report, `Puzzle ${index} gelöst`);
    const phase = await page.evaluate(() => window.game.phase);
    if (phase !== 'PLAY') report('Puzzle beendet die Partie', { index, phase });
  }
}

async function dailyPuzzle({ page, random, report, count }) {
  await startMode(page, 'daily-puzzle');
  await page.waitForTimeout(100);
  await checkBoard(page, report, 'Tagespuzzle');
  if (await solve(page, report, { wrongFirst: random() < 0.5, random })) count('gelöst');
  const mode = await page.evaluate(() => window.game.mode);
  if (mode !== 'daily-puzzle') report('Tagespuzzle wechselt den Modus', { mode });
}

async function trainer({ page, random, report, over, count }) {
  await startMode(page, 'opening-trainer');
  const ready = await until(page, () => window.game?.gameController?.currentTrainerPosition);
  if (!ready) return report('Trainer zeigt keine Stellung', {});
  for (let i = 0; i < 12 && !over(); i++) {
    await checkBoard(page, report, 'Trainer');
    const state = await page.evaluate(() => {
      const g = window.game;
      const legal = g.getAllLegalMoves(g.turn).map(m => [m.from.r, m.from.c, m.to.r, m.to.c]);
      const position = g.gameController.currentTrainerPosition;
      return {
        legal,
        hash: position?.hash,
        inCheck: g.isInCheck(g.turn === 'white' ? 'black' : 'white'),
      };
    });
    if (!state.legal.length) return report('Trainer-Stellung ohne Züge', state);
    if (state.inCheck) report('Trainer-Stellung ist unmöglich, Gegner steht im Schach', state);
    const before = await page.evaluate(() => JSON.stringify(window.game.board));
    await play(page, state.legal[Math.floor(random() * state.legal.length)]);
    if (
      !(await until(page, () => !window.game.gameController.currentTrainerPosition, null, 2000))
    ) {
      return report('Trainer nimmt den Zug nicht an', state);
    }
    if ((await page.evaluate(() => JSON.stringify(window.game.board))) !== before) {
      report('Trainer verändert das Brett', state);
    }
    count('Antworten');
    await page.evaluate(() => window.game.gameController.loadTrainerPosition());
  }
}

/** Uhr läuft, bekommt den Zuschlag, hält beim Laden den Stand und beendet die Partie. */
async function clock({ page, random, report, count, variant }) {
  const mode = random() < 0.5 ? 'classic' : 'standard8x8';
  await startMode(page, mode);
  await until(page, () => window.game?.phase === 'PLAY');
  const setTimes = (white, black) =>
    page.evaluate(
      ([w, b, hot]) => {
        const g = window.game;
        g.isAI = !hot;
        g.clockEnabled = true;
        g.gameController.setTimeControl('blitz3');
        g.whiteTime = w;
        g.blackTime = b;
        g.gameController.startClock();
        window.botClockStart = Date.now();
      },
      [white, black, true]
    );
  const times = () =>
    page.evaluate(() => [
      window.game.whiteTime,
      window.game.blackTime,
      (Date.now() - window.botClockStart) / 1000,
    ]);
  await setTimes(100, 100);
  await page.waitForTimeout(600);
  const [w1, b1, passed] = await times();
  // Unter Last vergeht mehr Zeit als gewartet, deshalb an der echten messen.
  if (Math.abs(100 - passed - w1) > 0.5) report('Uhr läuft falsch', { w1, passed });
  if (b1 !== 100) report('Uhr läuft für die falsche Seite', { b1 });
  const move = await page.evaluate(() => {
    const m = window.game.getAllLegalMoves('white')[0];
    return [m.from.r, m.from.c, m.to.r, m.to.c];
  });
  await play(page, move);
  await until(page, () => window.game.turn === 'black');
  const [w2] = await times();
  const spent = await page.evaluate(() => (window.game.lastMoveTime - window.botClockStart) / 1000);
  if (w2 > w1 + 2.05 || w2 < 102 - spent - 0.5) {
    report('Zuschlag nach dem Zug fehlt', { w1, w2, spent });
  }

  await page.evaluate(() => window.game.gameController.enterAnalysisMode());
  const [, paused] = await times();
  await page.waitForTimeout(400);
  if ((await times())[1] !== paused) report('Uhr läuft in der Analyse weiter', { paused });
  await page.evaluate(() => window.game.gameController.exitAnalysisMode());
  const [, resumed] = await times();
  if (paused - resumed > 0.3) report('Analysezeit wird abgezogen', { paused, resumed });

  await page.evaluate(() => (window.game.blackTime = 0.3));
  if (!(await until(page, () => window.game.phase === 'GAME_OVER', null, 3000))) {
    return report('Partie endet nicht, wenn die Zeit abläuft', { variant });
  }
  const end = await page.evaluate(() => ({
    winner: window.game.winner,
    shown: !document.getElementById('game-over-overlay').classList.contains('hidden'),
  }));
  if (end.winner !== 'white' || !end.shown) report('Falsches Ende nach Zeitablauf', end);
  count('Zeitabläufe');
}

const mismatch3D = page =>
  page.evaluate(() => {
    const { board } = window.game;
    const { pieces } = window.battleChess3D;
    const wrong = [];
    for (let r = 0; r < board.length; r++) {
      for (let c = 0; c < board.length; c++) {
        const shown = pieces[`${r},${c}`];
        const piece = board[r][c];
        const a = piece ? `${piece.color} ${piece.type}` : null;
        const b = shown ? `${shown.userData.color} ${shown.userData.type}` : null;
        if (a !== b) wrong.push([r, c, a, b]);
      }
    }
    return wrong;
  });

/** Nach jedem Zug müssen 3D-Figuren und Spielstand übereinstimmen. */
async function view3D({ page, random, report, over, count }) {
  await startMode(page, random() < 0.5 ? 'classic' : 'standard8x8');
  await until(page, () => window.game?.phase === 'PLAY');
  await page.evaluate(() => (window.game.isAI = false));
  await page.evaluate(() => document.getElementById('toggle-3d-btn').click());
  const on = await until(page, () => window.battleChess3D?.enabled, null, 45000);
  if (!on) return report('3D-Ansicht startet nicht', {});
  for (let i = 0; i < 40 && !over(); i++) {
    const legal = await page.evaluate(() => {
      const g = window.game;
      if (g.phase !== 'PLAY') return [];
      const all = g.getAllLegalMoves(g.turn);
      const captures = all.filter(m => g.board[m.to.r][m.to.c]);
      const pool = captures.length ? captures : all;
      return pool.map(m => [m.from.r, m.from.c, m.to.r, m.to.c]);
    });
    if (!legal.length) break;
    const n = await page.evaluate(() => window.game.moveHistory.length);
    const undo = n > 1 && random() < 0.2;
    if (undo) await page.evaluate(() => window.game.gameController.undoMove());
    else await play(page, legal[Math.floor(random() * legal.length)]);
    await until(page, k => window.game.moveHistory.length !== k, n);
    await settled(page);
    let wrong = [];
    for (let wait = 0; wait < 40; wait++) {
      wrong = await mismatch3D(page);
      if (!wrong.length) break;
      await page.waitForTimeout(150);
    }
    if (wrong.length) return report('3D zeigt etwas anderes', { wrong, undo, n });
    count('Züge in 3D');
  }
}

/** Echtes Antippen im Hochformat: Alles muss erreichbar und sichtbar sein. */
async function phone({ page, random, report, over, count }) {
  const mode = random() < 0.5 ? 'classic' : 'standard8x8';
  await startMode(page, mode);
  await until(page, () => window.game?.phase === 'PLAY');
  await page.evaluate(() => (window.game.isAI = false));
  await page.waitForTimeout(300);
  const tap = async (r, c) => {
    const target = page.locator(`#board .cell[data-r="${r}"][data-c="${c}"]`);
    const box = await target.boundingBox();
    if (!box) return 'kein Feld';
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const hit = await page.evaluate(
      ([px, py, row, col]) => {
        const el = document.elementFromPoint(px, py);
        const cell = el?.closest?.('.cell');
        if (cell?.dataset.r === String(row) && cell?.dataset.c === String(col)) return null;
        return el ? `${el.tagName}#${el.id}.${el.className}` : 'außerhalb';
      },
      [x, y, r, c]
    );
    if (hit) return hit;
    await page.touchscreen.tap(x, y);
    return null;
  };
  for (let i = 0; i < 25 && !over(); i++) {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 1) report('Seite ist breiter als das Handy', { wide });
    const state = await page.evaluate(() => {
      const g = window.game;
      if (g.phase !== 'PLAY') return null;
      return {
        n: g.moveHistory.length,
        legal: g.getAllLegalMoves(g.turn).map(m => [m.from.r, m.from.c, m.to.r, m.to.c]),
      };
    });
    if (!state?.legal.length) break;
    const [fr, fc, tr, tc] = state.legal[Math.floor(random() * state.legal.length)];
    const covered = (await tap(fr, fc)) ?? (await page.waitForTimeout(60)) ?? (await tap(tr, tc));
    if (covered)
      return report('Feld am Handy verdeckt', { covered, zug: [fr, fc, tr, tc], n: state.n });
    await page.waitForTimeout(60);
    await promote(page);
    if (!(await until(page, n => window.game.moveHistory.length > n, state.n, 4000))) {
      return report('Antippen führt den Zug nicht aus', { zug: [fr, fc, tr, tc], n: state.n });
    }
    await settled(page);
    await checkBoard(page, report, 'Handy');
    count('getippte Züge');
  }
}

/** Partie mit Fehlern spielen lassen, auswerten und die Aufgaben daraus lösen. */
async function ownMistakes({ page, report, count, baseUrl }) {
  const board = [
    ['..', '..', '..', '..', 'bk', '..', '..', '..', '..'],
    ...Array.from({ length: 3 }, () => Array(9).fill('..')),
    ['..', '..', '..', 'bq', '..', '..', '..', '..', '..'],
    ...Array.from({ length: 3 }, () => Array(9).fill('..')),
    ['..', '..', '..', 'wr', '..', '..', 'wk', '..', '..'],
  ];
  const at = (r, c) => ({ r, c });
  const task = n => ({
    id: `bot-${n}`,
    board,
    lastMove: null,
    played: { from: at(8, 3), to: at(8, 0) },
    accepted: [{ from: at(8, 3), to: at(4, 3) }],
    loss: 900,
    moveNumber: 10 + n,
    createdAt: Date.now(),
    dueAt: n,
    streak: 0,
  });
  await page.evaluate(
    tasks => localStorage.setItem('schach9x9_own_mistakes', JSON.stringify(tasks)),
    [task(1), task(2)]
  );
  await openApp(page, baseUrl);
  await startMode(page, 'puzzle');
  await page.evaluate(() => window.game.gameController.startOwnMistakePractice());
  const status = () =>
    page.evaluate(() => document.getElementById('puzzle-status')?.textContent?.trim());
  await play(page, [8, 3, 8, 0]);
  await page.waitForTimeout(100);
  await checkBoard(page, report, 'eigener Fehler, wieder derselbe Zug');
  const rook = await page.evaluate(() => window.game.board[8][3]?.type);
  if (rook !== 'r') report('Falscher Zug bleibt auf dem Brett', { rook });
  // Ein Zug, der nicht in der Liste steht, wird nachgerechnet.
  await play(page, [8, 6, 8, 7]);
  const checked = await until(page, () => !window.game.ownMistakePractice.checking, null, 15000);
  if (!checked) return report('Prüfung eigener Fehler endet nicht', { status: await status() });
  for (let n = 0; n < 2; n++) {
    await play(page, [8, 3, 4, 3]);
    if (!(await until(page, () => window.game.puzzleState?.solved, null, 3000))) {
      return report('Richtige Lösung zählt nicht', { n, status: await status() });
    }
    await checkBoard(page, report, 'eigener Fehler gelöst');
    count('Aufgaben gelöst');
    await page.evaluate(() => window.game.gameController.nextPuzzle());
    await page.waitForTimeout(60);
  }
  const due = await page.evaluate(
    () =>
      JSON.parse(localStorage.getItem('schach9x9_own_mistakes')).filter(m => m.dueAt <= Date.now())
        .length
  );
  if (due) report('Gelöste Aufgaben bleiben fällig', { due });
}

const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

export const areas = [
  { name: 'Puzzles', run: puzzles },
  { name: 'Puzzles mit Animation', run: puzzles, storage: { disable_animations: 'false' } },
  { name: 'Tagespuzzle', run: dailyPuzzle },
  { name: 'Eröffnungstrainer', run: trainer },
  { name: 'Eigene Fehler', run: ownMistakes },
  { name: 'Uhr', run: clock },
  { name: '3D-Ansicht', run: view3D },
  { name: '3D mit Animation', run: view3D, storage: { disable_animations: 'false' } },
  { name: 'Handy', run: phone, context: PHONE },
  { name: 'Handy klein', run: phone, context: { ...PHONE, viewport: { width: 360, height: 640 } } },
];
