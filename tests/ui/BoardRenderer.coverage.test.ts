import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  initBoardUI,
  renderBoard,
  animateMove,
  showInvalidMoveFeedback,
} from '../../js/ui/BoardRenderer.js';
import { PHASES } from '../../js/config.js';
import { campaignManager } from '../../js/campaign/CampaignManager.js';
import { particleSystem } from '../../js/effects.js';

// Minimal GameLike stub with the fields BoardRenderer reads (same shape as
// the boardRenderer.unit harness). Board starts empty 9x9.
function makeGame(overrides: any = {}): any {
  return {
    board: Array(9)
      .fill(null)
      .map(() => Array(9).fill(null)),
    boardSize: 9,
    phase: PHASES.PLAY,
    turn: 'white',
    isAI: false,
    replayMode: false,
    isAnimating: false,
    selectedSquare: null,
    validMoves: [] as any[],
    playerColor: 'white',
    handleCellClick: vi.fn(),
    getValidMoves: vi.fn(() => []),
    isSquareUnderAttack: vi.fn(() => false),
    isTutorMove: vi.fn(() => false),
    isInCheck: vi.fn(() => false),
    log: vi.fn(),
    ...overrides,
  };
}

function setupBoard(game: any): void {
  document.body.innerHTML =
    '<div id="board"></div><div id="board-wrapper"></div><div id="board-container"></div>';
  initBoardUI(game);
}

