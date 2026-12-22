/** Spielende-Fenster: Zugzahl, Analyse im selben Fenster, Abbruch und Aufgaben. */
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { showPostGameStats, hidePostGameStats } from '../js/ui/PostGameAnalysisUI.js';

const { reviewGame, findMistakes, addMistakes } = vi.hoisted(() => ({
  reviewGame: vi.fn(),
  findMistakes: vi.fn(),
  addMistakes: vi.fn(),
}));
vi.mock('../js/tutor/gameReview.js', () => ({ reviewGame, findMistakes }));
vi.mock('../js/ownMistakes.js', () => ({ ownMistakes: { add: addMistakes } }));
vi.mock('../js/ui.js', () => ({ updateMoveHistoryUI: vi.fn() }));

const byId = (id: string) => document.getElementById(id)!;
const buttons = () => [...byId('game-over-stats').querySelectorAll('button')];
const labels = () => buttons().map(b => b.textContent);

function makeGame(over: Record<string, unknown> = {}) {
  const move = (color: 'white' | 'black') => ({
    from: { r: 7, c: 4 },
    to: { r: 5, c: 4 },
    piece: { type: 'p' as const, color, hasMoved: false },
  });
  const dispose = vi.fn();
  const enterReplayMode = vi.fn();
  const game = {
    moveHistory: [move('white'), move('black'), move('white')],
    playerColor: 'white' as const,
    isAI: true,
    boardSize: 9,
    aiController: { createReviewWorkers: () => ({ search: vi.fn(), dispose }) },
    gameController: {
      analysisUI: {
        collectBoardStates: () => [],
        renderStatCounts: (c: Record<string, number>) => `Patzer ${c.blunder}`,
        enterReplayMode,
      },
    },
    ...over,
  };
  return {
    game: game as unknown as Parameters<typeof showPostGameStats>[0],
    dispose,
    enterReplayMode,
  };
}

/** Die Engine bewertet den ersten Zug als Patzer. */
function rateFirstMove() {
  reviewGame.mockImplementation(async ({ history }) => {
    history[0].classification = 'blunder';
    return [{ index: 0 }];
  });
}

describe('PostGameAnalysisUI', () => {
  beforeEach(() => {
    hidePostGameStats();
    vi.clearAllMocks();
    findMistakes.mockResolvedValue([]);
    addMistakes.mockReturnValue(0);
    document.body.innerHTML = `
      <div id="game-over-overlay">
        <div id="game-over-stats" style="display: none"></div>
        <button id="restart-btn-overlay" class="btn-primary"></button>
        <button id="postgame-analysis-btn" style="display: none"></button>
      </div>`;
  });

  test('ohne die Elemente passiert nichts', () => {
    document.body.innerHTML = '';
    expect(() => showPostGameStats(makeGame().game)).not.toThrow();
    expect(() => hidePostGameStats()).not.toThrow();
  });

  test('zeigt vor der Analyse nur die Zahl der Züge', () => {
    showPostGameStats(makeGame().game);
    expect(byId('game-over-stats').textContent).toBe('2 Züge');
    expect(byId('game-over-stats').style.display).toBe('block');
    expect(byId('postgame-analysis-btn').style.display).toBe('inline-block');
    hidePostGameStats();
    expect(byId('game-over-stats').style.display).toBe('none');
    expect(byId('postgame-analysis-btn').style.display).toBe('none');
  });

  test('Partie ohne Züge: keine erfundene Genauigkeit', () => {
    showPostGameStats(makeGame({ moveHistory: [] }).game);
    byId('postgame-analysis-btn').click();
    expect(byId('game-over-stats').textContent).toContain('keine Züge');
    expect(byId('game-over-stats').textContent).not.toContain('%');
    expect(reviewGame).not.toHaveBeenCalled();
  });

  test('gegen den Computer steht nur die eigene Genauigkeit da', async () => {
    rateFirstMove();
    const { game, dispose, enterReplayMode } = makeGame();
    showPostGameStats(game);
    byId('postgame-analysis-btn').click();
    await vi.waitFor(() => expect(labels()).toEqual(['Partie durchsehen']));

    const text = byId('game-over-stats').textContent!;
    expect(text).toContain('Deine Genauigkeit');
    expect(text).toContain('Patzer 1');
    expect(text).not.toContain('Schwarz');
    expect(byId('postgame-analysis-btn').style.display).toBe('none');
    expect(byId('restart-btn-overlay').className).toBe('btn-primary');
    await vi.waitFor(() => expect(dispose).toHaveBeenCalledTimes(1));

    buttons()[0].click();
    expect(enterReplayMode).toHaveBeenCalled();
    expect(byId('game-over-overlay').classList.contains('hidden')).toBe(true);
  });

  test('zu zweit stehen beide Seiten da', async () => {
    rateFirstMove();
    showPostGameStats(makeGame({ isAI: false }).game);
    byId('postgame-analysis-btn').click();
    await vi.waitFor(() => expect(labels()).toEqual(['Partie durchsehen']));
    expect(byId('game-over-stats').textContent).toContain('Weiß');
    expect(byId('game-over-stats').textContent).toContain('Schwarz');
  });

  test('„Fehler üben“ steht oben und ist als einzige Aktion hervorgehoben', async () => {
    rateFirstMove();
    addMistakes.mockReturnValue(2);
    const { game } = makeGame();
    showPostGameStats(game);
    byId('postgame-analysis-btn').click();
    await vi.waitFor(() => expect(labels()).toEqual(['Fehler üben (2)', 'Partie durchsehen']));
    expect(document.querySelectorAll('.btn-primary')).toHaveLength(1);
    expect(document.activeElement).toBe(buttons()[0]);

    // Die nächste Partie beginnt wieder mit „Neues Spiel“ als Hauptaktion.
    showPostGameStats(game);
    expect(byId('restart-btn-overlay').className).toBe('btn-primary');
  });

  test('Abbrechen und Schließen beenden die Analyse, ihr Ergebnis erscheint nicht mehr', async () => {
    for (const stop of [() => buttons()[0].click(), hidePostGameStats]) {
      let finish = () => {};
      reviewGame.mockImplementation(
        () => new Promise(resolve => (finish = () => resolve([{ index: 0 }])))
      );
      const { game, dispose } = makeGame();
      showPostGameStats(game);
      byId('postgame-analysis-btn').click();
      expect(labels()).toEqual(['Abbrechen']);
      stop();
      expect(dispose).toHaveBeenCalledTimes(1);
      finish();
      await new Promise(resolve => setTimeout(resolve));
      expect(addMistakes).not.toHaveBeenCalled();
      expect(byId('game-over-stats').textContent).not.toContain('Partie durchsehen');
    }
  });

  test('nach einem Fehler ist ein neuer Versuch möglich', async () => {
    reviewGame.mockRejectedValueOnce(new Error('kaputt'));
    showPostGameStats(makeGame().game);
    byId('postgame-analysis-btn').click();
    await vi.waitFor(() =>
      expect(byId('game-over-stats').textContent).toContain('nicht funktioniert')
    );
    expect(byId('postgame-analysis-btn').style.display).toBe('inline-block');
    rateFirstMove();
    byId('postgame-analysis-btn').click();
    await vi.waitFor(() => expect(labels()).toEqual(['Partie durchsehen']));
  });
});
