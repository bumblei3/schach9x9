import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { setupJSDOM } from './test-utils.js';

vi.mock('../js/sounds.js', () => ({
  soundManager: new Proxy({}, { get: () => vi.fn() }),
}));
const evaluatePosition = vi.fn();
vi.mock('../js/aiEngine.js', async original => ({
  ...(await original<typeof import('../js/aiEngine.js')>()),
  evaluatePosition: (...args: unknown[]) => evaluatePosition(...args),
}));

const { aiColorOf, colorForNewGame, isAiTurn, onlyAiHasMoved, playerColorOf, saveColorChoice } =
  await import('../js/playerSide.js');
const { Game } = await import('../js/gameEngine.js');
const { MoveController } = await import('../js/moveController.js');
const { GameController } = await import('../js/gameController.js');
const { AIController } = await import('../js/aiController.js');
const { calculateMaterialAdvantage } = await import('../js/move/MoveValidator.js');
const { updateCapturedUI, updateClockDisplay } = await import('../js/ui/GameStatusUI.js');
const { initBoardUI, renderBoard } = await import('../js/ui/BoardRenderer.js');
const { ArrowRenderer } = await import('../js/arrows.js');
const { StorageManager } = await import('../js/storage.js');

function blackGame(): any {
  const game: any = new Game(0, 'classic');
  game.isAI = true;
  game.playerColor = 'black';
  game.setupClassicBoard();
  game.phase = 'PLAY';
  return game;
}

beforeEach(() => {
  setupJSDOM();
  localStorage.clear();
  evaluatePosition.mockReset().mockResolvedValue(0);
});
afterEach(() => vi.useRealTimers());

describe('Helfer', () => {
  test('ohne Angabe hat der Spieler Weiß', () => {
    expect(playerColorOf({})).toBe('white');
    expect(aiColorOf({})).toBe('black');
    expect(isAiTurn({ isAI: true, turn: 'black' })).toBe(true);
    expect(isAiTurn({ isAI: true, turn: 'black', playerColor: 'black' })).toBe(false);
    expect(isAiTurn({ isAI: true, turn: 'white', playerColor: 'black' })).toBe(true);
    expect(isAiTurn({ isAI: false, turn: 'white', playerColor: 'black' })).toBe(false);
  });
});

describe('Spieler hat Schwarz', () => {
  test('Rückgängig nimmt Zug und Antwort zurück, danach ist Schwarz am Zug', async () => {
    vi.useFakeTimers();
    const game = blackGame();
    const mc = new MoveController(game);
    const play = async (fr: number, fc: number, tr: number, tc: number) => {
      const done = mc.executeMove({ r: fr, c: fc }, { r: tr, c: tc }, true);
      await vi.runAllTimersAsync();
      await done;
    };
    await play(7, 4, 5, 4); // Computer
    await play(1, 4, 3, 4); // Spieler
    await play(7, 3, 6, 3); // Computer
    expect(game.turn).toBe('black');
    mc.undoMove();
    expect(game.turn).toBe('black');
    expect(game.moveHistory).toHaveLength(1);
    expect(game.board[1][4]?.type).toBe('p');

    const redo = mc.redoMove();
    await vi.runAllTimersAsync();
    await redo;
    expect(game.turn).toBe('black');
    expect(game.moveHistory).toHaveLength(3);
  });

  test('der Computer antwortet nach dem schwarzen Zug, nicht nach dem weißen', async () => {
    vi.useFakeTimers();
    const aiMove = vi.fn();
    const proto = Game.prototype as any;
    const before = proto.aiMove;
    proto.aiMove = aiMove;
    try {
      const game = blackGame();
      const mc = new MoveController(game);
      const first = mc.executeMove({ r: 7, c: 4 }, { r: 5, c: 4 });
      await vi.runAllTimersAsync();
      await first;
      expect(aiMove).not.toHaveBeenCalled();
      const second = mc.executeMove({ r: 1, c: 4 }, { r: 3, c: 4 });
      await vi.runAllTimersAsync();
      await second;
      expect(aiMove).toHaveBeenCalledTimes(1);
    } finally {
      proto.aiMove = before;
    }
  });

  test('Klick zählt nur, wenn Schwarz am Zug ist', async () => {
    const game = blackGame();
    const gc: any = new GameController(game);
    gc.currentModeStrategy = { handleInteraction: vi.fn().mockResolvedValue(true) };
    game.turn = 'white';
    await gc.handleCellClick(7, 4);
    expect(gc.currentModeStrategy.handleInteraction).not.toHaveBeenCalled();
    game.turn = 'black';
    await gc.handleCellClick(1, 4);
    expect(gc.currentModeStrategy.handleInteraction).toHaveBeenCalled();
  });

  test('Statistik: Sieg von Schwarz ist ein Sieg des Spielers', () => {
    const game = blackGame();
    const gc: any = new GameController(game);
    gc.statisticsManager = { saveGame: vi.fn() };
    gc.gameStartTime = 1;
    gc.saveGameToStatistics('win', 'white');
    expect(gc.statisticsManager.saveGame.mock.lastCall[0]).toMatchObject({
      result: 'win',
      playerColor: 'black',
    });
    gc.gameStartTime = 1;
    gc.saveGameToStatistics('win', 'black');
    expect(gc.statisticsManager.saveGame.mock.lastCall[0].result).toBe('loss');
  });

  test('der Computer bewertet Aufgabe und Remis aus Sicht von Weiß', async () => {
    const game = blackGame();
    game.gameController = { resign: vi.fn(), offerDraw: vi.fn(), declineDraw: vi.fn() };
    const ai: any = new AIController(game);
    evaluatePosition.mockResolvedValue(-2000);
    await ai.aiMove();
    expect(evaluatePosition.mock.lastCall![1]).toBe('white');
    expect(game.gameController.resign).toHaveBeenCalledWith('white');
  });

  test('Materialvorteil aus Sicht der gefragten Farbe', () => {
    const game = blackGame();
    game.board[8][0] = null;
    expect(calculateMaterialAdvantage(game)).toBeLessThan(0);
    expect(calculateMaterialAdvantage(game, 'black')).toBeGreaterThan(0);
  });

  test('Speicherstand behält die Farbe, ältere Stände gelten als Weiß', () => {
    const storage = new StorageManager();
    const game = blackGame();
    storage.saveGame(game);
    const state = storage.loadGame()!;
    const loaded: any = new Game(0, 'classic');
    storage.loadStateIntoGame(loaded, state);
    expect(loaded.playerColor).toBe('black');
    delete state.playerColor;
    storage.loadStateIntoGame(loaded, state);
    expect(loaded.playerColor).toBe('white');
  });
});

