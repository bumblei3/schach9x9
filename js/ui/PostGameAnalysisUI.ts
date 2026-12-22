/**
 * Post-Game Analysis UI - Shows game stats and analysis button in game-over overlay
 */
import { analyzeGame } from '../tutor/PostGameAnalyzer.js';
import type { MoveHistoryEntry } from '../gameEngine.js';
import type { AnalysisUI } from './AnalysisUI.js';
import type { AIController } from '../aiController.js';
import type { Player } from '../types/core.js';
import { findMistakes, reviewGame, type ReviewBoard } from '../tutor/gameReview.js';
import { ReviewWorkers } from '../tutor/reviewWorkers.js';
import { ownMistakes } from '../ownMistakes.js';
import { BOARD_SHAPES } from '../config.js';
import { logger } from '../logger.js';
import { updateMoveHistoryUI } from '../ui.js';
import { t } from '../i18n.js';

function moveCount(n: number): string {
  return `${n} ${n === 1 ? t('statistics.moveShort') : t('statistics.movesShort')}`;
}

interface PostGame {
  moveHistory: MoveHistoryEntry[];
  playerColor: Player;
  isAI?: boolean;
  boardSize?: number;
  boardShape?: string;
  aiController?: Pick<AIController, 'createReviewWorkers'> | null;
  gameController?: {
    analysisUI?: Pick<
      AnalysisUI,
      'collectBoardStates' | 'renderStatCounts' | 'enterReplayMode'
    > | null;
  } | null;
}

/** Läuft gerade eine Analyse, bricht dieser Aufruf sie ab. */
let cancelRunning: (() => void) | null = null;

/** Zeigt im Spielende-Fenster die Zugzahl und den Knopf „Fehler ansehen“. */
export function showPostGameStats(game: PostGame): void {
  cancelRunning?.();
  const statsEl = document.getElementById('game-over-stats');
  const btnEl = document.getElementById('postgame-analysis-btn');
  if (!statsEl || !btnEl) return;
  setRestartPrimary(true);
  statsEl.innerHTML = `<p class="game-over-moves">${moveCount(Math.ceil(game.moveHistory.length / 2))}</p>`;
  statsEl.style.display = 'block';
  btnEl.style.display = 'inline-block';
  btnEl.onclick = () => void showPostGameAnalysis(game);
}

/** Nur eine Aktion im Fenster ist hervorgehoben. */
function setRestartPrimary(primary: boolean): void {
  const restart = document.getElementById('restart-btn-overlay');
  restart?.classList.toggle('btn-primary', primary);
  restart?.classList.toggle('btn-secondary', !primary);
}

interface Action {
  text: string;
  class: string;
  callback: () => void;
}

/** Ersetzt den Inhalt des Ergebnisbereichs und setzt den Fokus auf die erste Aktion. */
function renderPanel(html: string, actions: Action[]): void {
  const statsEl = document.getElementById('game-over-stats');
  if (!statsEl) return;
  statsEl.innerHTML = `${html}<div class="modal-buttons"></div>`;
  const row = statsEl.querySelector('.modal-buttons')!;
  for (const action of actions) {
    const btn = document.createElement('button');
    btn.textContent = action.text;
    btn.className = action.class;
    btn.onclick = action.callback;
    row.appendChild(btn);
  }
  (row.querySelector('button') ?? document.getElementById('restart-btn-overlay'))?.focus();
}

