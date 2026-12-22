import { describe, expect, test, beforeEach, afterEach, vi } from 'vitest';
import * as BoardRenderer from '../js/ui/BoardRenderer.js';
import { campaignManager } from '../js/campaign/CampaignManager.js';
import { setLocale } from '../js/i18n.js';
import { particleSystem } from '../js/effects.js';

// Mock dependencies
vi.mock('../js/config.js', () => ({
  BOARD_SIZE: 9,
  PHASES: {
    PLAY: 'play',
    SETUP_WHITE_KING: 'setup_white_king',
    SETUP_BLACK_KING: 'setup_black_king',
    SETUP_WHITE_PIECES: 'setup_white_pieces',
    SETUP_BLACK_PIECES: 'setup_black_pieces',
    ANALYSIS: 'analysis',
  },
  PIECE_VALUES: { p: 1, n: 3, b: 3, r: 5, q: 9 },
}));

vi.mock('../js/utils.js', () => ({
  debounce: (fn: any) => fn, // No delay for tests
}));

vi.mock('../js/effects.js', () => ({
  particleSystem: { spawn: vi.fn() },
  floatingTextManager: { show: vi.fn() },
  shakeScreen: vi.fn(),
  triggerVibration: vi.fn(),
  confettiSystem: { spawn: vi.fn() },
}));

