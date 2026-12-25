/**
 * Ungeduldiger Bot: klickt, nimmt zurück, lädt und wechselt den Modus mitten im Zug.
 * Danach muss der Spielstand in sich stimmen.
 */
import { boardMismatch, openApp, presetStorage, startMode, until } from './shared.mjs';

export const variants = [
  { name: 'eilig classic', mode: 'classic' },
  { name: 'eilig 8×8', mode: 'standard8x8' },
  { name: 'eilig classic mit Schwarz', mode: 'classic', color: 'black' },
  { name: 'eilig 8×8 mit Schwarz', mode: 'standard8x8', color: 'black' },
  { name: 'eilig mit Animation', mode: 'classic', animate: true },
  { name: 'eilig 8×8 mit Animation', mode: 'standard8x8', animate: true },
  { name: 'eilig mit Moduswechsel', mode: 'classic', switchMode: true },
  { name: 'eilig, Wechsel und Animation', mode: 'standard8x8', switchMode: true, animate: true },
  { name: 'eilig ohne Tutor', mode: 'classic', tutor: 'OFF' },
];

const clickButton = (page, id) => page.evaluate(name => document.getElementById(name)?.click(), id);

/** Eine zufällige Aktion, ohne auf ihr Ende zu warten. Liefert ihren Namen. */
async function act(page, random, variant) {
  const x = random();
  if (x < 0.5) {
    await page.evaluate(
      ([pick, again]) => {
        const g = window.game;
        if (g.phase !== 'PLAY') return;
        const moves = g.getAllLegalMoves(g.playerColor);
        if (!moves.length) return;
        const move = moves[Math.floor(pick * moves.length)];
        const click = s =>
          document.querySelector(`#board .cell[data-r="${s.r}"][data-c="${s.c}"]`)?.click();
        click(move.from);
        click(move.to);
        if (again) click(move.to);
      },
      [random(), random() < 0.2]
    );
    return 'Zug';
  }
  if (x < 0.68) {
    await page.keyboard.press('u');
    return 'zurück';
  }
  if (x < 0.76) {
    await clickButton(page, 'redo-btn');
    return 'wiederholen';
  }
  if (x < 0.84) {
    await clickButton(page, 'hint-btn');
    return 'Tipp';
  }
  if (x < 0.88) {
    await page.evaluate(() => {
      window.game.gameController.saveGame();
      window.game.gameController.loadGame();
    });
    return 'speichern und laden';
  }
  if (x < 0.91 && variant.switchMode) {
    const mode = random() < 0.5 ? 'classic' : 'standard8x8';
    await startMode(page, mode);
    return `Modus ${mode}`;
  }
  if (x < 0.94) {
    await page.evaluate(() => window.game.gameController.enterAnalysisMode());
    await page.waitForTimeout(Math.floor(random() * 80));
    await page.evaluate(() => window.game.gameController.exitAnalysisMode());
    return 'Analyse';
  }
  await page.waitForTimeout(Math.floor(random() * 250));
  return 'warten';
}

/** Beantwortet offene Dialoge und wartet, bis der Spieler in Ruhe am Zug ist. */
const settle = (page, confirm) =>
  until(
    page,
    first => {
      const g = window.game;
      const open = selector => [...document.querySelectorAll(selector)].filter(b => b.offsetParent);
      const press = button => {
        button.click();
        window.botQuiet = 0;
        return false;
      };
      const promotion = open('#promotion-options button');
      if (promotion.length) return press(promotion[0]);
      const modal = open('#modal-actions button');
      if (modal.length) return press(first ? modal[0] : modal.at(-1));
      const offer = open('#decline-draw-btn');
      if (offer.length) return press(offer[0]);
      if (g.phase !== 'PLAY') return true;
      const running =
        g.isAnimating ||
        g.replayingReply ||
        g.moveController.checkingMove ||
        (g.activeMove && g.activeMove === g.moveHistory);
      window.botQuiet = !running && g.turn === g.playerColor ? (window.botQuiet ?? 0) + 1 : 0;
      return window.botQuiet > 8;
    },
    confirm,
    20000
  );

/** Widersprüche im Spielstand, leer wenn alles zusammenpasst. */
const contradictions = page =>
  page.evaluate(() => {
    window.botQuiet = 0;
    const g = window.game;
    const wrong = [];
    if (g.activeMove && g.activeMove === g.moveHistory) return wrong;
    const history = g.moveHistory;
    for (const color of ['white', 'black']) {
      const kings = g.board.flat().filter(p => p?.type === 'k' && p.color === color).length;
      if (kings !== 1) wrong.push(`${kings} Könige: ${color}`);
    }
    history.forEach((m, i) => {
      if (i && m.piece.color === history[i - 1].piece.color) {
        wrong.push(`${m.piece.color} zieht zweimal, Zug ${i}`);
      }
    });
    if (g.phase !== 'PLAY') return wrong;
    const next = history.at(-1)?.piece.color === 'white' ? 'black' : 'white';
    if (g.turn !== next) wrong.push(`${g.turn} am Zug statt ${next}`);
    if (g.positionHistory.length !== history.length) {
      wrong.push(`${g.positionHistory.length} Stellungen bei ${history.length} Zügen`);
    }
    const captures = history.filter(m => m.captured || m.isEnPassant).length;
    const listed = g.capturedPieces.white.length + g.capturedPieces.black.length;
    if (captures !== listed) wrong.push(`${listed} geschlagene Figuren statt ${captures}`);
    return wrong;
  });

export async function rushGame({ page, baseUrl, random, report, over, count, log }, variant) {
  await presetStorage(page, {
    chess_player_color: variant.color ?? 'white',
    ki_mentor_level: variant.tutor ?? 'STANDARD',
    disable_animations: variant.animate ? 'false' : 'true',
  });
  await openApp(page, baseUrl);
  await startMode(page, variant.mode);
  if (!(await until(page, () => window.game?.phase === 'PLAY'))) {
    return report('Partie startet nicht', {});
  }
  for (let round = 0; round < 60 && !over(); round++) {
    for (let burst = Math.floor(random() * 4); burst >= 0; burst--) {
      log.push(await act(page, random, variant));
      count('Aktionen');
      if (random() < 0.5) await page.waitForTimeout(Math.floor(random() * 60));
    }
    const recent = log.slice(-8);
    if (!(await settle(page, random() < 0.5))) {
      const state = await page.evaluate(() => {
        const { turn, playerColor, isAnimating, replayingReply, phase, moveHistory } = window.game;
        return { turn, playerColor, isAnimating, replayingReply, phase, n: moveHistory.length };
      });
      return report('Spiel bleibt hängen', { recent, state });
    }
    const wrong = await boardMismatch(page);
    if (wrong.length) report('Brett zeigt etwas anderes', { wrong, recent });
    const broken = await contradictions(page);
    if (broken.length) return report('Spielstand unstimmig', { broken, recent });
    count('Prüfungen');
    if ((await page.evaluate(() => window.game.phase)) !== 'PLAY') return;
  }
}