describe('Geschlagene Figuren', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="captured-white"></div><div id="captured-black"></div>'; // oben Gegner, unten Du
  });
  const text = (id: string) => document.getElementById(id)!.textContent;

  test.each(['white', 'black'] as const)('Vorteil steht bei dem, der ihn hat (%s)', color => {
    const game = blackGame();
    game.playerColor = color;
    game.board[0][0] = null; // Schwarz fehlt ein Turm
    updateCapturedUI(game);
    expect(text(color === 'white' ? 'captured-black' : 'captured-white')).toMatch(/^\+\d/);
    expect(text(color === 'white' ? 'captured-white' : 'captured-black')).toBe('');
  });
});

describe('Farbwahl', () => {
  test.each([
    ['black', 'classic', true, 'black'],
    ['black', 'standard8x8', true, 'black'],
    ['black', 'upgrade', true, 'white'],
    ['black', 'cross', true, 'white'],
    ['black', 'classic', false, 'white'],
    ['kaputt', 'classic', true, 'white'],
  ])('%s in %s (Computer: %s) ergibt %s', (choice, mode, isAI, expected) => {
    saveColorChoice(choice);
    expect(colorForNewGame(mode, isAI)).toBe(expected);
  });

  test('Zufall nimmt beide Farben', () => {
    saveColorChoice('random');
    const random = vi.spyOn(Math, 'random');
    random.mockReturnValueOnce(0.2);
    expect(colorForNewGame('classic', true)).toBe('white');
    random.mockReturnValueOnce(0.8);
    expect(colorForNewGame('classic', true)).toBe('black');
    random.mockRestore();
  });
});

describe('Erster Zug des Computers', () => {
  function setup(color: string) {
    vi.useFakeTimers();
    const game = blackGame();
    game.playerColor = color;
    game.aiController = { aiMove: vi.fn() };
    return { game, gc: new GameController(game) };
  }

  test('zieht mit Weiß, aber nicht, wenn der Spieler dran ist', () => {
    const { game, gc } = setup('black');
    gc.letAiMove();
    vi.runAllTimers();
    expect(game.aiController.aiMove).toHaveBeenCalledTimes(1);

    const white = setup('white');
    white.gc.letAiMove();
    vi.runAllTimers();
    expect(white.game.aiController.aiMove).not.toHaveBeenCalled();
  });

  test('eine neue Partie verhindert den Zug der alten', () => {
    const old = setup('black');
    old.gc.letAiMove();
    const next = setup('black');
    next.gc.letAiMove();
    vi.runAllTimers();
    expect(old.game.aiController.aiMove).not.toHaveBeenCalled();
    expect(next.game.aiController.aiMove).toHaveBeenCalledTimes(1);
  });

  test('lässt sich allein nicht zurücknehmen', () => {
    const game = blackGame();
    game.moveHistory = [{ piece: { type: 'p', color: 'white' } }];
    expect(onlyAiHasMoved(game)).toBe(true);
    new MoveController(game).undoMove();
    expect(game.moveHistory).toHaveLength(1);
    game.playerColor = 'white';
    expect(onlyAiHasMoved(game)).toBe(false);
  });
});

describe('Gedrehtes Brett', () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<div id="board-container"><div id="board-wrapper"><div id="board"></div></div></div><span id="clock-white"></span><span id="clock-black"></span>';
  });
  const firstCell = () => document.querySelector<HTMLElement>('#board .cell')!.dataset;

  test('dreht sich beim Farbwechsel und behält die Feldnamen', () => {
    const game = blackGame();
    initBoardUI(game);
    renderBoard(game);
    expect(firstCell()).toMatchObject({ r: '8', c: '8', piece: 'r', color: 'white' });
    game.playerColor = 'white';
    renderBoard(game);
    expect(firstCell()).toMatchObject({ r: '0', c: '0', piece: 'r', color: 'black' });
  });

  test('Tipp-Pfeile zeigen auf die gedrehten Felder', () => {
    const game = blackGame();
    initBoardUI(game);
    const arrows = new ArrowRenderer(document.getElementById('board-wrapper')!);
    arrows.cellSize = 10;
    arrows.drawArrow(1, 0, 3, 0);
    expect(document.querySelector('.tutor-arrow')!.getAttribute('d')).toBe('M 85 72.5 L 85 57.5');
  });

  test('die eigene Uhr steht unten', () => {
    const game = blackGame();
    game.whiteTime = 60;
    game.blackTime = 120;
    updateClockDisplay(game);
    expect(document.getElementById('clock-white')!.textContent).toBe('2:00');
    expect(document.getElementById('clock-black')!.textContent).toBe('1:00');
  });
});
