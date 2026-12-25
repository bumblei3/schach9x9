import { beforeEach, describe, expect, test, vi } from 'vitest';
import { checkMove } from '../../js/tutor/moveCheck.js';
import {
  analyzePlayerMovePreExecution,
  checkBlunder,
  showBlunderWarning,
} from '../../js/tutor/MoveAnalyzer.js';
import { Game } from '../../js/gameEngine.js';
import { PHASES } from '../../js/config.js';

const queenMove = { from: { r: 8, c: 3 }, to: { r: 4, c: 3 } };
const quiet = { from: { r: 7, c: 0 }, to: { r: 6, c: 0 } };
const takesQueen = { from: { r: 3, c: 4 }, to: { r: 4, c: 3 } };

/** Dd1–d5 stellt die Dame auf ein Feld, das der Bauer e6 schlägt. */
function hangingQueen(loss: number): any {
  const game = new Game(0, 'classic' as any) as any;
  game.board = game.board.map((row: unknown[]) => row.map(() => null));
  const put = (r: number, c: number, type: string, color: string) =>
    (game.board[r][c] = { type, color, hasMoved: true });
  put(8, 4, 'k', 'white');
  put(8, 3, 'q', 'white');
  put(7, 0, 'p', 'white');
  put(0, 4, 'k', 'black');
  put(3, 4, 'p', 'black');
  Object.assign(game, { phase: PHASES.PLAY, kiMentorEnabled: true, mentorLevel: 'STANDARD' });
  game.aiController = {
    quickSearch: vi.fn(async ({ color }: any) =>
      color === 'white'
        ? [
            { move: quiet, score: 500 },
            { move: queenMove, score: 500 - loss },
          ]
        : [{ move: takesQueen, score: 400 }]
    ),
  };
  return game;
}

const remember = (game: any): void => {
  game.beforeMove = { board: game.board.map((row: unknown[]) => [...row]), lastMove: null };
};