function cell(game: any, r: number, c: number): HTMLElement {
  setupBoard(game);
  return document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`) as HTMLElement;
}

function dispatchDrag(type: string, el: HTMLElement, data: string): void {
  const event = new Event(type, { bubbles: true, cancelable: true }) as any;
  event.dataTransfer = { getData: vi.fn(() => data), dropEffect: '' };
  el.dispatchEvent(event);
}

function dispatchTouch(type: string, el: HTMLElement, touch: any): void {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', { value: [touch] });
  Object.defineProperty(event, 'targetTouches', { value: [touch] });
  Object.defineProperty(event, 'changedTouches', { value: [touch] });
  el.dispatchEvent(event);
}

beforeEach(() => {
  document.body.innerHTML = '';
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  document.body.innerHTML = '';
  localStorage.removeItem('chess_skin');
  localStorage.removeItem('disable_animations');
  delete (navigator as any).vibrate;
  delete (document as any).elementFromPoint;
});

describe('BoardRenderer — invalid-move feedback with vibration', () => {
  test('vibrates briefly when navigator.vibrate exists and swallows a throwing vibrate', () => {
    const game = makeGame();
    setupBoard(game);
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });

    showInvalidMoveFeedback({ r: 1, c: 1 }, { r: 6, c: 4 });
    expect(vibrate).toHaveBeenCalledWith(30);

    vibrate.mockImplementation(() => {
      throw new Error('no vibration hardware');
    });
    expect(() => showInvalidMoveFeedback({ r: 1, c: 1 }, { r: 6, c: 4 })).not.toThrow();
  });
});

describe('BoardRenderer.initBoardUI — fixture/edge states', () => {
  test('returns silently when #board is missing', () => {
    document.body.innerHTML = '<div id="other"></div>';
    expect(() => initBoardUI(makeGame())).not.toThrow();
    expect(document.querySelector('.cell')).toBeNull();
  });

  test('marks cross-shape blocked squares and ignores clicks on them', () => {
    const game = makeGame({ boardShape: 'cross' });
    const blocked = cell(game, 0, 0);
    expect(blocked.classList.contains('blocked-square')).toBe(true);
    expect(blocked.style.pointerEvents).toBe('none');

    blocked.click();
    expect(game.handleCellClick).not.toHaveBeenCalled();

    (document.querySelector('.cell[data-r="4"][data-c="4"]') as HTMLElement).click();
    expect(game.handleCellClick).toHaveBeenCalledWith(4, 4);
  });
});

describe('BoardRenderer — drag & drop guards', () => {
  test('dragover returns on empty drag data and on a missing source piece', () => {
    const game = makeGame();
    const target = cell(game, 5, 4);

    dispatchDrag('dragover', target, '');
    expect(target.classList.contains('drag-over')).toBe(false);

    dispatchDrag('dragover', target, '6,4'); // board[6][4] is empty
    expect(target.classList.contains('drag-over')).toBe(false);
  });

  test('drop returns on empty drag data and on missing/wrong-color source piece', () => {
    const game = makeGame();
    const target = cell(game, 5, 4);

    dispatchDrag('drop', target, '');
    dispatchDrag('drop', target, '6,4'); // empty source square
    expect(game.handleCellClick).not.toHaveBeenCalled();
    expect(game.selectedSquare).toBeNull();

    game.board[6][4] = { type: 'p', color: 'black' }; // white to move
    dispatchDrag('drop', target, '6,4');
    expect(game.handleCellClick).not.toHaveBeenCalled();
  });
});

describe('BoardRenderer — touch guards', () => {
  test('touchstart returns outside PLAY phase', () => {
    const game = makeGame({ phase: PHASES.SETUP_WHITE_KING });
    const from = cell(game, 4, 4);
    game.board[4][4] = { type: 'p', color: 'white' };
    from.appendChild(Object.assign(document.createElement('div'), { className: 'piece-svg' }));

    dispatchTouch('touchstart', from, { clientX: 10, clientY: 10 });

    expect(from.classList.contains('dragging')).toBe(false);
  });

  test('touchend on a non-drag-target cell shows invalid-drop feedback there', () => {
    const game = makeGame();
    game.board[4][4] = { type: 'p', color: 'white' };
    game.getValidMoves.mockReturnValue([{ r: 5, c: 4 }]);
    const from = cell(game, 4, 4);
    Object.defineProperty(from, 'offsetWidth', { value: 64, configurable: true });
    Object.defineProperty(from, 'offsetHeight', { value: 64, configurable: true });
    from.appendChild(Object.assign(document.createElement('div'), { className: 'piece-svg' }));
    const invalidTarget = document.querySelector('.cell[data-r="5"][data-c="5"]') as HTMLElement;
    Object.defineProperty(document, 'elementFromPoint', {
      value: vi.fn((x: number) => (x === 200 ? invalidTarget : null)),
      writable: true,
      configurable: true,
    });

    dispatchTouch('touchstart', from, { clientX: 100, clientY: 100 });
    dispatchTouch('touchend', from, { clientX: 200, clientY: 200 });

    expect(invalidTarget.classList.contains('invalid-move')).toBe(true);
    expect(game.handleCellClick).not.toHaveBeenCalled();
  });
});

describe('BoardRenderer.renderBoard — skins and incremental state', () => {
  test('applies the infernale/frost/neon skin classes from localStorage', () => {
    const game = makeGame();
    setupBoard(game);
    const boardEl = document.getElementById('board')!;

    localStorage.setItem('chess_skin', 'infernale');
    renderBoard(game);
    expect(boardEl.classList.contains('skin-infernale')).toBe(true);
    expect(boardEl.classList.contains('skin-frost')).toBe(false);

    localStorage.setItem('chess_skin', 'frost');
    renderBoard(game);
    expect(boardEl.classList.contains('skin-frost')).toBe(true);
    expect(boardEl.classList.contains('skin-infernale')).toBe(false);
    expect(boardEl.classList.contains('skin-neon')).toBe(false);

    localStorage.setItem('chess_skin', 'neon');
    renderBoard(game);
    expect(boardEl.classList.contains('skin-neon')).toBe(true);
    expect(boardEl.classList.contains('skin-infernale')).toBe(false);
    expect(boardEl.classList.contains('skin-frost')).toBe(false);
  });

  test('extends a previous-board state that is shorter than the current board', () => {
    const game = makeGame();
    game.board[8][4] = { type: 'p', color: 'white' };
    setupBoard(game);
    // Simulates a board-size switch: previous state only has 8 of 9 rows.
    game._previousBoardState = Array(8)
      .fill(null)
      .map(() => Array(9).fill(null));
    game._forceFullRender = true;

    renderBoard(game);

    const rendered = document.querySelector('.cell[data-r="8"][data-c="4"]') as HTMLElement;
    expect(rendered.dataset.piece).toBe('p');
    expect(Array.isArray(game._previousBoardState[8])).toBe(true);
  });

  test('marks only own non-king pieces upgradable in the white upgrade phase', () => {
    const game = makeGame();
    game.board[6][3] = { type: 'p', color: 'white' };
    game.board[6][4] = { type: 'p', color: 'black' };
    game.board[6][5] = { type: 'k', color: 'white' };
    setupBoard(game);
    game.phase = PHASES.SETUP_WHITE_UPGRADES;

    renderBoard(game);

    expect(
      document
        .querySelector('.cell[data-r="6"][data-c="3"]')!
        .classList.contains('upgradable-piece')
    ).toBe(true);
    expect(
      document
        .querySelector('.cell[data-r="6"][data-c="4"]')!
        .classList.contains('upgradable-piece')
    ).toBe(false);
    expect(
      document
        .querySelector('.cell[data-r="6"][data-c="5"]')!
        .classList.contains('upgradable-piece')
    ).toBe(false);
  });

  test('campaign ranks: veteran/elite/champion classes and title cleanup without talents', () => {
    const game = makeGame({ mode: 'campaign', playerColor: 'white' });
    game.board[4][4] = { type: 'q', color: 'white' };
    game.board[4][5] = { type: 'p', color: 'white' };
    setupBoard(game);
    vi.spyOn(campaignManager, 'getUnitXp').mockImplementation((type: string) =>
      type === 'q' ? ({ level: 3 } as any) : ({ level: 1 } as any)
    );
    vi.spyOn(campaignManager, 'getState').mockReturnValue({ championType: 'q' } as any);
    const queenCell = document.querySelector('.cell[data-r="4"][data-c="4"]') as HTMLElement;
    queenCell.title = 'stale title';

    renderBoard(game);

    expect(queenCell.classList.contains('piece-veteran')).toBe(true);
    expect(queenCell.classList.contains('piece-elite')).toBe(true);
    expect(queenCell.classList.contains('piece-champion')).toBe(true);
    expect(queenCell.classList.contains('piece-talented')).toBe(false);
    expect(queenCell.getAttribute('title')).toBeNull();
    const pawnCell = document.querySelector('.cell[data-r="4"][data-c="5"]') as HTMLElement;
    expect(pawnCell.classList.contains('piece-veteran')).toBe(false);
  });
});

describe('BoardRenderer.animateMove — disabled animations and trail colors', () => {
  test('resolves immediately without animating when animations are disabled', async () => {
    localStorage.setItem('disable_animations', 'true');
    const game = makeGame();
    setupBoard(game);

    await animateMove(game, { r: 6, c: 4 }, { r: 5, c: 4 }, {
      type: 'p',
      color: 'white',
    } as any);

    expect(game.isAnimating).toBe(false);
  });

  test('resolves and clears isAnimating when the board cells are missing', async () => {
    document.body.innerHTML = '';
    const game = makeGame();

    await animateMove(game, { r: 6, c: 4 }, { r: 5, c: 4 }, {
      type: 'p',
      color: 'white',
    } as any);

    expect(game.isAnimating).toBe(false);
  });

  async function runAnimateColorScenario(opts: {
    pieceType: string;
    xpLevel: number;
    championType: string | null;
    targetPiece?: any;
  }): Promise<{ spawnTrail: any; spawn: any; game: any }> {
    const game = makeGame({ mode: 'campaign', playerColor: 'white' });
    game.board[6][4] = { type: opts.pieceType, color: 'white' };
    if (opts.targetPiece) game.board[5][4] = opts.targetPiece;
    setupBoard(game);
    renderBoard(game);
    vi.spyOn(campaignManager, 'getUnitXp').mockReturnValue({ level: opts.xpLevel } as any);
    vi.spyOn(campaignManager, 'getState').mockReturnValue({
      championType: opts.championType,
    } as any);
    const spawnTrail = vi.spyOn(particleSystem, 'spawnTrail').mockImplementation(() => {});
    const spawn = vi.spyOn(particleSystem, 'spawn').mockImplementation(() => {});

    vi.useFakeTimers();
    const done = animateMove(game, { r: 6, c: 4 }, { r: 5, c: 4 }, {
      type: opts.pieceType,
      color: 'white',
    } as any);
    await vi.advanceTimersByTimeAsync(300);
    await done;
    return { spawnTrail, spawn, game };
  }

  test('champion piece leaves a golden trail', async () => {
    const { spawnTrail, game } = await runAnimateColorScenario({
      pieceType: 'q',
      xpLevel: 1,
      championType: 'q',
    });
    expect(game.isAnimating).toBe(false);
    expect(spawnTrail.mock.calls.some((c: any[]) => c[2] === '#f59e0b')).toBe(true);
  });

  test('elite (level 3) piece leaves a purple trail', async () => {
    const { spawnTrail } = await runAnimateColorScenario({
      pieceType: 'p',
      xpLevel: 3,
      championType: 'r',
    });
    expect(spawnTrail.mock.calls.some((c: any[]) => c[2] === '#8b5cf6')).toBe(true);
  });

  test('veteran (level 2) piece leaves a green trail', async () => {
    const { spawnTrail } = await runAnimateColorScenario({
      pieceType: 'p',
      xpLevel: 2,
      championType: 'r',
    });
    expect(spawnTrail.mock.calls.some((c: any[]) => c[2] === '#10b981')).toBe(true);
  });

  test('capturing a heavy piece emits the capture burst at full shake strength', async () => {
    const { spawn, game } = await runAnimateColorScenario({
      pieceType: 'p',
      xpLevel: 1,
      championType: null,
      targetPiece: { type: 'q', color: 'black' },
    });
    expect(game.isAnimating).toBe(false);
    expect(spawn.mock.calls.some((c: any[]) => c[2] === 'CAPTURE' && c[3] === '#1e293b')).toBe(
      true
    );
  });
});