/** Bewertet die Partie mit der Engine und legt Aufgaben aus den Fehlern an. */
async function showPostGameAnalysis(game: PostGame): Promise<void> {
  if (cancelRunning) return;
  const { analysisUI } = game.gameController ?? {};
  const { aiController } = game;
  // Gegen den Computer zählen nur die eigenen Züge, zu zweit beide Seiten.
  const colors: Player[] = game.isAI ? [game.playerColor] : ['white', 'black'];
  if (!analysisUI || !aiController || game.moveHistory.length === 0) {
    showSummary(game, colors, t('review.noMoves'), 0);
    return;
  }

  let cancelled = false;
  const workers = aiController.createReviewWorkers();
  const parallel = ReviewWorkers.parallelism();
  const cancel = (): void => {
    cancelled = true;
    cancelRunning = null;
    workers.dispose();
  };
  cancelRunning = cancel;
  const btnEl = document.getElementById('postgame-analysis-btn');
  if (btnEl) btnEl.style.display = 'none';
  renderPanel('<p id="review-progress" role="status"></p>', [
    {
      text: t('tutor.cancel'),
      class: 'btn-secondary',
      callback: () => showPostGameStats(game),
    },
  ]);
  const progress = (text: string): void => {
    const el = document.getElementById('review-progress');
    if (el && !cancelled) el.textContent = text;
  };

  try {
    const reviewed = await reviewGame({
      history: game.moveHistory,
      states: analysisUI.collectBoardStates() as ReviewBoard[],
      colors,
      search: workers.search,
      parallel,
      onProgress: (done, total) => progress(t('review.progress', { done, total })),
      isCancelled: () => cancelled,
    });
    if (cancelled) return;
    if (reviewed.length === 0) {
      showFailure();
      return;
    }

    let note = '';
    let added = 0;
    // Aufgaben gibt es vorerst nur auf dem normalen 9×9-Brett.
    if (game.boardSize === 9 && game.boardShape !== BOARD_SHAPES.CROSS) {
      progress(t('review.checkingMistakes'));
      const own = reviewed.filter(m => game.moveHistory[m.index].piece?.color === game.playerColor);
      const mistakes = await findMistakes(own, game.playerColor, workers.search, parallel);
      if (cancelled) return;
      added = ownMistakes.add(mistakes);
      note = added > 0 ? t('review.newMistakes', { count: added }) : t('review.noMistakes');
    }
    updateMoveHistoryUI(game as unknown as Parameters<typeof updateMoveHistoryUI>[0]);
    showSummary(game, colors, note, added);
  } catch (e) {
    logger.error('[PostGameAnalysis] failed:', e);
    if (!cancelled) showFailure();
  } finally {
    // Nach einem Abbruch kann schon die nächste Analyse laufen.
    if (!cancelled) cancel();
  }
}

/** Meldet den Fehler und lässt „Fehler ansehen“ für einen neuen Versuch stehen. */
function showFailure(): void {
  renderPanel(`<p role="status">${t('review.failed')}</p>`, []);
  const btnEl = document.getElementById('postgame-analysis-btn');
  if (btnEl) btnEl.style.display = 'inline-block';
}

function showSummary(game: PostGame, colors: Player[], note: string, added: number): void {
  const ui = game.gameController?.analysisUI;
  const analysed = game.moveHistory.some(m => m.classification);
  const columns = analysed
    ? colors
        .map(color => {
          const stats = analyzeGame(game.moveHistory, color);
          const level =
            stats.accuracy >= 85
              ? 'accuracy-high'
              : stats.accuracy >= 60
                ? 'accuracy-mid'
                : 'accuracy-low';
          // Gegen den Computer steht nur die eigene Seite da, dann ohne Farbe.
          const title =
            colors.length === 1
              ? t('review.accuracy')
              : t(color === 'white' ? 'piece.colorWhite' : 'piece.colorBlack');
          return `<div class="player-stats">
            <h3>${title} <span class="accuracy ${level}">${stats.accuracy}%</span></h3>
            <div class="stat-rows">${ui?.renderStatCounts(stats.counts) ?? ''}</div>
          </div>`;
        })
        .join('')
    : '';
  const actions: Action[] = [];
  if (added > 0) {
    actions.push({
      text: t('mistakes.practiseCount', { count: added }),
      class: 'btn-primary',
      callback: () => void startPractice(),
    });
  }
  if (analysed && ui) {
    actions.push({
      text: t('analysis.reviewGame'),
      class: 'btn-secondary',
      callback: () => {
        document.getElementById('game-over-overlay')?.classList.add('hidden');
        ui.enterReplayMode();
      },
    });
  }
  const btnEl = document.getElementById('postgame-analysis-btn');
  if (btnEl) btnEl.style.display = 'none';
  setRestartPrimary(added === 0);
  const summary = columns ? `<div class="analysis-summary">${columns}</div>` : '';
  renderPanel(`${summary}${note ? `<p>${note}</p>` : ''}`, actions);
}

async function startPractice(): Promise<void> {
  const app = window.app as
    | {
        init: (_points: number, _mode: string) => Promise<void>;
        gameController?: { startOwnMistakePractice: () => void } | null;
      }
    | undefined;
  await app?.init(0, 'puzzle');
  app?.gameController?.startOwnMistakePractice();
}

/**
 * Hides the post-game stats and analysis button
 */
export function hidePostGameStats(): void {
  cancelRunning?.();
  const statsEl = document.getElementById('game-over-stats');
  const btnEl = document.getElementById('postgame-analysis-btn');
  if (statsEl) statsEl.style.display = 'none';
  if (btnEl) btnEl.style.display = 'none';
}