describe('Zugprüfung per Suche', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="generic-modal" class="hidden"><h2 id="modal-title"></h2>
      <div id="modal-message"></div><div id="modal-actions"></div></div>`;
  });

  test('nennt Verlust, besten Zug und Grund', async () => {
    const game = hangingQueen(900);
    const check = await checkMove(game.aiController.quickSearch, game.board, null, queenMove);
    expect(check).toMatchObject({ loss: 900, best: quiet });
    expect(check!.why).toBe('Darauf schlägt e6–d5 deine Dame.');
    expect(game.board[8][3].type).toBe('q');
  });

  test('Rochade, En passant und Umwandlung: der Gegner rechnet mit der echten Stellung', async () => {
    const empty = (size: number): any[][] =>
      Array.from({ length: size }, () => Array(size).fill(null));
    const replyBoard = async (board: any[][], move: any): Promise<any[][]> => {
      const search = vi.fn(async (_request: any) => []);
      await checkMove(search, board, null, move);
      return search.mock.calls.find(([r]) => r.color === 'black')![0].board;
    };

    const castle = empty(8);
    castle[7][4] = { type: 'k', color: 'white' };
    castle[7][7] = { type: 'r', color: 'white' };
    const castled = await replyBoard(castle, { from: { r: 7, c: 4 }, to: { r: 7, c: 6 } });
    expect(castled[7].map(p => p?.type ?? '.').join('')).toBe('.....rk.');

    const passant = empty(8);
    passant[3][4] = { type: 'p', color: 'white' };
    passant[3][5] = { type: 'p', color: 'black' };
    const taken = await replyBoard(passant, { from: { r: 3, c: 4 }, to: { r: 2, c: 5 } });
    expect(taken.flat().filter(Boolean)).toHaveLength(1);

    const promotion = empty(8);
    promotion[1][0] = { type: 'p', color: 'white' };
    const move = { from: { r: 1, c: 0 }, to: { r: 0, c: 0 }, promotion: 'n' };
    expect((await replyBoard(promotion, move))[0][0].type).toBe('n');
  });

  test('bei der Umwandlung zählt die gewählte Figur', async () => {
    const board: any[][] = Array.from({ length: 8 }, () => Array(8).fill(null));
    board[1][0] = { type: 'p', color: 'white' };
    const step = { from: { r: 1, c: 0 }, to: { r: 0, c: 0 } };
    const search = vi.fn(async ({ color }: any) =>
      color === 'black'
        ? []
        : [
            { move: { ...step, promotion: 'q' }, score: 900 },
            { move: { ...step, promotion: 'n' }, score: 300 },
          ]
    );
    expect((await checkMove(search as any, board, null, { ...step, promotion: 'n' }))!.loss).toBe(
      600
    );
    expect((await checkMove(search as any, board, null, { ...step, promotion: 'q' }))!.loss).toBe(
      0
    );
  });

  test('ein kurzer Blick findet Fehler, die auf dem Brett harmlos aussehen', async () => {
    // Der Bauernzug lässt nichts hängen, die Schätzung sieht keinen Verlust.
    const game = hangingQueen(0);
    const scores = [
      { move: queenMove, score: 500 },
      { move: quiet, score: 0 },
    ];
    game.aiController.quickSearch = vi.fn(async () => scores);
    expect(await analyzePlayerMovePreExecution(game, quiet)).toMatchObject({
      check: { loss: 500, best: queenMove },
    });
  });

  test('warnt auch auf 8×8, wenn die Suche einen groben Fehler sieht', async () => {
    const game = new Game(0, 'standard8x8' as any) as any;
    Object.assign(game, { phase: PHASES.PLAY, kiMentorEnabled: true, mentorLevel: 'STANDARD' });
    const played = { from: { r: 6, c: 0 }, to: { r: 5, c: 0 } };
    const best = { from: { r: 6, c: 4 }, to: { r: 4, c: 4 } };
    const search = (loss: number) =>
      vi.fn(async () => [
        { move: best, score: 30 },
        { move: played, score: 30 - loss },
      ]);
    game.aiController = { quickSearch: search(900) };
    expect(await analyzePlayerMovePreExecution(game, played)).toMatchObject({
      check: { loss: 900, best },
    });
    game.aiController = { quickSearch: search(20) };
    expect(await analyzePlayerMovePreExecution(game, played)).toBeNull();
  });

  test('sieht der kurze Blick keinen Verlust, bleibt es bei einer Suche', async () => {
    const game = hangingQueen(0);
    expect(await analyzePlayerMovePreExecution(game, queenMove)).toBeNull();
    expect(game.aiController.quickSearch).toHaveBeenCalledTimes(1);
  });

  test('die Suche verhindert Fehlalarme der schnellen Schätzung', async () => {
    const game = hangingQueen(0);
    expect(await analyzePlayerMovePreExecution(game, queenMove)).toBeNull();
    expect(game.aiController.quickSearch).toHaveBeenCalled();
  });

  test('das Fenster zeigt nur Grund und Preis, „Anderen Zug suchen“ zuerst', async () => {
    const game = hangingQueen(900);
    const analysis = await analyzePlayerMovePreExecution(game, queenMove);
    const proceed = vi.fn();
    showBlunderWarning(game, analysis!, proceed);

    const text = [...document.querySelectorAll('#modal-message p')].map(p => p.textContent);
    expect(text).toEqual([
      'Darauf schlägt e6–d5 deine Dame.',
      'Gegenüber dem besten Zug kostet das etwa 9 Bauern.',
    ]);
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('#modal-actions button')];
    expect(buttons.map(b => b.textContent)).toEqual(['Anderen Zug suchen', 'Trotzdem ziehen']);
    buttons[1].click();
    expect(proceed).toHaveBeenCalledTimes(1);
  });

  test('nach „Trotzdem ziehen“ fragt der Tutor nicht noch einmal', async () => {
    const game = hangingQueen(900);
    await analyzePlayerMovePreExecution(game, queenMove);
    remember(game);
    game.board[4][3] = game.board[8][3];
    game.board[8][3] = null;
    const showWarning = vi.fn();
    await checkBlunder(game, { showBlunderWarning: showWarning }, {
      ...queenMove,
      piece: { type: 'q', color: 'white' },
      evalScore: -500,
    } as any);
    expect(showWarning).not.toHaveBeenCalled();
    // Das Feld neben dem Brett nennt denselben Grund und den besten Zug.
    const panel = document.getElementById('tutor-feedback')!.textContent!;
    expect(panel).toContain('Darauf schlägt e6–d5 deine Dame.');
    expect(panel).toContain('a2');
  });

  test('was der Gegner vorher geschlagen hat, zählt nicht als eigener Fehler', async () => {
    const game = hangingQueen(0);
    game.aiController = undefined;
    game.lastEval = 900;
    game.evalBeforeMove = 0;
    game.board[6][0] = game.board[7][0];
    game.board[7][0] = null;
    const showWarning = vi.fn();
    await checkBlunder(game, { showBlunderWarning: showWarning }, {
      ...quiet,
      piece: { type: 'p', color: 'white' },
      evalScore: 0,
    } as any);
    expect(showWarning).not.toHaveBeenCalled();
    expect(game.stats.accuracies.at(-1)).toBe(100);
  });

  test('lobt einen Zug nicht nur, weil die Schätzung ihn gut findet', async () => {
    const game = hangingQueen(250);
    game.evalBeforeMove = 0;
    remember(game);
    game.board[4][3] = game.board[8][3];
    game.board[8][3] = null;
    await checkBlunder(game, { showBlunderWarning: vi.fn() }, {
      ...queenMove,
      piece: { type: 'q', color: 'white' },
      evalScore: 1200,
    } as any);
    expect(game.stats.playerBestMoves).toBe(0);
    expect(game.stats.accuracies.at(-1)).toBeCloseTo(42, 0);
  });

  test('„Brillant“ heißt ein Opfer, das trotzdem der beste Zug ist', async () => {
    const quality = async (loss: number, pawn = true): Promise<string> => {
      const game = hangingQueen(loss);
      if (!pawn) game.board[3][4] = null;
      remember(game);
      game.board[4][3] = game.board[8][3];
      game.board[8][3] = null;
      await checkBlunder(game, { showBlunderWarning: vi.fn() }, {
        ...queenMove,
        piece: { type: 'q', color: 'white' },
        evalScore: 0,
      } as any);
      return document.querySelector('#tutor-feedback')!.className;
    };
    expect(await quality(0)).toContain('--brilliant');
    expect(await quality(0, false)).toContain('--best');
    expect(await quality(40)).not.toContain('--brilliant');
  });

  describe('drohendes Matt', () => {
    const h6 = { from: { r: 2, c: 7 }, to: { r: 3, c: 7 } };
    const flight = { from: { r: 0, c: 4 }, to: { r: 0, c: 3 } };
    const mate = { from: { r: 7, c: 0 }, to: { r: 0, c: 0 } };

    /** Weiß droht Ta1–a8/a9 matt, Schwarz zieht und kostet dabei keine Figur. */
    function backRank(size: 8 | 9, loss: number): any {
      const game = new Game(0, (size === 8 ? 'standard8x8' : 'classic') as any) as any;
      game.board = game.board.map((row: unknown[]) => row.map(() => null));
      const put = (r: number, c: number, type: string, color: string) =>
        (game.board[r][c] = { type, color, hasMoved: true });
      put(0, 4, 'k', 'black');
      for (const c of [3, 4, 5]) put(1, c, 'p', 'black');
      put(2, 7, 'p', 'black');
      put(7, 0, 'r', 'white');
      put(7, 6, 'k', 'white');
      Object.assign(game, { phase: PHASES.PLAY, kiMentorEnabled: true, mentorLevel: 'STANDARD' });
      game.aiController = {
        quickSearch: vi.fn(async ({ color }: any) =>
          color === 'black'
            ? [
                { move: flight, score: 0 },
                { move: h6, score: -loss },
              ]
            : [{ move: mate, score: 9000 }]
        ),
      };
      return game;
    }

    test.each([8, 9] as const)('warnt auf %i×%i vor dem Zug', async size => {
      const analysis = await analyzePlayerMovePreExecution(backRank(size, 9000), h6);
      expect(analysis?.check?.why).toMatch(/^Darauf setzt a\d–a\d dich matt\.$/);
    });

    test('schweigt, wenn das Matt nicht zu verhindern ist', async () => {
      expect(await analyzePlayerMovePreExecution(backRank(9, 0), h6)).toBeNull();
    });
  });

  test('bietet nach dem Zug die Rücknahme an, wenn vorher nur geschätzt wurde', async () => {
    const warnAfter = async (check: unknown, explained = true): Promise<number> => {
      const game = hangingQueen(500);
      if (!explained) game.board[3][4] = null;
      game.checkedMove = { ...queenMove, check };
      remember(game);
      game.board[4][3] = game.board[8][3];
      game.board[8][3] = null;
      const showBlunderWarning = vi.fn();
      await checkBlunder(game, { showBlunderWarning }, {
        ...queenMove,
        piece: { type: 'q', color: 'white' },
        evalScore: 0,
      } as any);
      return showBlunderWarning.mock.calls.length;
    };
    expect(await warnAfter(null)).toBe(1);
    expect(await warnAfter(null, false)).toBe(0);
    expect(await warnAfter({ loss: 500, best: quiet, why: '', taken: true })).toBe(0);
  });

  describe('„Rate den Zug!“', () => {
    async function play(loss: number, tip = false): Promise<any> {
      const game = hangingQueen(loss);
      Object.assign(game, { tutorMode: 'guess_the_move', movedAfterTip: tip, evalBeforeMove: 0 });
      remember(game);
      game.board[4][3] = game.board[8][3];
      game.board[8][3] = null;
      await checkBlunder(game, { showBlunderWarning: vi.fn() }, {
        ...queenMove,
        piece: { type: 'q', color: 'white' },
        evalScore: 0,
      } as any);
      return game;
    }

    test('zählt den besten Zug als Treffer, auch in der Statistik', async () => {
      const game = await play(0);
      expect(game.guesses).toEqual({ hits: 1, total: 1 });
      expect(game.stats.playerBestMoves).toBe(1);
    });

    test('zählt einen schwächeren Zug und zeigt den besseren', async () => {
      const game = await play(40);
      expect(game.guesses).toEqual({ hits: 0, total: 1 });
      expect(game.stats.playerBestMoves).toBe(0);
      expect(document.getElementById('tutor-feedback')!.textContent).toContain('a2');
    });

    test('zählt nicht, wenn vorher die Tipps offen waren', async () => {
      expect((await play(0, true)).guesses).toBeUndefined();
    });
  });
});
