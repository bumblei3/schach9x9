import { describe, expect, test, beforeEach, vi } from 'vitest';

// Mock config
vi.mock('../../js/config.js', () => ({
  BOARD_SIZE: 9,
  PHASES: {
    PLAY: 'play',
    ANALYSIS: 'analysis',
    GAME_OVER: 'game_over',
    SETUP_WHITE_PIECES: 'setup_white_pieces',
    SETUP_BLACK_PIECES: 'setup_black_pieces',
    SETUP_WHITE_KING: 'setup_white_king',
    SETUP_BLACK_KING: 'setup_black_king',
  },
  PIECE_VALUES: { p: 100, n: 300, b: 300, r: 500, q: 900, k: 0, a: 800, c: 800, e: 1000 },
}));

// Mock BoardRenderer
vi.mock('../../js/ui/BoardRenderer.js', () => ({
  renderBoard: vi.fn(),
  getPieceSymbol: vi.fn(() => '<svg></svg>'),
}));

// Mock OpeningDatabase + variantTree (defaults keep existing tests unchanged)
vi.mock('../../js/ai/OpeningDatabase.js', () => ({
  getOpeningName: vi.fn(() => undefined),
}));
vi.mock('../../js/analyze/variantTree.js', () => ({
  buildVariantTree: vi.fn().mockResolvedValue([]),
}));

import * as GameStatusUI from '../../js/ui/GameStatusUI.js';
import { getOpeningName } from '../../js/ai/OpeningDatabase.js';
import { openingBookUI } from '../../js/ui/OpeningBookUI.js';
import { buildVariantTree } from '../../js/analyze/variantTree.js';

