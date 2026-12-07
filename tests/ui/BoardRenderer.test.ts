import { describe, expect, test, beforeEach, vi } from 'vitest';

// Mock config first
vi.mock('../../js/config.js', () => ({
  BOARD_SIZE: 9,
  PHASES: { PLAY: 'play' },
  PIECE_VALUES: { p: 100, k: 0, r: 500, n: 300, b: 300, q: 900 },
  isBlockedCell: vi.fn(() => false),
}));

// Mock dependencies
vi.mock('../../js/effects.js', () => ({
  particleSystem: { spawn: vi.fn(), spawnTrail: vi.fn() },
  floatingTextManager: { show: vi.fn() },
  shakeScreen: vi.fn(),
  triggerVibration: vi.fn(),
  confettiSystem: { spawn: vi.fn() },
}));

vi.mock('../../js/utils.js', () => ({
  debounce: (fn: any) => fn,
}));

import * as BoardRenderer from '../../js/ui/BoardRenderer.js';

describe('BoardRenderer Component', () => {
  let game: any;

  beforeEach(() => {
    document.body.innerHTML = `
            <div id="board-wrapper">
                <div id="board"></div>
            </div>
            <div id="status-display"></div>
        `;

    (window as any).PIECE_SVGS = {
      white: { p: 'wp', k: 'wk', r: 'wr' },
      black: { p: 'bp', k: 'bk' },
    };
    (window as any)._svgCache = null;

    game = {
      board: Array(9)
        .fill(null)
        .map(() => Array(9).fill(null)),
      boardSize: 9,
      phase: 'play',
      turn: 'white',
      moveHistory: [],
      capturedPieces: { white: [], black: [] },
      arrowRenderer: { highlightMove: vi.fn(), clearArrows: vi.fn() },
      handleCellClick: vi.fn(),
      getValidMoves: vi.fn(() => []),
      isSquareUnderAttack: vi.fn(() => false),
    };

    // Setup DOM mocks for interaction
    document.elementFromPoint = vi.fn();
  });

  test('should initialize and render board correctly', () => {
    game.board[0][0] = { type: 'p', color: 'white' };
    BoardRenderer.initBoardUI(game);
    BoardRenderer.renderBoard(game);

    const boardEl = document.getElementById('board');
    expect(boardEl?.children.length).toBeGreaterThan(0);
    expect(boardEl?.innerHTML).toContain('cell');
  });

  // Axe meldete aria-required-children/parent auf #board: 81 gridcells ohne
  // row-Eltern. Die Reihen-Wrapper tragen role="row" und display:contents.
  test('board exposes a grid/row/gridcell hierarchy', () => {
    BoardRenderer.initBoardUI(game);
    BoardRenderer.renderBoard(game);

    const boardEl = document.getElementById('board');
    const rows = boardEl?.querySelectorAll(':scope > .board-row') ?? [];
    expect(rows.length).toBe(9);
    for (const row of Array.from(rows)) {
      expect(row.getAttribute('role')).toBe('row');
      expect(row.querySelectorAll(':scope > .cell').length).toBe(9);
      for (const cell of Array.from(row.querySelectorAll(':scope > .cell'))) {
        expect(cell.getAttribute('role')).toBe('gridcell');
      }
    }
    // Keine Zelle darf direkter Kind des Grids sein.
    expect(boardEl?.querySelectorAll(':scope > .cell').length).toBe(0);
  });

  // 1fr (= minmax(auto, 1fr)) lässt den Min-Inhalt der Figuren-SVGs die
  // Zeilenhöhe anheben — auf kleinen Viewports wurden die Zellen 24x26.
  test('board grid tracks are minmax(0, 1fr) so cells stay square', () => {
    BoardRenderer.initBoardUI(game);
    BoardRenderer.renderBoard(game);

    const boardEl = document.getElementById('board');
    // jsdom serialisiert 0 als 0px (derselbe Effekt, andere Serialisierung).
    expect(boardEl?.style.gridTemplateRows).toMatch(/^repeat\(9, minmax\(0(px)?, 1fr\)\)$/);
    expect(boardEl?.style.gridTemplateColumns).toMatch(/^repeat\(9, minmax\(0(px)?, 1fr\)\)$/);
  });

  test('should handle piece symbol retrieval', () => {
    const symbol = BoardRenderer.getPieceSymbol({ type: 'p', color: 'white' } as any);
    expect(symbol).toContain('piece-svg');
    expect(symbol).toContain('<svg');
  });

  test('should animate move', async () => {
    vi.useFakeTimers();
    const from = { r: 0, c: 0 };
    const to = { r: 1, c: 1 };
    const piece = { type: 'p', color: 'white' };

    // Setup cells for animation (needs to find them in DOM)
    BoardRenderer.initBoardUI(game);
    BoardRenderer.renderBoard(game);

    const animationPromise = BoardRenderer.animateMove(game, from, to, piece as any);

    // Advance timers for the animation timeout
    vi.advanceTimersByTime(300);

    await animationPromise;
    expect(game.isAnimating).toBe(false);
    vi.useRealTimers();
  });

  test('should handle interaction events', () => {
    BoardRenderer.initBoardUI(game);
    BoardRenderer.renderBoard(game);

    const cell = document.querySelector('.cell');
    if (cell) {
      // Touch events
      const touchStart = new Event('touchstart');
      (touchStart as any).touches = [{ clientX: 0, clientY: 0 }];
      cell.dispatchEvent(touchStart);

      // Mouse events
      cell.dispatchEvent(new Event('mouseover'));
      cell.dispatchEvent(new Event('mouseout'));

      expect(game.handleCellClick).not.toHaveBeenCalled();
    }
  });

  test('flashSquare should not crash when called', () => {
    BoardRenderer.initBoardUI(game);
    BoardRenderer.renderBoard(game);
    // Just verify no error is thrown
    expect(() => BoardRenderer.flashSquare(0, 0, 'check')).not.toThrow();
    expect(() => BoardRenderer.flashSquare(5, 5, 'mate')).not.toThrow();
    expect(() => BoardRenderer.flashSquare(8, 8, 'capture')).not.toThrow();
  });

  test('showMoveQuality should not crash when called', () => {
    BoardRenderer.initBoardUI(game);
    BoardRenderer.renderBoard(game);
    expect(() =>
      BoardRenderer.showMoveQuality(game, { from: { r: 0, c: 0 }, to: { r: 1, c: 1 } }, 'brilliant')
    ).not.toThrow();
    expect(() =>
      BoardRenderer.showMoveQuality(game, { from: { r: 2, c: 2 }, to: { r: 3, c: 3 } }, 'blunder')
    ).not.toThrow();
  });

  test('getPieceText should return correct symbols', () => {
    const pawnSymbol = BoardRenderer.getPieceText({ type: 'p', color: 'white' } as any);
    expect(pawnSymbol).toBe('♙');

    const kingSymbol = BoardRenderer.getPieceText({ type: 'k', color: 'black' } as any);
    expect(kingSymbol).toBe('♚');

    const nullSymbol = BoardRenderer.getPieceText(null);
    expect(nullSymbol).toBe('');
  });

  test('clearPieceCache should clear the cache', () => {
    // Call getPieceSymbol to populate cache
    BoardRenderer.getPieceSymbol({ type: 'p', color: 'white' } as any);
    // Clear should work without error
    BoardRenderer.clearPieceCache();
    // After clear, a new call should still work
    const symbol = BoardRenderer.getPieceSymbol({ type: 'p', color: 'white' } as any);
    expect(symbol).toContain('piece-svg');
  });

  test('drawEngineArrow draws from-to, fades out and removes itself', () => {
    vi.useFakeTimers();
    try {
      BoardRenderer.initBoardUI(game);
      const fromCell = document.querySelector('.cell[data-r="6"][data-c="4"]') as HTMLElement;
      const toCell = document.querySelector('.cell[data-r="4"][data-c="4"]') as HTMLElement;
      fromCell.getBoundingClientRect = () =>
        ({ left: 0, top: 100, width: 50, height: 50 }) as DOMRect;
      toCell.getBoundingClientRect = () =>
        ({ left: 0, top: 0, width: 50, height: 50 }) as DOMRect;

      BoardRenderer.drawEngineArrow({ r: 6, c: 4 }, { r: 4, c: 4 });

      const arrow = document.querySelector<HTMLElement>('.ai-arrow');
      expect(arrow).not.toBeNull();
      // Horizontal nach oben: Start am From-Center, Länge = Distanz der Center.
      expect(arrow!.style.left).toBe('25px');
      expect(arrow!.style.top).toBe('125px');
      expect(arrow!.style.width).toBe('100px');
      expect(arrow!.style.transform).toBe('rotate(-90deg)');
      expect(document.body.contains(arrow)).toBe(true);

      vi.advanceTimersByTime(2000);
      expect(arrow!.style.opacity).toBe('0');
      vi.advanceTimersByTime(500);
      expect(document.body.contains(arrow)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  test('drawEngineArrow ignores squares without cells', () => {
    BoardRenderer.initBoardUI(game);

    BoardRenderer.drawEngineArrow({ r: 99, c: 99 }, { r: 4, c: 4 });

    expect(document.querySelector('.ai-arrow')).toBeNull();
  });

  test('flashSquare marks check briefly and mate permanently, ignores missing cells', () => {
    vi.useFakeTimers();
    try {
      BoardRenderer.initBoardUI(game);
      const cell = document.querySelector('.cell[data-r="6"][data-c="4"]') as HTMLElement;

      BoardRenderer.flashSquare(6, 4, 'check');
      expect(cell.classList.contains('king-check-flash')).toBe(true);
      vi.advanceTimersByTime(1000);
      expect(cell.classList.contains('king-check-flash')).toBe(false);

      BoardRenderer.flashSquare(6, 4, 'mate');
      expect(cell.classList.contains('king-mate-flash')).toBe(true);
      vi.advanceTimersByTime(2000);
      expect(cell.classList.contains('king-mate-flash')).toBe(true);

      expect(() => BoardRenderer.flashSquare(99, 99, 'capture')).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });
});
