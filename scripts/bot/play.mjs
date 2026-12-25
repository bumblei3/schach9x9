/**
 * Geduldiger Bot: spielt ganze Partien in allen Modi, nimmt zurück, wiederholt,
 * speichert, lädt neu und vergleicht danach den kompletten Spielstand.
 */
import {
  boardMismatch,
  clickCell,
  difference,
  openApp,
  presetStorage,
  snapshot,
  startMode,
  until,
} from './shared.mjs';

const LEVELS = [
  'peasant_revolt',
  'bandit_ambush',
  'skirmish_bridge',
  'boss_1',
  'knight_mission',
  'final_battle',
  'endgame_rook',
  'endgame_queen',
  'endgame_pawn',
  'endgame_bishops',
  'endgame_exchange',
  'archbishop_gabel',
  'chancellor_xray',
  'angel_vs_queen',
  'nightrider_lines',
  'fairy_battle',
  'boss_emperor_return',
  'archbishop_solo',
  'chancellor_lines',
  'angel_storm',
  'nightrider_speed',
  'fairy_synergy',
  'fairy_master',
  'archbishop_fork',
  'chancellor_xray_2',
  'angel_battery',
  'nightrider_fork',
  'archbishop_chancellor_duo',
  'angel_endgame',
  'fairy_sacrifice',
];

export const variants = [
  { name: 'classic zu zweit', mode: 'classic', hotseat: true },
  { name: '8×8 zu zweit', mode: 'standard8x8', hotseat: true },
  { name: 'classic mit Weiß', mode: 'classic' },
  { name: 'classic mit Schwarz', mode: 'classic', color: 'black' },
  { name: '8×8 mit Weiß', mode: 'standard8x8' },
  { name: '8×8 mit Schwarz', mode: 'standard8x8', color: 'black' },
  { name: 'Aufbau', mode: 'setup', points: 20 },
  { name: 'Aufbau zu zweit', mode: 'setup', points: 25, hotseat: true },
  { name: 'Kreuz', mode: 'cross', points: 20 },
  { name: 'Kreuz zu zweit', mode: 'cross', points: 25, hotseat: true },
  { name: 'Verbessern', mode: 'upgrade', points: 15 },
  { name: 'Verbessern 8×8', mode: 'upgrade8x8', points: 15 },
  ...LEVELS.map(level => ({ name: `Kampagne ${level}`, level })),
];

/** König setzen, zufällig einkaufen, bestätigen, bis die Partie läuft. */
async function setUp(page, variant, random) {
  for (let i = 0; i < 60; i++) {
    const phase = await page.evaluate(() => window.game?.phase);
    if (phase === 'PLAY') return true;
    if (phase === 'SETUP_WHITE_KING') {
      const size = await page.evaluate(() => window.game.boardSize);
      const col = variant.mode === 'cross' ? 4 : [1, 4, 7][Math.floor(random() * 3)];
      await clickCell(page, size - 2, col);
    } else if (phase === 'SETUP_WHITE_PIECES') {
      await page.evaluate(
        picks => {
          const { game } = window;
          const shop = game.gameController;
          const first = game.whiteCorridor ?? 0;
          for (let i = 0; i < 9; i++) {
            const r = game.boardSize - 3 + Math.floor(i / 3);
            const c = first + (i % 3);
            // Stand der gegnerische König im Schach, wird umgekauft: ohne Auswahl heißt verkaufen.
            if (game.board[r][c]) shop.placeShopPiece(r, c);
            if (game.board[r][c]) continue;
            shop.selectShopPiece(picks[i]);
            if (game.selectedShopPiece) shop.placeShopPiece(r, c);
          }
          shop.finishSetupPhase();
        },
        Array.from({ length: 9 }, () => 'qacerbnjppp'[Math.floor(random() * 11)])
      );
    } else if (phase?.startsWith('SETUP_WHITE')) {
      await page.evaluate(() => window.game.gameController.finishSetupPhase());
    }
    await page.waitForTimeout(150);
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('#modal-actions button')];
      buttons
        .filter(b => b.offsetParent)
        .at(-1)
        ?.click();
    });
  }
  return false;
}

/** Zurücknehmen und wiederholen: Beide Stände müssen genau stimmen. */
async function undoAndRedo(page, ready, before, now, report) {
  await page.evaluate(() => window.game.gameController.undoMove());
  await until(page, n => window.game.moveHistory.length < n, now.moves);
  await ready();
  const undone = difference(before.state, await snapshot(page));
  if (undone) report('Zurücknehmen stellt nicht alles her', { zug: before.move, undone });
  const wrong = await boardMismatch(page);
  if (wrong.length) report('Brett nach dem Zurücknehmen falsch', wrong);

  await page.evaluate(() => window.game.gameController.redoMove());
  await until(page, n => window.game.moveHistory.length >= n, now.moves);
  await ready();
  await page.waitForTimeout(40);
  const redone = difference(now, await snapshot(page));
  if (redone) report('Wiederholen weicht ab', { zug: before.move, redone });
  return !redone;
}

