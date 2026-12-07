/**
 * Replay-Modus: der Ausgangszustand muss gesnapshott werden.
 *
 * Befund (2026-11-17): `reconstructBoardAtMove` baut auf `game.savedGameState`
 * auf — es stellt die Endstellung wieder her und zieht von dort aus Züge
 * zurück. Die Live-Replay-Funktion in `AnalysisUI` setzte den Snapshot nie,
 * also blieb `savedGameState` null und die Navigation heuerte nur die
 * Hervorhebung um, während das Brett auf der Endstellung stehen blieb.
 * Der GIF-Export setzt denselben Snapshot in `replayShell()` selbst und war
 * deshalb der einzige funktionierende Replay-Pfad.
 */
import { describe, test, expect, beforeEach, vi } from 'vitest';

vi.mock('../../js/tutor/PostGameAnalyzer.js', () => ({
  analyzeGame: vi.fn(),
  classifyMove: vi.fn(),
  QUALITY_METADATA: { book: { symbol: 'B' } },
  qualityLabel: (q: string) => q,
}));

const { AnalysisUI } = await import('../../js/ui/AnalysisUI.js');

function el(id: string): HTMLElement {
  const e = document.createElement('div');
  e.id = id;
  document.body.appendChild(e);
  return e;
}

const REPLAY_IDS = [
  'replay-overlay',
  'replay-board',
  'replay-step-number',
  'replay-move-number',
  'replay-class-badge',
  'replay-class-label',
  'replay-eval-value',
  'replay-better-content',
  'replay-prev-btn',
  'replay-next-btn',
  'replay-close-btn',
];

/** Endstellung: der schwarze Kanzler steht auf b6 (2,6), weiß hat e2e4 gemacht. */
function endBoard(): unknown[][] {
  const board = Array.from({ length: 9 }, () => Array(9).fill(null));
  board[2][6] = { type: 'c', color: 'black', hasMoved: true };
  board[6][4] = { type: 'p', color: 'white', hasMoved: true };
  return board;
}

function makeGame() {
  return {
    moveHistory: [
      { from: { r: 7, c: 4 }, to: { r: 6, c: 4 }, notation: 'e2e4', captured: null, piece: null },
      { from: { r: 0, c: 5 }, to: { r: 2, c: 6 }, notation: 'c8b6', captured: null, piece: null },
    ],
    board: endBoard(),
    turn: 'black',
    selectedSquare: null,
    validMoves: null,
    lastMoveHighlight: null,
    savedGameState: null,
    replayMode: false,
    moveController: { reconstructBoardAtMove: vi.fn() },
  };
}

describe('AnalysisUI-Replay: Ausgangszustand', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    REPLAY_IDS.forEach(el);
  });

  test('enterReplayMode snapshottet die Endstellung', () => {
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);

    ui.enterReplayMode();

    // Ohne diesen Snapshot blieb das Brett bei der Navigation unverändert.
    const saved = game.savedGameState as { board: unknown[][] } | null;
    expect(saved).not.toBeNull();
    expect(saved?.board).toEqual(endBoard());
  });

  test('exitReplayMode stellt die Endstellung wieder her', () => {
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);
    ui.enterReplayMode();

    // Die Navigation verändert das Brett (hier simuliert).
    game.board = Array.from({ length: 9 }, () => Array(9).fill(null));

    ui.exitReplayMode();

    expect(game.board).toEqual(endBoard());
    expect(game.savedGameState).toBeNull();
  });

  test('reconstructBoardAtMove wird während des Replays aufgerufen', () => {
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);

    ui.enterReplayMode();

    expect(game.moveController.reconstructBoardAtMove).toHaveBeenCalled();
  });

  test('replayMode schottet das Brett ab und wird beim Verlassen gelöst', () => {
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);
    expect(game.replayMode).toBeFalsy();

    ui.enterReplayMode();
    // BoardRenderer (Drag/Hover) und GameController.handleCellClick lesen
    // genau diesen Schalter — ohne ihn ist das Brett im Replay klickbar.
    expect(game.replayMode).toBe(true);

    ui.exitReplayMode();
    expect(game.replayMode).toBe(false);
  });
});

