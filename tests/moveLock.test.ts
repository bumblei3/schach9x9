import { describe, expect, test, vi } from 'vitest';
import { AnalysisController } from '../js/AnalysisController.js';
import { Game, PHASES } from '../js/gameEngine.js';
import { MoveController } from '../js/moveController.js';
import { isMoveRunning } from '../js/move/moveLock.js';
import * as BoardRenderer from '../js/ui/BoardRenderer.js';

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

function start(): any {
  const game = new Game(0, 'standard8x8') as any;
  game.phase = PHASES.PLAY;
  game.isAI = false;
  game.clockEnabled = false;
  game.log = () => {};
  game.moveController = new MoveController(game);
  return game;
}
const move = (game: any, from: [number, number], to: [number, number]): Promise<void> =>
  game.moveController.executeMove({ r: from[0], c: from[1] }, { r: to[0], c: to[1] });
const click = (game: any, r: number, c: number) => game.moveController.handlePlayClick(r, c);

describe('Während ein Zug läuft', () => {
  test('beginnt kein zweiter', async () => {
    const game = start();
    const first = move(game, [6, 4], [4, 4]);
    expect(isMoveRunning(game)).toBe(true);
    await move(game, [6, 3], [4, 3]);
    await first;
    expect(isMoveRunning(game)).toBe(false);
    expect(game.moveHistory).toHaveLength(1);
    expect(game.board[6][3]).not.toBeNull();
    expect(game.turn).toBe('black');
  });

  test('wartet „Rückgängig“ und nimmt den Zug dann zurück', async () => {
    const game = start();
    const running = move(game, [6, 4], [4, 4]);
    game.moveController.undoMove();
    await running;
    expect(game.moveHistory).toHaveLength(0);
    expect(game.board[6][4]).toMatchObject({ type: 'p', hasMoved: false });
    expect(game.turn).toBe('white');
  });

  test('wartet das Speichern, bis der Zug fertig ist', async () => {
    const game = start();
    game.gameController = { runRequestedSave: vi.fn(() => expect(game.turn).toBe('black')) };
    await move(game, [6, 4], [4, 4]);
    expect(game.gameController.runRequestedSave).toHaveBeenCalledOnce();
  });

  test('verfällt er, wenn eine andere Partie geladen wird', async () => {
    const game = start();
    const running = move(game, [6, 4], [4, 4]);
    game.board = (new Game(0, 'standard8x8') as any).board;
    game.moveHistory = [];
    await running;
    expect(game.moveHistory).toHaveLength(0);
    expect(game.turn).toBe('white');
    // Die geladene Partie ist nicht gesperrt.
    await move(game, [6, 3], [4, 3]);
    expect(game.moveHistory).toHaveLength(1);
  });

  test('gibt ein Fehler die Sperre wieder frei', async () => {
    const game = start();
    game.tutorController = { checkBlunder: vi.fn().mockRejectedValueOnce(new Error('Worker weg')) };
    await expect(move(game, [6, 4], [4, 4])).rejects.toThrow('Worker weg');
    expect(isMoveRunning(game)).toBe(false);
  });
});

test('ein geprüfter Zug gilt nicht mehr, wenn inzwischen zurückgenommen wurde', async () => {
  const game = start();
  await move(game, [6, 4], [4, 4]);
  await move(game, [1, 4], [3, 4]);
  let finish = (_: null) => {};
  game.kiMentorEnabled = true;
  game.tutorController = {
    analyzePlayerMovePreExecution: () => new Promise(resolve => (finish = resolve)),
  };
  await click(game, 6, 3);
  const pending = click(game, 4, 3);
  game.moveController.undoMove();
  finish(null);
  await pending;
  expect(game.moveHistory).toHaveLength(1);
  expect(game.board[6][3]).not.toBeNull();
});

test('ein Tipp aus dem offenen Fenster zieht nicht für die falsche Seite', async () => {
  const game = start();
  await move(game, [6, 4], [4, 4]);
  await move(game, [6, 3], [4, 3]);
  expect(game.moveHistory).toHaveLength(1);
});

describe('Analyse', () => {
  const analysis = (game: any) => {
    const controller = {
      game,
      stopClock: vi.fn(),
      startClock: vi.fn(),
      letAiMove: vi.fn(),
    };
    return { controller, analysis: new AnalysisController(controller as any) };
  };

  test('beginnt nicht mitten im Zug', async () => {
    const game = start();
    const running = move(game, [6, 4], [4, 4]);
    expect(analysis(game).analysis.enterAnalysisMode()).toBe(false);
    await running;
  });

  test('stellt geschlagene Figuren wieder her und lässt den Computer ziehen', async () => {
    const game = start();
    await move(game, [6, 4], [4, 4]);
    await move(game, [1, 3], [3, 3]);
    const { analysis: mode, controller } = analysis(game);
    expect(mode.enterAnalysisMode()).toBe(true);
    await move(game, [4, 4], [3, 3]);
    expect(game.capturedPieces.white).toHaveLength(1);
    mode.exitAnalysisMode(true);
    expect(game.capturedPieces.white).toHaveLength(0);
    expect(controller.letAiMove).toHaveBeenCalled();
  });
});

test('eine ersetzte Partie zeichnet nichts mehr auf das neue Brett', () => {
  document.body.innerHTML = '<div id="board"></div>';
  const game = start();
  game.retired = true;
  BoardRenderer.renderBoard(game);
  expect(document.getElementById('board')!.children).toHaveLength(0);
});