async function saveAndContinue({ page, baseUrl, report }, variant, ready, now) {
  await page.evaluate(() => window.game.gameController.autoSave());
  await openApp(page, baseUrl);
  const button = page.locator('#main-menu-continue-btn');
  if (!(await button.isVisible().catch(() => false))) {
    report('„Weiterspielen“ fehlt', { phase: now.phase });
    return false;
  }
  await button.click();
  await until(
    page,
    () => window.game && !document.querySelector('#main-menu')?.classList.contains('active')
  );
  await ready();
  const changed = difference(now, await snapshot(page));
  if (changed) report('Weiterspielen weicht ab', changed);
  const isAI = await page.evaluate(() => window.game.isAI);
  if (isAI === !!variant.hotseat) report('Weiterspielen: Gegner vertauscht', { isAI });
  await page.evaluate(() => (window.game.clockEnabled = false));
  return true;
}

export async function playGame({ page, baseUrl, random, report, over, count }, variant) {
  const me = variant.color ?? 'white';
  await presetStorage(page, { chess_player_color: me });
  await openApp(page, baseUrl);
  if (variant.level) {
    await page.evaluate(id => window.app.startCampaignLevel(id), variant.level);
  } else {
    await startMode(page, variant.mode, variant.points);
  }
  if (!(await setUp(page, variant, random))) {
    return report('Partie startet nicht', await page.evaluate(() => window.game?.phase));
  }
  await page.evaluate(hotseat => {
    if (hotseat) window.game.isAI = false;
    window.game.clockEnabled = false;
  }, !!variant.hotseat);

  const ready = () =>
    until(
      page,
      ([hotseat, color]) => {
        const g = window.game;
        const running = g.isAnimating || (g.activeMove && g.activeMove === g.moveHistory);
        return g.phase !== 'PLAY' || (!running && (hotseat || g.turn === color));
      },
      [!!variant.hotseat, me],
      20000
    );

  const stack = [];
  for (let step = 0; step < 220 && !over(); step++) {
    if (!(await ready())) return report('Computer zieht nicht', await snapshot(page));
    await page.evaluate(() => {
      const offer = document.querySelector('#draw-offer-overlay');
      if (offer?.offsetParent) document.querySelector('#decline-draw-btn')?.click();
    });
    const now = await snapshot(page);
    const wrong = await boardMismatch(page);
    if (wrong.length) report('Brett zeigt etwas anderes', { wrong, moves: now.moves });
    const pieces = now.board.join(' ').split(' ');
    for (const king of ['wk', 'bk']) {
      const n = pieces.filter(p => p === king).length;
      if (n !== 1) report('Königszahl falsch', { king, n, moves: now.moves });
    }
    if (now.phase !== 'PLAY') {
      count('Partien zu Ende');
      return;
    }
    if (!now.legal.length) return report('Keine Züge, aber die Partie läuft', now);

    const choice = random();
    if (choice < 0.18 && stack.length) {
      if (!(await undoAndRedo(page, ready, stack.at(-1), now, report))) stack.length = 0;
      count('zurückgenommen');
      continue;
    }
    if (choice < 0.22) {
      if (!(await saveAndContinue({ page, baseUrl, report }, variant, ready, now))) return;
      count('geladen');
      stack.length = 0;
      continue;
    }

    const at = square => now.board[square[0]].split(' ')[square[1]];
    const squares = move => move.split('-').map(s => s.split(',').map(Number));
    const captures = now.legal.filter(m => at(squares(m)[1]) !== '.');
    const pool = captures.length && random() < 0.45 ? captures : now.legal;
    const move = pool[Math.floor(random() * pool.length)];
    const [from, to] = squares(move);
    await clickCell(page, ...from);
    await until(
      page,
      ([r, c]) => window.game.selectedSquare?.r === r && window.game.selectedSquare?.c === c,
      from,
      2000
    );
    await clickCell(page, ...to);
    const moved = await until(
      page,
      n => {
        const options = [...document.querySelectorAll('#promotion-options button')];
        options.find(b => b.offsetParent)?.click();
        return window.game.moveHistory.length > n || window.game.phase !== 'PLAY';
      },
      now.moves
    );
    if (!moved) {
      return report('Erlaubter Zug wird nicht angenommen', { move, piece: at(from), now });
    }
    stack.push({ state: now, move: `${at(from)} ${move} x${at(to)}` });
    count('Züge');
  }
}