describe('AnalysisUI-Replay: Navigation per Button und Tastatur', () => {
  function stepText(): string {
    return document.getElementById('replay-step-number')!.textContent ?? '';
  }

  test('prev/next buttons step through the game and update the side panel', () => {
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);
    ui.enterReplayMode();
    expect(stepText()).toBe('1 / 2');
    // Keine Analyse im Cache → ehrlicher Leerzustand statt falscher Notation.
    expect(document.getElementById('replay-better-content')!.classList.contains('empty')).toBe(
      true
    );

    document.getElementById('replay-next-btn')!.click();
    expect(stepText()).toBe('2 / 2');

    document.getElementById('replay-prev-btn')!.click();
    expect(stepText()).toBe('1 / 2');

    // Am Anfang: Prev ist ein No-op, kein Unterlauf.
    document.getElementById('replay-prev-btn')!.click();
    expect(stepText()).toBe('1 / 2');
  });

  test('keyboard: ArrowRight/ArrowLeft step, Escape exits and detaches', () => {
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);
    ui.enterReplayMode();
    const overlay = document.getElementById('replay-overlay')!;

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(stepText()).toBe('2 / 2');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(stepText()).toBe('1 / 2');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(overlay.classList.contains('hidden')).toBe(true);
    expect(game.replayMode).toBe(false);

    // Handler sind abgemeldet: Pfeiltasten ändern nichts mehr.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(stepText()).toBe('1 / 2');
  });

  test('renderReplayBoard clones the board container stripped of landmark and duplicate id', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="board-container"><div id="board-wrapper" role="region" aria-label="Schachbrett"><div id="board" data-testid="board"><div class="cell" data-r="0" data-c="0"></div><div class="cell" data-r="0" data-c="1"></div></div></div></div>'
    );
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);

    ui.enterReplayMode();

    const replayBoard = document.getElementById('replay-board')!;
    expect(replayBoard.querySelectorAll('.cell').length).toBe(2);
    // Klon-Semantik abgestreift: keine-landmark-duplikat, keine zweite #board-ID.
    expect(replayBoard.querySelector('#board-wrapper')?.getAttribute('role')).toBeNull();
    expect(replayBoard.querySelector('#board')).toBeNull();

    // Nächster Schritt klont erneut (innerHTML-Reset), statt zu stapeln.
    document.getElementById('replay-next-btn')!.click();
    expect(stepText()).toBe('2 / 2');
    expect(replayBoard.querySelectorAll('.cell').length).toBe(2);
  });
});

describe('AnalysisUI: top-move click', () => {
  test('clicking a top-move item logs its dataset', () => {
    document.body.innerHTML = `
      <div id="analysis-panel">
        <div id="top-moves-content"></div>
      </div>`;
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      const ui = new AnalysisUI({ game: makeGame() } as never);
      ui.updatePanel(
        120,
        [
          {
            move: { from: { r: 6, c: 4 }, to: { r: 4, c: 4 } },
            notation: 'e4',
            score: 30,
          } as never,
        ],
        5,
        100
      );

      const item = document.querySelector<HTMLElement>('.top-move-item')!;
      expect(item).not.toBeNull();
      item.click();
      expect(logSpy).toHaveBeenCalledWith(
        'Top move clicked:',
        expect.objectContaining({ from: '6,4', to: '4,4' })
      );
    } finally {
      logSpy.mockRestore();
    }
  });
});

describe('AnalysisUI-Replay: close button, cache hit and existing board', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    REPLAY_IDS.forEach(el);
  });

  test('close button exits the replay', () => {
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);
    ui.enterReplayMode();

    document.getElementById('replay-close-btn')!.click();

    expect(document.getElementById('replay-overlay')!.classList.contains('hidden')).toBe(true);
    expect(game.replayMode).toBe(false);
  });

  test('shows the cached better-move notation when a classification exists', () => {
    const game = makeGame();
    (game.moveHistory as any)[0] = { ...game.moveHistory[0], classification: 'book' };
    const ui = new AnalysisUI({ game } as never);

    ui.enterReplayMode();

    const better = document.getElementById('replay-better-content')!;
    expect(better.textContent).toContain('B');
    expect(better.classList.contains('empty')).toBe(false);
  });

  test('renderReplayBoard moves a pre-existing #board instead of cloning', () => {
    document
      .getElementById('replay-board')!
      .insertAdjacentHTML('beforeend', '<div id="board"><div class="cell"></div></div>');
    const game = makeGame();
    const ui = new AnalysisUI({ game } as never);

    ui.enterReplayMode();

    const replayBoard = document.getElementById('replay-board')!;
    expect(replayBoard.querySelector('#board')).not.toBeNull();
    expect(replayBoard.querySelectorAll('.cell').length).toBe(1);

    // Position jenseits der Historie: lastMove wird gelöscht statt gesetzt.
    (ui as any).replayPosition = 99;
    (ui as any).renderReplayBoard(game.moveHistory[0]);
    expect((game as any).lastMove).toBeNull();
  });
});
