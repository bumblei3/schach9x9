import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AIController } from '../js/aiController.js';
import { convertBoardToInt, getAllLegalMoves } from '../js/aiEngine.js';
import { getAllLegalMoves as engineMoves, resetRules, setRules } from '../js/ai/MoveGenerator.js';
import { rulesFromPosition } from '../js/ai/ruleState.js';
import { Game } from '../js/gameEngine.js';
import { MoveController } from '../js/moveController.js';
import { analyzePlayerMovePreExecution, findBetterAlternative } from '../js/tutor/MoveAnalyzer.js';
import { PHASES } from '../js/config.js';

vi.mock('../js/ui.js', () => ({
  renderBoard: vi.fn(),
  showToast: vi.fn(),
  getPieceText: vi.fn(() => ''),
}));

const key = (m: any) => `${m.from.r},${m.from.c}-${m.to.r},${m.to.c}`;
const sq = (i: number) => ({ r: Math.floor(i / 9), c: i % 9 });

/** Klassische Stellung nach einem Einzelschritt beider Seiten auf der e-Linie. */
function afterSingleSteps(): any {
  const game = new Game(0, 'classic' as any) as any;
  for (const [from, to] of [
    [7, 6],
    [1, 2],
  ]) {
    game.board[to][4] = game.board[from][4];
    game.board[to][4].hasMoved = true;
    game.board[from][4] = null;
  }
  return game;
}

describe('kein zweiter Doppelschritt', () => {
  beforeEach(() => resetRules());

  test.each(['white', 'black'] as const)(
    '%s: Engine kennt dieselben Bauernzüge wie das Spiel',
    color => {
      const game = afterSingleSteps();
      const legal = game.getAllLegalMoves(color).map(key).sort();
      expect(getAllLegalMoves(game.board, color).map(key).sort()).toEqual(legal);

      setRules(rulesFromPosition(game.board));
      const engine = engineMoves(convertBoardToInt(game.board) as any, color)
        .map((m: any) => key({ from: sq(m.from), to: sq(m.to) }))
        .sort();
      expect(engine).toEqual(legal);
    }
  );

  test('ungezogene Bauern auf der dritten Reihe dürfen weiter doppelt ziehen (Aufstellung)', () => {
    const game = afterSingleSteps();
    game.board[2][4].hasMoved = false;
    expect(getAllLegalMoves(game.board, 'black').map(key)).toContain('2,4-4,4');
  });

  test('En passant ausprobieren verändert das Brett nicht', () => {
    const game = new Game(0, 'classic' as any) as any;
    game.board = game.board.map((row: unknown[]) => row.map(() => null));
    game.board[8][4] = { type: 'k', color: 'white', hasMoved: false };
    game.board[0][4] = { type: 'k', color: 'black', hasMoved: false };
    const white = (game.board[3][4] = { type: 'p', color: 'white', hasMoved: true });
    const pawn = (game.board[3][5] = { type: 'p', color: 'black', hasMoved: true });
    game.lastMove = {
      from: { r: 1, c: 5 },
      to: { r: 3, c: 5 },
      piece: pawn,
      isDoublePawnPush: true,
    };

    expect(game.getValidMoves(3, 4, white)).toContainEqual({ r: 2, c: 5 });
    expect(game.board[3][5]).toBe(pawn);

    // Während der Schlag-Animation ist der Bauer schon weg und bleibt es auch.
    game.board[3][5] = null;
    game.getValidMoves(3, 4, white);
    expect(game.board[3][5]).toBeNull();
  });

  test('das Eröffnungsbuch enthält keinen verbotenen Doppelschritt', () => {
    const { positions } = JSON.parse(readFileSync('public/opening-book.json', 'utf8'));
    const bad: string[] = [];
    for (const [board, entry] of Object.entries<any>(positions)) {
      for (const move of entry.moves) {
        const at = (move.from.r * 9 + move.from.c) * 2;
        const piece = board.slice(at, at + 2);
        const start = piece === 'wp' ? 7 : 1;
        const isDouble = Math.abs(move.from.r - move.to.r) === 2;
        if (piece[1] === 'p' && isDouble && move.from.r !== start) bad.push(key(move));
      }
      expect(entry.moves.length).toBeGreaterThan(0);
    }
    expect(bad).toEqual([]);
  });

  test('ein verbotener Computerzug wird durch einen gültigen ersetzt', () => {
    const game = afterSingleSteps();
    game.turn = 'black';
    const ai = new AIController(game) as any;
    const good = { move: { from: { r: 1, c: 0 }, to: { r: 3, c: 0 } }, score: 0 };
    expect(ai.legalResult(good)).toBe(good);
    const bad = ai.legalResult({ move: { from: { r: 2, c: 4 }, to: { r: 4, c: 4 } }, score: 0 });
    expect(game.getAllLegalMoves('black').map(key)).toContain(key(bad.move));
  });
});

describe('Tutor rechnet auf einer Kopie', () => {
  test('Zugprüfung und Alternativsuche fassen das echte Brett nicht an', async () => {
    const game = afterSingleSteps();
    Object.assign(game, { phase: PHASES.PLAY, kiMentorEnabled: true });
    const before = JSON.stringify(game.board);

    const check = analyzePlayerMovePreExecution(game, { from: { r: 8, c: 3 }, to: { r: 4, c: 7 } });
    for (let i = 0; i < 5; i++) {
      expect(JSON.stringify(game.board)).toBe(before);
      await Promise.resolve();
    }
    await check;

    const search = findBetterAlternative(
      game,
      { from: { r: 7, c: 4 }, to: { r: 6, c: 4 } } as any,
      'white',
      null
    );
    expect(JSON.stringify(game.board)).toBe(before);
    await search;
    expect(JSON.stringify(game.board)).toBe(before);
  });

  test('ein zweiter Klick während der Prüfung führt den Zug nicht doppelt aus', async () => {
    const game = new Game(0, 'classic' as any) as any;
    let finish: (_: null) => void = () => {};
    game.kiMentorEnabled = true;
    game.tutorController = {
      analyzePlayerMovePreExecution: vi.fn(() => new Promise(resolve => (finish = resolve))),
    };
    const moves = new MoveController(game);
    moves.executeMove = vi.fn(async () => {});

    await moves.handlePlayClick(7, 4);
    const first = moves.handlePlayClick(5, 4);
    await moves.handlePlayClick(5, 4);
    finish(null);
    await first;
    expect(game.tutorController.analyzePlayerMovePreExecution).toHaveBeenCalledTimes(1);
    expect(moves.executeMove).toHaveBeenCalledTimes(1);
  });
});
