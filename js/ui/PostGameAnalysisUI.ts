/**
 * Post-Game Analysis UI - Shows game stats and analysis button in game-over overlay
 */
import * as PostGameAnalyzerModule from '../tutor/PostGameAnalyzer.js';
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
import { showModal, updateMoveHistoryUI } from '../ui.js';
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

/**
 * Displays game stats and shows the "Nachspiel-Analyse" button
 */
export function showPostGameStats(
  game: PostGame,
  _result: 'win' | 'draw',
  _winnerColor: Player | null
): void {
  const btnEl = document.getElementById('postgame-analysis-btn');
  if (!btnEl || !renderStats(game)) return;
  btnEl.style.display = 'inline-block';

  // Wire button click
  const newBtn = btnEl.cloneNode?.(true) as HTMLButtonElement | null;
  if (newBtn && btnEl.parentNode) {
    btnEl.parentNode.replaceChild(newBtn, btnEl);
    newBtn.addEventListener('click', () => {
      void showPostGameAnalysis(game);
    });
  }
}

/** Zeichnet die Übersicht; Prozentwerte nur für Seiten, die die Engine bewertet hat. */
function renderStats(game: PostGame): boolean {
  const statsEl = document.getElementById('game-over-stats');
  if (!statsEl) return false;
  const rated = (color: Player): boolean =>
    game.moveHistory.some(m => m.piece?.color === color && m.classification);
  const accuracy = (color: Player, value: number): string => (rated(color) ? `${value}%` : '–');

  // Analyze both sides
  const whiteAnalysis = analyzeGame(game.moveHistory, 'white');
  const blackAnalysis = analyzeGame(game.moveHistory, 'black');

  // Build stats HTML
  const renderCounts = (counts: Record<string, number>): string => {
    const order: string[] = [
      'brilliant',
      'great',
      'best',
      'excellent',
      'good',
      'inaccuracy',
      'mistake',
      'blunder',
      'book',
    ];
    return order
      .filter(q => counts[q] > 0)
      .map(q => {
        const meta =
          PostGameAnalyzerModule.QUALITY_METADATA[
            q as keyof typeof PostGameAnalyzerModule.QUALITY_METADATA
          ];
        if (!meta) return '';
        return `<span style="display:inline-flex;align-items:center;gap:4px;margin:2px 6px;padding:2px 8px;border-radius:4px;background:${meta.color}22;border:1px solid ${meta.color}44;color:${meta.color};font-size:0.75rem;font-weight:600;">
          ${meta.symbol} ${PostGameAnalyzerModule.qualityLabel(q as keyof typeof PostGameAnalyzerModule.QUALITY_METADATA)}: ${counts[q]}
        </span>`;
      })
      .join('');
  };

  statsEl.innerHTML = `
    <div style="display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;margin-bottom:0.5rem;">
      <div style="flex:1;min-width:140px;text-align:center;">
        <div style="font-weight:bold;color:#4ade80;margin-bottom:4px;">${t('analysis.white')}</div>
        <div style="font-size:1.5rem;font-weight:bold;color:#4ade80;">${accuracy('white', whiteAnalysis.accuracy)}</div>
        <div style="font-size:0.7rem;color:#94a3b8;margin-top:2px;">
          ${moveCount(whiteAnalysis.totalMoves)}
        </div>
      </div>
      <div style="flex:1;min-width:140px;text-align:center;">
        <div style="font-weight:bold;color:#f87171;margin-bottom:4px;">${t('analysis.black')}</div>
        <div style="font-size:1.5rem;font-weight:bold;color:#f87171;">${accuracy('black', blackAnalysis.accuracy)}</div>
        <div style="font-size:0.7rem;color:#94a3b8;margin-top:2px;">
          ${moveCount(blackAnalysis.totalMoves)}
        </div>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center;max-height:120px;overflow-y:auto;">
      <div style="flex:1;min-width:160px;">
        <div style="font-size:0.7rem;color:#94a3b8;margin-bottom:4px;text-align:center;">
          ${t('analysis.white')}
        </div>
        <div style="text-align:center;">${renderCounts(whiteAnalysis.counts)}</div>
      </div>
      <div style="flex:1;min-width:160px;">
        <div style="font-size:0.7rem;color:#94a3b8;margin-bottom:4px;text-align:center;">
          ${t('analysis.black')}
        </div>
        <div style="text-align:center;">${renderCounts(blackAnalysis.counts)}</div>
      </div>
    </div>
  `;

  if (!rated('white') && !rated('black')) {
    const hint = document.createElement('p');
    hint.style.cssText = 'margin:0.5rem 0 0;font-size:0.85rem;color:#94a3b8;text-align:center;';
    hint.textContent = t('review.runHint');
    statsEl.appendChild(hint);
  }
  statsEl.style.display = 'block';
  return true;
}

/** Läuft gerade eine Analyse, startet ein zweiter Klick keine weitere. */
let running = false;

/** Bewertet die Partie mit der Engine und legt Aufgaben aus den Fehlern an. */
async function showPostGameAnalysis(game: PostGame): Promise<void> {
  if (running) return;
  const { analysisUI } = game.gameController ?? {};
  const { aiController } = game;
  // Gegen den Computer zählen nur die eigenen Züge, zu zweit beide Seiten.
  const colors: Player[] = game.isAI ? [game.playerColor] : ['white', 'black'];
  if (!analysisUI || !aiController || game.moveHistory.length === 0) {
    showSummary(game, colors, t('review.noMoves'), 0);
    return;
  }

  running = true;
  let cancelled = false;
  const workers = aiController.createReviewWorkers();
  const parallel = ReviewWorkers.parallelism();
  showModal(t('analysis.gameAnalysis'), '<p id="review-progress" role="status"></p>', [
    {
      text: t('tutor.cancel'),
      class: 'btn-secondary',
      callback: () => {
        cancelled = true;
        workers.dispose();
      },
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
      showSummary(game, colors, t('review.failed'), 0);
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
    renderStats(game);
    showSummary(game, colors, note, added);
  } catch (e) {
    logger.error('[PostGameAnalysis] failed:', e);
    if (!cancelled) showSummary(game, colors, t('review.failed'), 0);
  } finally {
    running = false;
    workers.dispose();
  }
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
          return `<div class="player-stats">
            <h3>${t(color === 'white' ? 'piece.colorWhite' : 'piece.colorBlack')}</h3>
            <div class="accuracy ${level}">${stats.accuracy}%</div>
            ${ui?.renderStatCounts(stats.counts) ?? ''}
          </div>`;
        })
        .join('')
    : '';
  const actions: Parameters<typeof showModal>[2] = [
    { text: t('analysis.close'), class: 'btn-secondary' },
  ];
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
  if (added > 0) {
    actions.push({
      text: t('mistakes.practiseCount', { count: added }),
      class: 'btn-primary',
      callback: () => void startPractice(),
    });
  }
  const summary = columns ? `<div class="analysis-summary">${columns}</div>` : '';
  showModal(
    t('analysis.modalTitle'),
    `${summary}${note ? `<p style="margin-top:0.75rem">${note}</p>` : ''}`,
    actions
  );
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
  const statsEl = document.getElementById('game-over-stats');
  const btnEl = document.getElementById('postgame-analysis-btn');
  if (statsEl) statsEl.style.display = 'none';
  if (btnEl) btnEl.style.display = 'none';
}