describe('BoardRenderer Full Coverage', () => {
  let game: any;

  beforeEach(() => {
    document.body.innerHTML = '<div id="board"></div><div id="board-wrapper"></div>';

    // Mock global PIECE_SVGS
    (window as any).PIECE_SVGS = {
      white: { p: '<svg>wp</svg>', r: '<svg>wr</svg>' },
      black: { p: '<svg>bp</svg>', k: '<svg>bk</svg>' },
    };

    // Mock elementFromPoint (missing in JSDOM)
    if (!document.elementFromPoint) {
      document.elementFromPoint = vi.fn();
    } else {
      // If it exists (e.g. from previous tests), ensure it's a mock
      if (!vi.isMockFunction(document.elementFromPoint)) {
        document.elementFromPoint = vi.fn();
      } else {
        (document.elementFromPoint as any).mockReset();
      }
    }

    // Mock BoardRenderer cache
    BoardRenderer.clearPieceCache();

    game = {
      board: Array(9)
        .fill(null)
        .map(() => Array(9).fill(null)),
      boardSize: 9,
      phase: 'play',
      turn: 'white',
      handleCellClick: vi.fn(),
      getValidMoves: vi.fn(() => []),
      replayMode: false,
      isAI: false,
      isAnimating: false,
      selectedSquare: null,
      validMoves: [],
      // Mocks for interaction
      isSquareUnderAttack: vi.fn(() => false),
      isTutorMove: vi.fn(() => false),
      log: vi.fn(),
    };

    // Initialize UI
    BoardRenderer.initBoardUI(game);
  });

  afterEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  test('getPieceSymbol returns correct SVG/HTML', () => {
    const p1 = { type: 'p', color: 'white' } as any;
    const html1 = BoardRenderer.getPieceSymbol(p1);
    expect(html1).toContain('piece-svg');
    expect(html1).toContain('<svg');

    // Test cache
    const html2 = BoardRenderer.getPieceSymbol(p1);
    expect(html2).toBe(html1); // Should be identical string from cache

    // Test empty
    expect(BoardRenderer.getPieceSymbol(null as any)).toBe('');
  });

  test('getPieceText returns correct unicode', () => {
    expect(BoardRenderer.getPieceText({ type: 'p', color: 'white' } as any)).toBe('♙');
    expect(BoardRenderer.getPieceText({ type: 'k', color: 'black' } as any)).toBe('♚');
    expect(BoardRenderer.getPieceText(null as any)).toBe('');
  });

  test('initBoardUI creates coordinates', () => {
    const wrapper = document.getElementById('board-wrapper');
    expect(wrapper!.querySelectorAll('.coord-label').length).toBe(18); // 9 cols + 9 rows
    expect(wrapper!.textContent).toContain('a');
    expect(wrapper!.textContent).toContain('9');
  });

  test('Interaction: Click calls handleCellClick', () => {
    const cell00 = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;
    cell00.click();
    expect(game.handleCellClick).toHaveBeenCalledWith(0, 0);
  });

  test('Drag: Start valid drag', () => {
    game.board[0][0] = { type: 'p', color: 'white' };
    game.phase = 'play';
    game.turn = 'white';
    (game.getValidMoves as any).mockReturnValue([{ r: 1, c: 0 }]);

    const cell = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;

    const dragStartEvent = new Event('dragstart', { bubbles: true }) as any;
    const dt = {
      setData: vi.fn(),
      setDragImage: vi.fn(),
      effectAllowed: '',
    };
    Object.defineProperty(dragStartEvent, 'dataTransfer', { value: dt });

    // Mock cloneNode
    cell.cloneNode = vi.fn(() => document.createElement('div')) as any;

    cell.dispatchEvent(dragStartEvent);

    expect(dt.setData).toHaveBeenCalledWith('text/plain', '0,0');
    expect(cell.classList.contains('dragging')).toBe(true);

    vi.useFakeTimers();
    vi.runAllTimers();
    vi.useRealTimers();
  });

  test('Drag: Prevent invalid drag (wrong turn)', () => {
    game.board[0][0] = { type: 'p', color: 'black' };
    game.turn = 'white';

    const cell = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;
    const event = new Event('dragstart', { bubbles: true });
    Object.defineProperty(event, 'preventDefault', { value: vi.fn() });

    cell.dispatchEvent(event);
    expect(event.preventDefault).toHaveBeenCalled();
  });

  test('Drag: Prevent drag in replay mode', () => {
    game.replayMode = true;
    const cell = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;
    const event = new Event('dragstart', { bubbles: true });
    const spy = vi.spyOn(event, 'preventDefault');
    cell.dispatchEvent(event);
    expect(spy).toHaveBeenCalled();
  });

  test('Drop: Handle drop', () => {
    game.board[0][0] = { type: 'p', color: 'white' };
    game.phase = 'play';
    game.turn = 'white';

    (game.getValidMoves as any).mockReturnValue([{ r: 2, c: 0 }]);

    const targetCell = document.querySelector('.cell[data-r="2"][data-c="0"]') as HTMLElement;
    const dropEvent = new Event('drop', { bubbles: true }) as any;
    Object.defineProperty(dropEvent, 'dataTransfer', {
      value: { getData: () => '0,0' },
    });

    targetCell.dispatchEvent(dropEvent);

    expect(game.handleCellClick).toHaveBeenCalledWith(2, 0); // Destination
  });

  test('Touch: Start valid drag', () => {
    game.board[0][0] = { type: 'p', color: 'white' };
    game.phase = 'play';
    game.turn = 'white';

    const cell = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;
    cell.innerHTML = '<div class="piece-svg"></div>';

    // Mock cell dimensions for touch drag calculations
    Object.defineProperty(cell, 'offsetWidth', { value: 64, configurable: true });
    Object.defineProperty(cell, 'offsetHeight', { value: 64, configurable: true });

    const touchEvent = new Event('touchstart', { bubbles: true }) as any;
    const touch = { clientX: 100, clientY: 100 };
    Object.defineProperty(touchEvent, 'touches', { value: [touch] });
    Object.defineProperty(touchEvent, 'preventDefault', { value: vi.fn() });

    cell.dispatchEvent(touchEvent);

    expect(touchEvent.preventDefault).toHaveBeenCalled();
    expect(cell.classList.contains('dragging')).toBe(true);

    const dragged = document.body.lastElementChild as HTMLElement;
    expect(dragged.style.position).toBe('fixed');

    const moveEvent = new Event('touchmove', { bubbles: true }) as any;
    Object.defineProperty(moveEvent, 'touches', { value: [{ clientX: 150, clientY: 150 }] });
    cell.dispatchEvent(moveEvent);

    expect(dragged.style.left).toContain('118');

    const endEvent = new Event('touchend', { bubbles: true }) as any;
    Object.defineProperty(endEvent, 'changedTouches', { value: [{ clientX: 150, clientY: 150 }] });
    Object.defineProperty(endEvent, 'touches', { value: [] });

    // Mock elementFromPoint for cleanup check
    (document.elementFromPoint as any).mockReturnValue(null);

    cell.dispatchEvent(endEvent);

    expect(document.body.contains(dragged)).toBe(false);
    expect(cell.classList.contains('dragging')).toBe(false);
  });

  test('marks a campaign piece with its learned talent name', () => {
    const unlocked = vi
      .spyOn(campaignManager, 'isTalentUnlocked')
      .mockImplementation(id => id === 'p_scavenger');
    game.mode = 'campaign';
    game.playerColor = 'white';
    game.phase = 'play';
    game.board[7][4] = { type: 'p', color: 'white' };
    game.board[1][0] = { type: 'p', color: 'black' };
    game.board[0][4] = { type: 'q', color: 'black' };

    BoardRenderer.renderBoard(game);

    const whitePawn = document.querySelector('.cell[data-r="7"][data-c="4"]') as HTMLElement;
    const blackPawn = document.querySelector('.cell[data-r="1"][data-c="0"]') as HTMLElement;
    const blackQueen = document.querySelector('.cell[data-r="0"][data-c="4"]') as HTMLElement;
    expect(whitePawn.classList.contains('piece-talented')).toBe(true);
    expect(whitePawn.dataset.talents).toBe('Plünderer');
    expect(whitePawn.getAttribute('aria-label')).toBe('e2: weißer Bauer, Plünderer');
    expect(whitePawn.title).toBe('Plünderer');
    expect(blackPawn.classList.contains('piece-talented')).toBe(false);
    expect(blackPawn.getAttribute('aria-label')).toBe('a8: schwarzer Bauer');
    expect(blackQueen.getAttribute('aria-label')).toBe('e9: schwarze Dame');

    unlocked.mockRestore();
  });

  test('cell aria-labels follow the active locale', () => {
    try {
      setLocale('en');
      game.board[7][4] = { type: 'p', color: 'white' };
      game.board[0][4] = { type: 'q', color: 'black' };

      BoardRenderer.renderBoard(game);

      const whitePawn = document.querySelector('.cell[data-r="7"][data-c="4"]') as HTMLElement;
      const blackQueen = document.querySelector('.cell[data-r="0"][data-c="4"]') as HTMLElement;
      expect(whitePawn.getAttribute('aria-label')).toBe('e2: white Pawn');
      expect(blackQueen.getAttribute('aria-label')).toBe('e9: black Queen');
    } finally {
      setLocale('de');
    }
  });

  test('renderBoard entfernt alte Zug- und Schachmarkierungen', () => {
    const marked = (cls: string) =>
      [...document.querySelectorAll<HTMLElement>(`.cell.${cls}`)].map(
        el => `${el.dataset.r}${el.dataset.c}`
      );
    game.phase = 'play';
    game.board[3][3] = { type: 'k', color: 'black' };
    game.isInCheck = vi.fn((color: string) => color === 'black');
    game.lastMoveHighlight = { from: { r: 0, c: 0 }, to: { r: 1, c: 0 } };
    BoardRenderer.renderBoard(game);
    expect(marked('in-check')).toEqual(['33']);

    game.isInCheck = vi.fn(() => false);
    game.lastMoveHighlight = { from: { r: 5, c: 5 }, to: { r: 4, c: 5 } };
    BoardRenderer.renderBoard(game);
    expect(marked('in-check')).toEqual([]);
    expect(marked('last-move-from')).toEqual(['55']);
    expect(marked('last-move-to')).toEqual(['45']);
  });

  test('renderBoard highlights', () => {
    game.lastMoveHighlight = { from: { r: 0, c: 0 }, to: { r: 1, c: 0 } };
    BoardRenderer.renderBoard(game);
    const cell00 = document.querySelector('.cell[data-r="0"][data-c="0"]');
    expect(cell00!.classList.contains('last-move')).toBe(true);

    game.validMoves = [{ r: 2, c: 2 }];
    game.selectedSquare = { r: 1, c: 1 };
    game.isTutorMove = vi.fn((_from, _to) => true);
    BoardRenderer.renderBoard(game);
    const cell22 = document.querySelector('.cell[data-r="2"][data-c="2"]');
    expect(cell22!.classList.contains('valid-move')).toBe(true);
    expect(cell22!.classList.contains('tutor-move')).toBe(true);

    game.board[0][0] = { type: 'p', color: 'white' };
    game.isSquareUnderAttack = vi.fn(() => true);
    BoardRenderer.renderBoard(game);
    const cellThreat = document.querySelector('.cell[data-r="0"][data-c="0"]');
    expect(cellThreat!.classList.contains('threatened')).toBe(true);
  });

  test('renderBoard corridors in setup phase', () => {
    game.phase = 'setup_white_king';
    BoardRenderer.renderBoard(game);
    const cell60 = document.querySelector('.cell[data-r="6"][data-c="0"]');
    expect(cell60!.classList.contains('selectable-corridor')).toBe(true);

    game.phase = 'setup_white_pieces';
    game.whiteCorridor = 3;
    BoardRenderer.renderBoard(game);
    const cell63 = document.querySelector('.cell[data-r="6"][data-c="3"]');
    expect(cell63!.classList.contains('selectable-corridor')).toBe(true);
  });

  test('animateMove moves piece and spawns particles', async () => {
    vi.useFakeTimers();
    const from = { r: 0, c: 0 };
    const to = { r: 1, c: 1 };
    const piece = { type: 'p', color: 'white' };

    const fromCell = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;
    const toCell = document.querySelector('.cell[data-r="1"][data-c="1"]') as HTMLElement;

    vi.spyOn(fromCell, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 50,
      height: 50,
      bottom: 50,
      right: 50,
      x: 0,
      y: 0,
      toJSON: () => {},
    });
    vi.spyOn(toCell, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 100,
      width: 50,
      height: 50,
      bottom: 150,
      right: 150,
      x: 100,
      y: 100,
      toJSON: () => {},
    });

    const promise = BoardRenderer.animateMove(game, from, to, piece as any);

    expect(game.isAnimating).toBe(true);

    // Execute animation end
    vi.runAllTimers();

    await promise;

    expect(game.isAnimating).toBe(false);
    expect(particleSystem.spawn).toHaveBeenCalled();
  });

  test('showMoveQuality highlights cell', () => {
    const move = { from: { r: 4, c: 4 }, to: { r: 5, c: 5 } };
    BoardRenderer.showMoveQuality(game, move, 'brilliant');
    const cell = document.querySelector('.cell[data-r="5"][data-c="5"]');
    expect(cell!.classList.contains('quality-brilliant')).toBe(true);

    BoardRenderer.showMoveQuality(game, move, 'normal');
    expect(cell!.classList.contains('quality-brilliant')).toBe(false);
  });

  test('Drag: End cleans up', () => {
    const cell = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;
    cell.classList.add('dragging');
    const target = document.querySelector('.cell[data-r="1"][data-c="1"]') as HTMLElement;
    target.classList.add('drag-target');

    cell.dispatchEvent(new Event('dragend', { bubbles: true }));

    expect(cell.classList.contains('dragging')).toBe(false);
    expect(target.classList.contains('drag-target')).toBe(false);
  });

  test('Hover shows valid moves', () => {
    game.phase = 'play';
    game.board[0][0] = { type: 'p', color: 'white' };
    (game.getValidMoves as any).mockReturnValue([{ r: 1, c: 0 }]);

    const cell = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;

    // Trigger mouseenter
    cell.dispatchEvent(new Event('mouseenter', { bubbles: true }));

    // Since debounce is mocked to execute immediately:
    expect(game.getValidMoves).toHaveBeenCalledWith(0, 0, game.board[0][0]);

    const target = document.querySelector('.cell[data-r="1"][data-c="0"]') as HTMLElement;
    expect(target.classList.contains('hover-move')).toBe(true);
    expect(cell.classList.contains('hover-piece')).toBe(true);

    // Mouseleave
    cell.dispatchEvent(new Event('mouseleave', { bubbles: true }));
    expect(target.classList.contains('hover-move')).toBe(false);
  });

  test('renderBoard highlights black corridor', () => {
    game.phase = 'setup_black_pieces';
    game.blackCorridor = 3;
    BoardRenderer.renderBoard(game);
    const cell03 = document.querySelector('.cell[data-r="0"][data-c="3"]');
    expect(cell03!.classList.contains('selectable-corridor')).toBe(true);
  });

  test('animateMove handles capture', async () => {
    vi.useFakeTimers();
    const from = { r: 0, c: 0 };
    const to = { r: 1, c: 1 };
    const piece = { type: 'p', color: 'white' };
    // Target has piece
    game.board[1][1] = { type: 'p', color: 'black' };

    const fromCell = document.querySelector('.cell[data-r="0"][data-c="0"]') as HTMLElement;
    const toCell = document.querySelector('.cell[data-r="1"][data-c="1"]') as HTMLElement;
    vi.spyOn(fromCell, 'getBoundingClientRect').mockReturnValue({
      right: 50,
      top: 0,
      width: 50,
      height: 50,
      bottom: 50,
      left: 0,
      x: 0,
      y: 0,
      toJSON: () => {},
    });
    vi.spyOn(toCell, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 100,
      width: 50,
      height: 50,
      bottom: 150,
      right: 150,
      x: 100,
      y: 100,
      toJSON: () => {},
    });

    const promise = BoardRenderer.animateMove(game, from, to, piece as any);

    vi.runAllTimers();
    await promise;

    expect(particleSystem.spawn).toHaveBeenCalledWith(
      expect.any(Number),
      expect.any(Number),
      'CAPTURE',
      expect.any(String)
    );
  });
});
