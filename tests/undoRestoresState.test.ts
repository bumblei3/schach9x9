import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Game, PHASES } from '../js/gameEngine.js';
import { MoveController } from '../js/moveController.js';
import * as UI from '../js/ui.js';

vi.mock('../js/ui.js', async original => {
  const real = await original<typeof import('../js/ui.js')>();
  const stubs = Object.fromEntries(
    Object.entries(real).map(([name, value]) => [
      name,
      typeof value === 'function' ? vi.fn() : value,
    ])
  );
  return { ...stubs, animateMove: vi.fn().mockResolvedValue(undefined) };
});
vi.mock('../js/sounds.js', () => ({
  soundManager: new Proxy({}, { get: () => () => {} }),
}));

/** Fester Zufall: Jeder Lauf spielt dieselben Partien. */
function randomFrom(seed: number): () => number {
  return () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

function start(mode: string): any {
  const game = new Game(0, mode as any) as any;
  game.phase = PHASES.PLAY;
  game.isAI = false;
  game.clockEnabled = false;
  game.log = () => {};
  game.moveController = new MoveController(game);
  return game;
}

const legal = (game: any): string[] =>
  game
    .getAllLegalMoves(game.turn)
    .map((m: any) => `${m.from.r},${m.from.c}-${m.to.r},${m.to.c}`)
    .sort();

/** Alles, was nach dem Zurücknehmen wieder gleich sein muss. */
const snapshot = (game: any) => ({
  board: game.board.map((row: any[]) => row.map(p => p && [p.color, p.type, !!p.hasMoved].join())),
  legal: legal(game),
  turn: game.turn,
  phase: game.phase,
  halfMoveClock: game.halfMoveClock,
  positions: [...game.positionHistory],
  captured: JSON.stringify(
    ['white', 'black'].map(c => game.capturedPieces[c].map((p: any) => p.type))
  ),
});

const play = (game: any, from: [number, number], to: [number, number], promotion?: string) =>
  game.moveController.executeMove(
    { r: from[0], c: from[1] },
    { r: to[0], c: to[1] },
    false,
    promotion
  );

describe('Zurücknehmen stellt den Stand vor dem Zug her', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });
  afterEach(() => vi.clearAllMocks());

  test.each(['classic', 'standard8x8'])('Zufallspartien rückwärts: %s', async mode => {
    const random = randomFrom(4711);
    for (let round = 0; round < 6; round++) {
      const game = start(mode);
      const stack: ReturnType<typeof snapshot>[] = [];
      while (game.phase === PHASES.PLAY && stack.length < 90) {
        const moves = game.getAllLegalMoves(game.turn);
        const captures = moves.filter((m: any) => game.board[m.to.r][m.to.c]);
        const pool = captures.length && random() < 0.4 ? captures : moves;
        const move = pool[Math.floor(random() * pool.length)];
        stack.push(snapshot(game));
        await play(game, [move.from.r, move.from.c], [move.to.r, move.to.c], 'q');
      }
      while (stack.length) {
        game.moveController.undoMove();
        expect(snapshot(game)).toEqual(stack.pop());
      }
      expect(game.moveHistory).toHaveLength(0);
    }
  });

  test('ein zurückgenommener Schlagzug nimmt dem Turm nicht die Rochade', async () => {
    const game = start('standard8x8');
    game.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    const put = (r: number, c: number, type: string, color: string, hasMoved = false) =>
      (game.board[r][c] = { type, color, hasMoved });
    put(7, 4, 'k', 'white');
    put(7, 7, 'r', 'white');
    put(6, 0, 'p', 'white');
    put(0, 3, 'k', 'black');
    put(4, 4, 'b', 'black', true);
    const castles = () => legal(game).includes('7,4-7,6');
    expect(castles()).toBe(true);

    game.turn = 'black';
    await play(game, [4, 4], [7, 7]);
    game.moveController.undoMove();
    game.turn = 'white';
    expect(castles()).toBe(true);
  });

  test('En passant bleibt nach dem Zurücknehmen möglich', async () => {
    const game = start('standard8x8');
    await play(game, [6, 4], [4, 4]);
    await play(game, [1, 0], [2, 0]);
    await play(game, [4, 4], [3, 4]);
    await play(game, [1, 3], [3, 3]);
    expect(legal(game)).toContain('3,4-2,3');
    await play(game, [6, 7], [5, 7]);
    game.moveController.undoMove();
    expect(legal(game)).toContain('3,4-2,3');
  });

  test('Remis durch Wiederholung gilt auch nach dem Zurücknehmen', async () => {
    const game = start('standard8x8');
    const shuffle = async () => {
      await play(game, [7, 6], [5, 5]);
      await play(game, [0, 6], [2, 5]);
      await play(game, [5, 5], [7, 6]);
      await play(game, [2, 5], [0, 6]);
    };
    await shuffle();
    await shuffle();
    game.moveController.undoMove();
    expect(game.phase).toBe(PHASES.PLAY);
    await play(game, [2, 5], [0, 6]);
    await play(game, [7, 6], [5, 5]);
    expect(game.phase).toBe(PHASES.GAME_OVER);
    expect(game.winner).toBe('draw');
  });

  test('nach der Umwandlung wird die neue Figur gezeichnet', async () => {
    const game = start('standard8x8');
    game.board = Array.from({ length: 8 }, () => Array(8).fill(null));
    game.board[7][4] = { type: 'k', color: 'white', hasMoved: true };
    game.board[3][0] = { type: 'k', color: 'black', hasMoved: true };
    game.board[1][7] = { type: 'p', color: 'white', hasMoved: true };
    const drawn: string[] = [];
    vi.mocked(UI.renderBoard).mockImplementation((g: any) => {
      drawn.push(g.board[0][7]?.type);
    });
    game.tutorController = { checkBlunder: async () => expect(drawn.at(-1)).toBe('q') };
    await play(game, [1, 7], [0, 7], 'q');
    expect(drawn.at(-1)).toBe('q');
    expect.assertions(2);
  });
});
