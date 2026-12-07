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

  // --- Drag & Drop + Touch (BoardRenderer-Zell-Handler) ---------------------

  function cellAt(r: number, c: number): HTMLElement {
    return document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`) as HTMLElement;
  }

  function dragEvent(type: string, data = ''): any {
    const ev = new Event(type, { bubbles: true, cancelable: true }) as any;
    ev.dataTransfer = {
      setData: vi.fn(),
      getData: vi.fn(() => data),
      setDragImage: vi.fn(),
      dropEffect: '',
      effectAllowed: '',
    };
    return ev;
  }

  function setupDragGame() {
    game.board[6][4] = { type: 'p', color: 'white' };
    game.getValidMoves = vi.fn(() => [{ r: 4, c: 4 }]);
    BoardRenderer.initBoardUI(game);
    BoardRenderer.renderBoard(game);
  }

  test('dragstart marks valid targets, shows the drag image and cleans it up', () => {
    vi.useFakeTimers();
    try {
      setupDragGame();
      const source = cellAt(6, 4);
      const ev = dragEvent('dragstart');
      source.dispatchEvent(ev);

      expect(source.classList.contains('dragging')).toBe(true);
      expect(cellAt(4, 4).classList.contains('drag-target')).toBe(true);
      expect(ev.dataTransfer.setData).toHaveBeenCalledWith('text/plain', '6,4');
      expect(ev.dataTransfer.setDragImage).toHaveBeenCalled();

      const dragImage = [...document.body.children].find(
        el => (el as HTMLElement).style?.opacity === '0.8'
      ) as HTMLElement;
      expect(dragImage).toBeDefined();

      vi.advanceTimersByTime(0);
      expect(document.body.contains(dragImage)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  test('dragstart on an empty cell is prevented', () => {
    setupDragGame();
    const ev = dragEvent('dragstart');
    cellAt(0, 0).dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(cellAt(0, 0).classList.contains('dragging')).toBe(false);
  });

  test('dragover/drop/dragend drive the drop on a legal target and clear state', () => {
    setupDragGame();
    const source = cellAt(6, 4);
    const target = cellAt(4, 4);
    const illegal = cellAt(0, 0);

    source.dispatchEvent(dragEvent('dragstart'));

    const overEv = dragEvent('dragover', '6,4');
    target.dispatchEvent(overEv);
    expect(target.classList.contains('drag-over')).toBe(true);

    illegal.dispatchEvent(dragEvent('dragover', '6,4'));
    expect(illegal.classList.contains('drag-over')).toBe(false);

    target.dispatchEvent(dragEvent('dragleave'));
    expect(target.classList.contains('drag-over')).toBe(false);

    target.dispatchEvent(dragEvent('dragover', '6,4'));
    expect(target.classList.contains('drag-over')).toBe(true);
    target.dispatchEvent(dragEvent('drop', '6,4'));
    expect(game.selectedSquare).toEqual({ r: 6, c: 4 });
    expect(game.handleCellClick).toHaveBeenCalledWith(4, 4);
    expect(target.classList.contains('drag-over')).toBe(false);

    source.dispatchEvent(dragEvent('dragend'));
    expect(source.classList.contains('dragging')).toBe(false);
    expect(document.querySelectorAll('.cell.drag-target').length).toBe(0);
  });

  test('dragend clears a lingering drag-over highlight', () => {
    setupDragGame();
    const source = cellAt(6, 4);
    const target = cellAt(4, 4);

    source.dispatchEvent(dragEvent('dragstart'));
    target.dispatchEvent(dragEvent('dragover', '6,4'));
    expect(target.classList.contains('drag-over')).toBe(true);

    source.dispatchEvent(dragEvent('dragend'));
    expect(target.classList.contains('drag-over')).toBe(false);
    expect(source.classList.contains('dragging')).toBe(false);
    expect(document.querySelectorAll('.cell.drag-target').length).toBe(0);
  });

  test('drop on an illegal target does not call handleCellClick', () => {
    setupDragGame();
    const illegal = cellAt(0, 0);
    illegal.dispatchEvent(dragEvent('drop', '6,4'));
    expect(game.handleCellClick).not.toHaveBeenCalled();
  });

  test('touch drag: start marks targets, move highlights, end drops and cleans up', () => {
    setupDragGame();
    const source = cellAt(6, 4);
    const target = cellAt(4, 4);
    const touchEvent = (type: string, x: number, y: number) => {
      const ev = new Event(type, { bubbles: true, cancelable: true }) as any;
      ev.touches = [{ clientX: x, clientY: y }];
      ev.changedTouches = [{ clientX: x, clientY: y }];
      return ev;
    };

    source.dispatchEvent(touchEvent('touchstart', 10, 20));
    expect(source.classList.contains('dragging')).toBe(true);
    expect(target.classList.contains('drag-target')).toBe(true);
    const dragEl = [...document.body.children].find(
      el => (el as HTMLElement).style?.position === 'fixed'
    ) as HTMLElement;
    expect(dragEl).toBeDefined();

    (document.elementFromPoint as any).mockImplementation(() => target);
    source.dispatchEvent(touchEvent('touchmove', 5, 6));
    expect(target.classList.contains('drag-over')).toBe(true);
    // cellSize 0 in jsdom → Fallback 64: left = 5 - 32.
    expect(dragEl.style.left).toBe('-27px');

    // Zweiter Move: vorheriges Highlight wird geräumt und neu gesetzt.
    source.dispatchEvent(touchEvent('touchmove', 5, 6));
    expect(target.classList.contains('drag-over')).toBe(true);

    source.dispatchEvent(touchEvent('touchend', 5, 6));
    expect(game.selectedSquare).toEqual({ r: 6, c: 4 });
    expect(game.handleCellClick).toHaveBeenCalledWith(4, 4);
    expect(document.body.contains(dragEl)).toBe(false);
    expect(document.querySelectorAll('.cell.drag-target').length).toBe(0);
    expect(source.classList.contains('dragging')).toBe(false);
  });

  test('touchmove/touchend without a preceding touchstart are no-ops', () => {
    setupDragGame();
    const cell = cellAt(6, 4);
    const move = new Event('touchmove', { bubbles: true, cancelable: true }) as any;
    move.touches = [{ clientX: 1, clientY: 2 }];
    expect(() => cell.dispatchEvent(move)).not.toThrow();

    const end = new Event('touchend', { bubbles: true, cancelable: true }) as any;
    end.changedTouches = [{ clientX: 1, clientY: 2 }];
    expect(() => cell.dispatchEvent(end)).not.toThrow();
    expect(game.handleCellClick).not.toHaveBeenCalled();
  });

  test('re-init removes stale coordinate labels instead of duplicating them', () => {
    BoardRenderer.initBoardUI(game);
    const wrapper = document.getElementById('board-wrapper')!;
    expect(wrapper.querySelectorAll('.col-labels').length).toBe(1);

    BoardRenderer.initBoardUI(game);
    expect(wrapper.querySelectorAll('.col-labels').length).toBe(1);
    expect(wrapper.querySelectorAll('.row-labels').length).toBe(1);
  });
});