describe('GameStatusUI Component', () => {
  let game: any;

  beforeEach(() => {
    document.body.innerHTML = `
            <div id="status-display"></div>
            <div id="clock-white"></div>
            <div id="clock-black"></div>
            <div id="captured-white"></div>
            <div id="captured-black"></div>
            <div id="eval-graph-container" class="hidden"><svg id="eval-graph"></svg></div>
            <div id="stat-accuracy"></div>
            <div id="stat-elo"></div>
            <div id="stat-moves"></div>
            <div id="stat-moves-total"></div>
            <div id="stat-captures"></div>
            <div id="stat-best-moves"></div>
            <div id="stat-material"></div>
            <div id="replay-status" class="hidden"></div>
            <div id="replay-exit" class="hidden"></div>
            <div id="replay-control" class="hidden">
                <button id="replay-first"></button><button id="replay-prev"></button>
                <button id="replay-next"></button><button id="replay-last"></button>
                <div id="replay-move-num"></div>
            </div>
            <button id="undo-btn"></button>
            <div id="move-history"></div>
        `;

    game = {
      phase: 'play',
      turn: 'white',
      board: Array(9)
        .fill(null)
        .map(() => Array(9).fill(null)),
      boardSize: 9,
      moveHistory: [],
      capturedPieces: { white: [], black: [] },
      stats: { totalMoves: 0, captures: 0, accuracies: [], playerBestMoves: 0 },
      gameController: {
        jumpToMove: vi.fn(),
        jumpToStart: vi.fn(),
        saveGameToStatistics: vi.fn(),
      },
      calculateMaterialAdvantage: vi.fn(() => 0),
      getEstimatedElo: vi.fn(() => '1000'),
      whiteTime: 600,
      blackTime: 600,
      startClock: vi.fn(),
      stopClock: vi.fn(),
      clockEnabled: true,
    };

    vi.clearAllMocks();
  });

  test('should updateStatus for all phases', () => {
    const phases = [
      { phase: 'play', expected: 'Spiel läuft' },
      { phase: 'analysis', expected: 'Analyse-Modus' },
      { phase: 'game_over', expected: 'Spiel vorbei' },
      { phase: 'setup_white_pieces', expected: 'Weiß: Kaufe Truppen' },
      { phase: 'setup_black_pieces', expected: 'Schwarz: Kaufe Truppen' },
      { phase: 'setup_white_king', expected: 'Weiß: Wähle einen Korridor' },
      { phase: 'setup_black_king', expected: 'Schwarz: Wähle einen Korridor' },
    ];

    phases.forEach(({ phase, expected }) => {
      game.phase = phase;
      GameStatusUI.updateStatus(game);
      expect(document.getElementById('status-display')!.textContent).toContain(expected);
    });
  });

  test('should name the winner, not the side to move, at game over', () => {
    game.phase = 'game_over';
    // Weiß hat matt gesetzt, also ist Schwarz am Zug — die alte Logik
    // verwechselte das und nannte den Verlierer als Sieger.
    game.turn = 'black';
    game.winner = 'white';
    GameStatusUI.updateStatus(game);
    expect(document.getElementById('status-display')!.textContent).toContain('Weiß hat gewonnen');

    game.winner = 'draw';
    GameStatusUI.updateStatus(game);
    expect(document.getElementById('status-display')!.textContent).toContain('Unentschieden');
  });

  test('should update move history ui', () => {
    game.moveHistory = [
      { piece: { type: 'p' }, from: { r: 1, c: 4 }, to: { r: 3, c: 4 } }, // Simple pawn move
      {
        piece: { type: 'n' },
        from: { r: 0, c: 1 },
        to: { r: 2, c: 2 },
        captured: { type: 'p' },
      }, // Capture
      {
        piece: { type: 'k' },
        from: { r: 0, c: 4 },
        to: { r: 0, c: 6 },
        specialMove: { type: 'castling', isKingside: true },
      }, // Castling
      {
        piece: { type: 'p' },
        from: { r: 8, c: 1 },
        to: { r: 0, c: 1 },
        specialMove: { type: 'promotion', promotedTo: 'q' },
      }, // Promotion
    ];

    GameStatusUI.updateMoveHistoryUI(game);
    const historyEl = document.getElementById('move-history')!;
    expect(historyEl.children.length).toBe(4);
    expect(historyEl.children[0].textContent).toContain('1. e6');
    expect(historyEl.children[1].textContent).toContain('Nx');
    expect(historyEl.children[2].textContent).toContain('O-O');
    expect(historyEl.children[3].textContent).toContain('=Q');
  });

  test('should update captured UI with material advantage', () => {
    game.capturedPieces.white = [{ type: 'p', color: 'black' }]; // White captured Black Pawn
    game.capturedPieces.black = [{ type: 'q', color: 'white' }]; // Black captured White Queen

    game.board[0][0] = { type: 'p', color: 'white' };
    game.board[0][1] = { type: 'q', color: 'black' };

    GameStatusUI.updateCapturedUI(game);

    // Unten („captured-black“) steht der Spieler, hier Weiß.
    const whiteContainer = document.getElementById('captured-black')!;
    const blackContainer = document.getElementById('captured-white')!;

    expect(whiteContainer.children.length).toBe(1); // One captured pawn
    expect(blackContainer.children.length).toBe(2); // One captured queen + adv display

    expect(blackContainer.textContent).toContain('+800');
  });

  test('should update statistics display', () => {
    game.stats.totalMoves = 10;
    game.stats.accuracies = [90, 100]; // Avg 95
    (game.calculateMaterialAdvantage as any).mockReturnValue(500);

    GameStatusUI.updateStatistics(game);

    expect(document.getElementById('stat-moves')!.textContent).toBe('10');
    expect(document.getElementById('stat-accuracy')!.textContent).toBe('95%');
    expect(document.getElementById('stat-material')!.textContent).toBe('+500');
    expect(document.getElementById('stat-elo')!.textContent).toBe('1000');
  });

  test('should update clock UI highlighting', () => {
    game.turn = 'white';
    game.whiteTime = 20; // Low time

    GameStatusUI.updateClockUI(game);

    expect(document.getElementById('clock-white')!.classList.contains('active')).toBe(true);
    expect(document.getElementById('clock-white')!.classList.contains('low-time')).toBe(true);
    expect(document.getElementById('clock-black')!.classList.contains('active')).toBe(false);
  });


  test('should render eval graph and handle clicks', () => {
    game.moveHistory = [{ evalScore: 100 }, { evalScore: 200 }, { evalScore: -50 }];

    GameStatusUI.renderEvalGraph(game);
    const svg = document.getElementById('eval-graph')!;
    expect(svg.innerHTML).toContain('class="eval-line"');

    const point = svg.querySelector('.eval-point') as any; // First point
    expect(point).toBeDefined();

    game.gameController.jumpToMove = vi.fn();

    point.closest = vi.fn(selector => {
      return selector === '.eval-point' ? point : null;
    });

    const clickEvent = new MouseEvent('click', { bubbles: true });
    point.dispatchEvent(clickEvent);

    expect(game.gameController.jumpToStart).toHaveBeenCalled();
  });

  test('should handle empty move history gracefully', () => {
    GameStatusUI.updateMoveHistoryUI(game);
    const historyEl = document.getElementById('move-history')!;
    expect(historyEl.children.length).toBe(0);
    expect((document.getElementById('undo-btn') as HTMLButtonElement).disabled).toBe(true);
  });

  test('move history renders pawn captures, queenside castling, time and quality badge', () => {
    game.moveHistory = [
      {
        piece: { type: 'p', color: 'white' },
        captured: { type: 'n', color: 'black' },
        from: { r: 6, c: 4 },
        to: { r: 5, c: 4 },
        timeUsed: 1500,
        classification: 'blunder',
      },
      {
        piece: { type: 'k', color: 'black' },
        from: { r: 0, c: 4 },
        to: { r: 0, c: 2 },
        specialMove: { type: 'castling', isKingside: false },
      },
      {
        piece: { type: 'p', color: 'black' },
        captured: { type: 'p', color: 'white' },
        from: { r: 3, c: 3 },
        to: { r: 2, c: 4 },
        specialMove: { type: 'enPassant' },
      },
    ];

    GameStatusUI.updateMoveHistoryUI(game);
    const entries = [...document.querySelectorAll('.move-entry')];
    expect(entries[0].textContent).toContain('exe4');
    expect(entries[0].querySelector('.move-time')?.textContent).toBe('(1.5s)');
    const badge = entries[0].querySelector('.move-quality-badge');
    expect(badge?.textContent).toBe('??');
    expect(badge?.getAttribute('title')).toBe('Blunder');
    expect(entries[1].textContent).toContain('O-O-O');
    expect(entries[2].textContent).toContain('dxe7');
  });

  test('malformed move entry is caught and logged, not thrown', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    game.moveHistory = [{ piece: null, from: { r: 0, c: 0 }, to: { r: 1, c: 1 } }];

    expect(() => GameStatusUI.updateMoveHistoryUI(game)).not.toThrow();
    expect(errSpy).toHaveBeenCalledWith('Error updating move history:', expect.anything());
    errSpy.mockRestore();
  });

  test('updateCapturedUI early-returns without containers', () => {
    document.body.innerHTML = '';
    expect(() => GameStatusUI.updateCapturedUI(game)).not.toThrow();
  });

  test('updateCapturedUI draws the captured pieces instead of letters', () => {
    game.capturedPieces.white = [{ type: 'p', color: 'black' }];
    game.capturedPieces.black = [{ type: 'q', color: 'white' }];
    GameStatusUI.updateCapturedUI(game);
    for (const id of ['captured-black', 'captured-white']) {
      expect(document.querySelectorAll(`#${id} .captured-piece svg`)).toHaveLength(1);
    }
  });

  describe('Zugliste neben dem Brett', () => {
    const move = (type: string, color: string, r: number, c: number) => ({
      from: { r: 0, c: 0 },
      to: { r, c },
      piece: { type, color },
    });
    const rows = () =>
      [...document.querySelectorAll('#side-moves li')].map(li =>
        [...li.children].map(el => el.textContent)
      );

    beforeEach(() => {
      document.body.insertAdjacentHTML('beforeend', '<ol id="side-moves" hidden></ol>');
    });

    test('eine Zeile je Zugpaar, letzter Zug hervorgehoben', () => {
      game.moveHistory = [
        move('p', 'white', 5, 4),
        move('j', 'black', 2, 3),
        move('n', 'white', 6, 2),
      ];
      GameStatusUI.updateMoveHistoryUI(game);
      expect(rows()).toEqual([['e4', 'Jd7'], ['Nc3']]);
      expect(document.querySelector('#side-moves .is-last')!.textContent).toBe('Nc3');
      expect(document.getElementById('side-moves')!.hidden).toBe(false);
    });

    test('Schwarz am Anfang und Reihen auf dem 8×8-Brett', () => {
      game.boardSize = 8;
      game.moveHistory = [move('p', 'black', 3, 4), move('p', 'white', 4, 3)];
      GameStatusUI.updateMoveHistoryUI(game);
      expect(rows()).toEqual([['…', 'e5'], ['d4']]);
    });

    test('ohne Züge ausgeblendet', () => {
      GameStatusUI.updateMoveHistoryUI(game);
      expect(document.getElementById('side-moves')!.hidden).toBe(true);
    });
  });

  test('zeigt die Spielstufe nur gegen die KI in normalen Partien', () => {
    document.body.insertAdjacentHTML('beforeend', '<div id="opponent-level"></div>');
    const level = () => {
      GameStatusUI.updateStatus(game);
      return document.getElementById('opponent-level')!.textContent;
    };
    Object.assign(game, { isAI: true, mode: 'classic', difficulty: 'hard' });
    expect(level()).toBe('Schwer');
    game.mode = 'campaign';
    expect(level()).toBe('');
    Object.assign(game, { isAI: false, mode: 'classic' });
    expect(level()).toBe('');
  });

  test('updateOpeningUI shows the opening name when found', () => {
    document.body.innerHTML +=
      '<div id="opening-name-container" class="hidden"><span id="opening-name"></span></div>';
    vi.mocked(getOpeningName).mockReturnValue('Testöffnung' as never);
    game.getBoardHash = () => 'hash1';

    GameStatusUI.updateOpeningUI(game);

    expect(document.getElementById('opening-name')!.textContent).toBe('Testöffnung');
    expect(document.getElementById('opening-name-container')!.classList.contains('hidden')).toBe(
      false
    );
  });

  test('updateOpeningUI hides after 15 moves without an opening', () => {
    document.body.innerHTML +=
      '<div id="opening-name-container"><span id="opening-name"></span></div>';
    vi.mocked(getOpeningName).mockReturnValue(undefined as never);
    game.getBoardHash = () => 'hash-x';
    game.moveHistory = Array(16).fill({});

    GameStatusUI.updateOpeningUI(game);

    expect(document.getElementById('opening-name-container')!.classList.contains('hidden')).toBe(
      true
    );
  });

  test('updateOpeningUI syncs a visible OpeningBookUI', () => {
    document.body.innerHTML +=
      '<div id="opening-name-container"><span id="opening-name"></span></div>';
    vi.mocked(getOpeningName).mockReturnValue(undefined as never);
    game.getBoardHash = () => 'hash-y';
    (openingBookUI as any).isVisible = true;
    const setGameSpy = vi.spyOn(openingBookUI, 'setGame').mockImplementation(() => {});
    const updSpy = vi.spyOn(openingBookUI, 'updateCurrentOpening').mockImplementation(() => {});
    try {
      GameStatusUI.updateOpeningUI(game);
      expect(setGameSpy).toHaveBeenCalledWith(game);
      expect(updSpy).toHaveBeenCalled();
    } finally {
      (openingBookUI as any).isVisible = false;
      setGameSpy.mockRestore();
      updSpy.mockRestore();
    }
  });

  test('black clock gets active + low-time when to move and low', () => {
    game.turn = 'black';
    game.whiteTime = 600;
    game.blackTime = 20;

    GameStatusUI.updateClockUI(game);

    const black = document.getElementById('clock-black')!;
    expect(black.classList.contains('active')).toBe(true);
    expect(black.classList.contains('low-time')).toBe(true);
    expect(document.getElementById('clock-white')!.classList.contains('active')).toBe(false);
  });

  test('renderEvalGraph returns early while animating', () => {
    const svg = document.getElementById('eval-graph')!;
    svg.innerHTML = 'SENTINEL';
    game.isAnimating = true;

    GameStatusUI.renderEvalGraph(game);

    expect(svg.innerHTML).toBe('SENTINEL');
  });

  test('eval graph click on background does nothing; on a point jumps', () => {
    game.moveHistory = [{ evalScore: 100 }, { evalScore: 200 }];
    GameStatusUI.renderEvalGraph(game);
    const svg = document.getElementById('eval-graph')!;
    const jumpToMove = vi.fn();
    game.gameController.jumpToMove = jumpToMove;
    game.gameController.jumpToStart = vi.fn();

    svg.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(jumpToMove).not.toHaveBeenCalled();

    const points = svg.querySelectorAll('.eval-point');
    expect(points.length).toBeGreaterThan(1);
    (points[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(jumpToMove).toHaveBeenCalledWith(0);
  });

  test('renderMaterialGraph clears the svg on empty history', () => {
    document.body.innerHTML +=
      '<div id="material-graph-container"><svg id="material-graph">SENTINEL</svg></div>';
    game.moveHistory = [];

    GameStatusUI.renderMaterialGraph(game);

    expect(document.getElementById('material-graph')!.innerHTML).toBe('');
  });

  test('renderMoveTimeGraph clears the svg on empty history', () => {
    document.body.innerHTML +=
      '<div id="move-time-graph-container"><svg id="move-time-graph">SENTINEL</svg></div>';
    game.moveHistory = [];

    GameStatusUI.renderMoveTimeGraph(game);

    expect(document.getElementById('move-time-graph')!.innerHTML).toBe('');
  });

  test('renderVariantTree returns early without moves', async () => {
    document.body.innerHTML +=
      '<div id="variant-tree-container" class="hidden"><div id="variant-tree"></div></div>';
    game.moveHistory = [];

    await GameStatusUI.renderVariantTree(game);

    expect(document.getElementById('variant-tree-container')!.classList.contains('hidden')).toBe(
      true
    );
  });

  test('renderVariantTree keeps the root untouched when no nodes', async () => {
    document.body.innerHTML +=
      '<div id="variant-tree-container" class="hidden"><div id="variant-tree">SENTINEL</div></div>';
    game.moveHistory = [{}];
    vi.mocked(buildVariantTree).mockResolvedValueOnce([]);

    await GameStatusUI.renderVariantTree(game);

    expect(document.getElementById('variant-tree')!.textContent).toBe('SENTINEL');
  });

  test('renderVariantTree renders root lines with scores and continuations', async () => {
    document.body.innerHTML +=
      '<div id="variant-tree-container" class="hidden"><div id="variant-tree"></div></div>';
    game.moveHistory = [{}];
    vi.mocked(buildVariantTree).mockResolvedValueOnce([
      {
        move: { from: { r: 6, c: 4 }, to: { r: 4, c: 4 } },
        score: 120,
        continuation: [{ from: { r: 1, c: 4 }, to: { r: 3, c: 4 } }],
      },
      {
        move: { from: { r: 7, c: 2 }, to: { r: 5, c: 3 } },
        score: -30,
        continuation: [],
      },
    ] as never);

    await GameStatusUI.renderVariantTree(game);

    const lines = document.querySelectorAll('#variant-tree .variant-root');
    expect(lines.length).toBe(2);
    expect(lines[0].textContent).toContain('e3–e5');
    expect(lines[0].textContent).toContain('(+120)');
    expect(lines[0].textContent).toContain('e8–e6');
    expect(lines[1].textContent).toContain('(-30)');
    expect(lines[1].textContent).not.toContain('→');
  });

  test('updateStatistics marks negative material advantage', () => {
    game.stats.totalMoves = 10;
    game.stats.accuracies = [90, 100];
    (game.calculateMaterialAdvantage as any).mockReturnValue(-300);

    GameStatusUI.updateStatistics(game);

    const el = document.getElementById('stat-material')!;
    expect(el.textContent).toBe('-300');
    expect(el.classList.contains('negative')).toBe(true);
    expect(el.classList.contains('positive')).toBe(false);
  });
});
