/**
 * Engine Analysis UI Component
 */
import { showModal, closeModal, updateMoveHistoryUI, renderEvalGraph } from '../ui.js';
import * as PostGameAnalyzer from '../tutor/PostGameAnalyzer.js';
import type { Game, Piece } from '../gameEngine.js';
import type { AIProgressData } from '../aiEngine';
import type { MoveHistoryEntry } from '../gameEngine.js';
import { renderBoard } from './BoardRenderer.js';
import { updateStatus } from './GameStatusUI.js';
import { t } from '../i18n.js';

interface AnalysisResult {
  score?: number;
  topMoves?: Array<{
    move: { from: { r: number; c: number }; to: { r: number; c: number } };
    score: number;
    notation?: string;
  }>;
  depth?: number;
  nodes?: number;
}

interface PlayerStats {
  accuracy: number;
  counts: Record<string, number>;
}

interface AppWithGame {
  game: Game | { moveHistory: MoveHistoryEntry[]; playerColor?: 'white' | 'black'; gameController?: unknown };
}

export class AnalysisUI {
  private app: AppWithGame;
  panel: HTMLElement | null;
  topMovesContainer: HTMLElement | null;
  panelBarValue: HTMLElement | null;
  evalScoreValue: HTMLElement | null;
  engineInfo: HTMLElement | null;
  // Live search elements
  liveDepth: HTMLElement | null;
  liveNodes: HTMLElement | null;
  liveScore: HTMLElement | null;
  liveTime: HTMLElement | null;
  livePV: HTMLElement | null;
  isAnalyzing: boolean = false;

  constructor(app: AppWithGame) {
    this.app = app;
    this.panel = document.getElementById('analysis-panel');
    this.topMovesContainer = document.getElementById('top-moves-content');
    this.panelBarValue = document.getElementById('eval-bar');
    this.evalScoreValue = document.getElementById('eval-score');

    this.engineInfo = document.getElementById('analysis-engine-info');
    // Live search elements
    this.liveDepth = document.getElementById('live-depth');
    this.liveNodes = document.getElementById('live-nodes');
    this.liveScore = document.getElementById('live-score');
    this.liveTime = document.getElementById('live-time');
    this.livePV = document.getElementById('live-pv');
  }

  get game(): Game {
    return this.app.game as unknown as Game;
  }

  update(analysis: AnalysisResult): void {
    const { score = 0, topMoves = [], depth = 0, nodes = 0 } = analysis;

    this.updatePanel(score, topMoves, depth, nodes);
  }

  updatePanel(
    score: number,
    topMoves: AnalysisResult['topMoves'],
    depth: number,
    nodes: number
  ): void {
    if (!this.panel || this.panel.classList.contains('hidden')) return;

    // Lazily re-acquire DOM refs. AnalysisUI is constructed by DOMHandler
    // early (before #top-moves-content / panel children exist in the DOM),
    // so the cached refs can be null even though the elements are now present.
    // Without this, updatePanel silently skips rendering the live top moves.
    if (this.topMovesContainer === null) {
      this.topMovesContainer = document.getElementById('top-moves-content');
    }
    if (this.evalScoreValue === null) {
      this.evalScoreValue = document.getElementById('eval-score');
    }
    if (this.panelBarValue === null) {
      this.panelBarValue = document.getElementById('eval-bar');
    }
    if (this.engineInfo === null) {
      this.engineInfo = document.getElementById('analysis-engine-info');
    }
    // Update panel score
    const displayScore = (score / 100).toFixed(2);
    const prefix = score > 0 ? '+' : '';
    if (this.evalScoreValue) {
      this.evalScoreValue.textContent = prefix + displayScore;
    }

    // Update panel mini bar
    if (this.panelBarValue) {
      const percentage = Math.max(0, Math.min(100, 50 + score / 20));
      this.panelBarValue.style.width = `${percentage}%`;
    }

    // Update Top Moves
    if (this.topMovesContainer && topMoves) {
      this.topMovesContainer.innerHTML = topMoves
        .map(
          m => `
        <div class="top-move-item" data-from="${m.move.from.r},${m.move.from.c}" data-to="${m.move.to.r},${m.move.to.c}">
          <span class="move-notation">${m.notation || '??'}</span>
          <span class="move-eval">${(m.score / 100).toFixed(1)}</span>
        </div>
      `
        )
        .join('');

      this.topMovesContainer.querySelectorAll('.top-move-item').forEach(item => {
        item.addEventListener('click', () => {
          console.log('Top move clicked:', (item as HTMLElement).dataset);
        });
      });
    }

    // Update engine info
    if (this.engineInfo) {
      this.engineInfo.textContent = `Tiefe: ${depth || '-'} | Knoten: ${nodes || '-'}`;
    }
  }

  // Live progress update during search
  updateLiveProgress(progress: AIProgressData): void {
    if (!this.isAnalyzing) return;

    if (this.liveDepth) {
      this.liveDepth.textContent = progress.depth?.toString() || '-';
    }
    if (this.liveNodes) {
      this.liveNodes.textContent = progress.nodes ? progress.nodes.toLocaleString() : '-';
    }
    if (this.liveScore) {
      const score = progress.score !== undefined ? (progress.score / 100).toFixed(2) : '-';
      const prefix = progress.score !== undefined && progress.score > 0 ? '+' : '';
      this.liveScore.textContent = `${prefix}${score}`;
    }
    if (this.liveTime) {
      this.liveTime.textContent = progress.time ? `${(progress.time / 1000).toFixed(1)}s` : '-';
    }
    if (this.livePV) {
      this.livePV.textContent = progress.pv || '-';
    }

    // Also update the engine info with live data
    if (this.engineInfo && progress.depth !== undefined) {
      const secs = progress.time ? `${(progress.time / 1000).toFixed(1)}s` : '-';
      const nodesStr = progress.nodes?.toLocaleString() || '-';
      this.engineInfo.textContent =
        'Tiefe: ' + progress.depth + ' | Knoten: ' + nodesStr + ' | ' + secs;
    }
  }

  // Update engine info with live data (compat method)
  updateAnalysisStats(data: {
    depth?: number;
    maxDepth?: number;
    nodes?: number;
    score?: number;
    time?: number;
  }): void {
    if (this.liveDepth) this.liveDepth.textContent = data.depth?.toString() || '-';
    if (this.liveNodes) this.liveNodes.textContent = data.nodes?.toLocaleString() || '-';
    if (this.liveTime && data.time) this.liveTime.textContent = `${(data.time / 1000).toFixed(1)}s`;
    if (this.liveScore && data.score !== undefined) {
      const prefix = data.score > 0 ? '+' : '';
      this.liveScore.textContent = `${prefix}${(data.score / 100).toFixed(2)}`;
    }
    if (this.engineInfo) {
      const secs = (data.time ?? 0) / 1000;
      this.engineInfo.textContent =
        'Tiefe: ' +
        (data.depth ?? '-') +
        ' | Knoten: ' +
        (data.nodes?.toLocaleString() ?? '-') +
        ' | ' +
        secs.toFixed(1) +
        's';
    }
  }

  togglePanel(): boolean {
    if (!this.panel) return false;
    const isHidden = this.panel.classList.contains('hidden');
    if (isHidden) {
      this.panel.classList.remove('hidden');
    } else {
      this.panel.classList.add('hidden');
    }
    return !isHidden;
  }

  showAnalysisPrompt(): void {
    showModal(
      t('analysis.fullAnalysisPrompt'),
      t('analysis.fullAnalysisBody'),
      [
        { text: t('tutor.cancel'), class: 'btn-secondary' },
        {
          text: t('analysis.analyse'),
          class: 'btn-primary',
          callback: () => this.startFullAnalysis(),
        },
      ]
    );
  }

  async startFullAnalysis(): Promise<void> {
    if (!this.game || !this.game.moveHistory || this.game.moveHistory.length === 0) {
      this.isAnalyzing = false;
      return;
    }

    const { analyzeGame, classifyMove } = PostGameAnalyzer;

    this.isAnalyzing = true;
    showModal(t('analysis.gameAnalysis'), t('analysis.analysing'), []);

    const states = this.collectBoardStates();
    const results: AnalysisResult[] = [];
    const worker = this.game.aiController?.aiWorkers?.[0];
    if (!worker) return;

    for (let i = 0; i < states.length; i++) {
      const boardArr = states[i];
      const turn = i % 2 === 0 ? 'white' : 'black';

      // Update progress modal
      showModal(
        t('analysis.gameAnalysis'),
        t('analysis.analysingPosition', { n: i + 1, total: states.length }),
        []
      );

      const analysis: AnalysisResult = await new Promise(resolve => {
        const handler = (e: MessageEvent) => {
          if (e.data.type === 'analysis') {
            worker.removeEventListener('message', handler);
            resolve(e.data.data);
          }
        };
        worker.addEventListener('message', handler);
        worker.postMessage({
          data: {
            board: boardArr,
            color: turn,
            depth: 4,
            moveNumber: i,
            isAnalysis: true,
          },
        });
      });

      results.push(analysis);

      // Classify move if we have a previous result
      if (i > 0) {
        const move = this.game.moveHistory[i - 1];
        const prevResult = results[i - 1];
        const currentResult = results[i];

        const prevScore = prevResult.score ?? 0;
        const currentScore = currentResult.score ?? 0;

        const bestEval =
          prevResult.topMoves && prevResult.topMoves[0]
            ? (prevResult.topMoves[0].score ?? 0)
            : prevScore;

        const prevEvalMover = turn === 'black' ? prevScore : -prevScore;
        const currentEvalMover = turn === 'black' ? -currentScore : currentScore;
        const bestEvalMover = turn === 'black' ? bestEval : -bestEval;

        move.classification = classifyMove(prevEvalMover, currentEvalMover, bestEvalMover);
        move.evalScore = currentResult.score;
      }
    }

    this.isAnalyzing = false;
    closeModal();

    const whiteStats = analyzeGame(this.game.moveHistory, 'white');
    const blackStats = analyzeGame(this.game.moveHistory, 'black');

    updateMoveHistoryUI(this.game);
    renderEvalGraph(this.game);

    this.showSummaryModal(whiteStats, blackStats);
  }

  collectBoardStates(): unknown[][] {
    const states = [];
    const tempBoard = JSON.parse(JSON.stringify(this.game.board));
    states.unshift(JSON.parse(JSON.stringify(tempBoard)));

    for (let i = this.game.moveHistory.length - 1; i >= 0; i--) {
      const move = this.game.moveHistory[i];
      this.undoMoveOnBoard(tempBoard, move);
      states.unshift(JSON.parse(JSON.stringify(tempBoard)));
    }
    return states;
  }

  undoMoveOnBoard(board: (Piece | null)[][], move: MoveHistoryEntry): void {
    const { from, to, piece, captured, specialMove } = move;
    const actualCaptured = captured || null;

    // Handle special moves first (castling, enPassant also need piece to restore)
    if (specialMove) {
      if (specialMove.type === 'castling') {
        const { rookFrom, rookTo, rookHadMoved } = specialMove;
        let rook: Piece | null = null;
        if (rookTo) {
          rook = board[rookTo.r]?.[rookTo.c] as Piece | null;
          if (rook) {
            rook.hasMoved = rookHadMoved || false;
          }
        }
        if (rookFrom && rookTo && rook) {
          board[rookFrom.r][rookFrom.c] = rook;
          board[rookTo.r][rookTo.c] = null;
        }
        if (rookTo && (to.r !== rookTo.r || to.c !== rookTo.c)) {
          board[to.r][to.c] = null;
        }
        // Also restore the moved piece (king) to its original position
        if (piece && from) {
          board[from.r][from.c] = {
            ...(piece as Piece),
            hasMoved: (piece as Piece).hasMoved || false,
          };
        }
      } else if (specialMove.type === 'enPassant') {
        const { capturedPawnPos, capturedPawn } = specialMove;
        if (capturedPawnPos) {
          const pawnColor = capturedPawn?.color || (this.game.turn === 'white' ? 'black' : 'white');
          board[capturedPawnPos.r][capturedPawnPos.c] = {
            type: 'p',
            color: pawnColor,
            hasMoved: true,
          } as Piece;
        }
        board[to.r][to.c] = null;
        // Also restore the moved piece (pawn) to its original position
        if (piece && from) {
          board[from.r][from.c] = {
            ...(piece as Piece),
            hasMoved: (piece as Piece).hasMoved || false,
          };
        }
      }
    } else if (piece && from) {
      // Normal move: restore the moved piece to its original position
      board[from.r][from.c] = { ...(piece as Piece), hasMoved: (piece as Piece).hasMoved || false };
      // Handle captured piece restoration
      if (actualCaptured) {
        board[to.r][to.c] = { ...actualCaptured, hasMoved: true };
      } else {
        board[to.r][to.c] = null;
      }
    }
  }

  showSummaryModal(white: PlayerStats, black: PlayerStats): void {
    const getAccuracyClass = (acc: number) =>
      acc >= 85 ? 'accuracy-high' : acc >= 60 ? 'accuracy-mid' : 'accuracy-low';

    const content = `
        <div class="analysis-summary">
          <div class="player-stats">
            <h3>${t('piece.colorWhite')}</h3>
            <div class="accuracy ${getAccuracyClass(white.accuracy)}">${white.accuracy}%</div>
            ${this.renderStatCounts(white.counts)}
          </div>
          <div class="player-stats">
            <h3>${t('piece.colorBlack')}</h3>
            <div class="accuracy ${getAccuracyClass(black.accuracy)}">${black.accuracy}%</div>
            ${this.renderStatCounts(black.counts)}
          </div>
        </div>
      `;

    showModal(t('analysis.modalTitle'), content, [
      { text: t('analysis.close'), class: 'btn-secondary' },
      {
        text: t('analysis.reviewGame'),
        class: 'btn-primary',
        callback: () => {
          this.enterReplayMode();
        },
      },
    ]);
  }

  renderStatCounts(counts: Record<string, number>): string {
    return Object.entries(counts)
      .filter(([, count]) => count > 0)
      .map(
        ([quality, count]) => `
        <div class="stat-row">
          <span class="stat-label" style="color: ${PostGameAnalyzer.QUALITY_METADATA[quality as PostGameAnalyzer.MoveQuality].color}">${PostGameAnalyzer.qualityLabel(quality as PostGameAnalyzer.MoveQuality)}</span>
          <span class="stat-count">${count}</span>
        </div>
      `
      )
      .join('');
  }

  // === Replay Overlay (Post-Game Interactive Replay) ===

  private bestMoveCache: Map<number, { notation: string; score: number }> = new Map();

  private replayPosition: number = -1;
  private replayTotal: number = 0;
  private replayActive: boolean = false;

  private replayBoardEl: HTMLElement | null = null;
  private replayStepNumberEl: HTMLElement | null = null;
  private replayMoveNumberEl: HTMLElement | null = null;
  private replayClassBadgeEl: HTMLElement | null = null;
  private replayClassLabelEl: HTMLElement | null = null;
  private replayEvalValueEl: HTMLElement | null = null;
  private replayBetterContentEl: HTMLElement | null = null;
  private replayPrevBtnEl: HTMLElement | null = null;
  private replayNextBtnEl: HTMLElement | null = null;
  private replayCloseBtnEl: HTMLElement | null = null;

  private replayPrevBound: (() => void) | null = null;
  private replayNextBound: (() => void) | null = null;
  private replayCloseBound: (() => void) | null = null;
  private replayKeyHandlerBound: ((_e: KeyboardEvent) => void) | null = null;

  private populateBestMoveCache(): void {
    this.bestMoveCache.clear();
    const history = this.game.moveHistory;
    if (!history || history.length === 0) return;

    for (let i = 0; i < history.length; i++) {
      const move = history[i];
      const classification = (move as { classification?: PostGameAnalyzer.MoveQuality }).classification;
      const evalScore = (move as { evalScore?: number }).evalScore;

      if (classification !== undefined) {
        const meta = PostGameAnalyzer.QUALITY_METADATA[classification];
        if (meta) {
          this.bestMoveCache.set(i, {
            notation: meta.symbol + ' ' + PostGameAnalyzer.qualityLabel(classification),
            score: evalScore ?? 0,
          });
        }
      }
    }
  }

  private classifyBadgeColor(classification: PostGameAnalyzer.MoveQuality): string {
    const meta = PostGameAnalyzer.QUALITY_METADATA[classification];
    return meta?.color ?? '#6b7280';
  }


  enterReplayMode(): void {
    if (this.replayActive) return;

    const history = this.game.moveHistory;
    if (!history || history.length === 0) return;

    this.replayActive = true;
    this.replayPosition = 0;
    this.replayTotal = history.length;
    // `game.replayMode` ist der Abschottungs-Schalter: BoardRenderer (Drag &
    // Hover) und `GameController.handleCellClick` werten ihn. Ohne ihn
    // ließe sich im Replay auf dem Brett auswählen und ziehen.
    this.game.replayMode = true;
    // `reconstructBoardAtMove` baut auf `savedGameState` auf: es stellt die
    // Endstellung wieder her und zieht von dort aus die Züge zurück. Ohne
    // Snapshot bleibt das Brett auf der Endstellung stehen und nur die
    // Hervorhebung wechselt — die Navigation wirkte dann, tat aber nichts.
    // Der GIF-Export setzt denselben Snapshot in `replayShell()` selbst.
    const board = JSON.parse(JSON.stringify(this.game.board));
    this.game.savedGameState = {
      board,
      turn: this.game.turn,
      selectedSquare: this.game.selectedSquare,
      validMoves: this.game.validMoves,
      lastMoveHighlight: this.game.lastMoveHighlight,
    };

    this.replayBoardEl = document.getElementById('replay-board');
    this.replayStepNumberEl = document.getElementById('replay-step-number');
    this.replayMoveNumberEl = document.getElementById('replay-move-number');
    this.replayClassBadgeEl = document.getElementById('replay-class-badge');
    this.replayClassLabelEl = document.getElementById('replay-class-label');
    this.replayEvalValueEl = document.getElementById('replay-eval-value');
    this.replayBetterContentEl = document.getElementById('replay-better-content');
    this.replayPrevBtnEl = document.getElementById('replay-prev-btn');
    this.replayNextBtnEl = document.getElementById('replay-next-btn');
    this.replayCloseBtnEl = document.getElementById('replay-close-btn');

    this.populateBestMoveCache();

    document.getElementById('replay-overlay')?.classList.remove('hidden');

    this.attachReplayHandlers();
    this.updateReplayStep();
  }

  private attachReplayHandlers(): void {
    if (this.replayPrevBtnEl) {
      this.replayPrevBound = () => this.replayPrev();
      this.replayPrevBtnEl.addEventListener('click', this.replayPrevBound);
    }
    if (this.replayNextBtnEl) {
      this.replayNextBound = () => this.replayNext();
      this.replayNextBtnEl.addEventListener('click', this.replayNextBound);
    }
    if (this.replayCloseBtnEl) {
      this.replayCloseBound = () => this.exitReplayMode();
      this.replayCloseBtnEl.addEventListener('click', this.replayCloseBound);
    }

    this.replayKeyHandlerBound = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        this.replayPrev();
      } else if (e.key === 'ArrowRight' || e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        this.replayNext();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.exitReplayMode();
      }
    };
    document.addEventListener('keydown', this.replayKeyHandlerBound);
  }

  private detachReplayHandlers(): void {
    if (this.replayPrevBtnEl && this.replayPrevBound) {
      this.replayPrevBtnEl.removeEventListener('click', this.replayPrevBound);
    }
    if (this.replayNextBtnEl && this.replayNextBound) {
      this.replayNextBtnEl.removeEventListener('click', this.replayNextBound);
    }
    if (this.replayCloseBtnEl && this.replayCloseBound) {
      this.replayCloseBtnEl.removeEventListener('click', this.replayCloseBound);
    }
    if (this.replayKeyHandlerBound) {
      document.removeEventListener('keydown', this.replayKeyHandlerBound);
    }
    this.replayPrevBound = null;
    this.replayNextBound = null;
    this.replayCloseBound = null;
    this.replayKeyHandlerBound = null;
  }

  private replayPrev(): void {
    if (this.replayPosition > 0) {
      this.replayPosition--;
      this.updateReplayStep();
    }
  }

  private replayNext(): void {
    if (this.replayPosition < this.replayTotal - 1) {
      this.replayPosition++;
      this.updateReplayStep();
    }
  }

  private updateReplayStep(): void {
    if (!this.replayActive) return;

    const history = this.game.moveHistory;
    if (!history || this.replayPosition < 0 || this.replayPosition >= history.length) return;

    const move = history[this.replayPosition];
    this.updateReplayNavigationButtons();
    this.updateReplaySidePanel(move);
  }

  private updateReplayNavigationButtons(): void {
    if (this.replayPrevBtnEl) {
      this.replayPrevBtnEl.classList.toggle('opacity-40', this.replayPosition <= 0);
    }
    if (this.replayNextBtnEl) {
      this.replayNextBtnEl.classList.toggle('opacity-40', this.replayPosition >= this.replayTotal - 1);
    }
  }

  private updateReplaySidePanel(move: MoveHistoryEntry): void {
    if (this.replayStepNumberEl) {
      this.replayStepNumberEl.textContent = `${this.replayPosition + 1} / ${this.replayTotal}`;
    }

    if (this.replayMoveNumberEl) {
      const moveNumber = this.replayPosition + 1;
      this.replayMoveNumberEl.textContent = t('analysis.moveNumber', { n: moveNumber });
    }

    const classification = (move as { classification?: PostGameAnalyzer.MoveQuality }).classification;
    const evalScore = (move as { evalScore?: number }).evalScore;

    if (this.replayClassBadgeEl && this.replayClassLabelEl && classification !== undefined) {
      const meta = PostGameAnalyzer.QUALITY_METADATA[classification];
      this.replayClassBadgeEl.style.backgroundColor = this.classifyBadgeColor(classification);
      this.replayClassBadgeEl.textContent = meta?.symbol ?? '—';
      this.replayClassLabelEl.textContent =
        PostGameAnalyzer.qualityLabel(classification) ?? '—';
    } else {
      if (this.replayClassBadgeEl) {
        this.replayClassBadgeEl.style.backgroundColor = '#374151';
        this.replayClassBadgeEl.textContent = '?';
      }
      if (this.replayClassLabelEl) {
        this.replayClassLabelEl.textContent = t('analysis.noClassification');
      }
    }

    if (this.replayEvalValueEl && evalScore !== undefined) {
      const display = evalScore > 0 ? '+' : '';
      this.replayEvalValueEl.textContent = `${display}${(evalScore / 100).toFixed(2)}`;
      this.replayEvalValueEl.style.color = evalScore > 0 ? '#4ade80' : evalScore < 0 ? '#f87171' : '#94a3b8';
    } else {
      if (this.replayEvalValueEl) {
        this.replayEvalValueEl.textContent = '—';
        this.replayEvalValueEl.style.color = '#94a3b8';
      }
    }

    if (this.replayBetterContentEl) {
      const cached = this.bestMoveCache.get(this.replayPosition);
      if (cached && cached.notation !== '?') {
        this.replayBetterContentEl.textContent = cached.notation;
        this.replayBetterContentEl.classList.remove('empty');
      } else {
        this.replayBetterContentEl.textContent = t('analysis.noBetterAlternative');
        this.replayBetterContentEl.classList.add('empty');
      }
    }

    this.renderReplayBoard(move);
  }

  private renderReplayBoard(_move: MoveHistoryEntry): void {
    const game = this.game;
    if (!game || !game.moveHistory) return;

    const history = game.moveHistory;
    const targetIdx = this.replayPosition;

    game.moveController?.reconstructBoardAtMove?.(targetIdx);
    game.replayPosition = targetIdx;
    game.turn = targetIdx % 2 === 0 ? 'white' : 'black';
    if (targetIdx < history.length) {
      const targetMove = history[targetIdx];
      if (targetMove.from && targetMove.to) {
        game.lastMove = {
          from: targetMove.from,
          to: targetMove.to,
          piece: (targetMove.piece ?? null) as Piece,
        };
      }
    } else {
      game.lastMove = null;
    }

    renderBoard(game);
    updateStatus(game);

    if (this.replayBoardEl) {
      const existing = this.replayBoardEl.querySelector('#board');
      if (existing) {
        this.replayBoardEl.innerHTML = '';
        this.replayBoardEl.appendChild(existing);
      } else {
        const boardContainer = document.getElementById('board-container');
        if (boardContainer) {
          this.replayBoardEl.innerHTML = '';
          const clone = boardContainer.cloneNode(true) as HTMLElement;
          // Der Klon ist eine zweite Brett-Instanz im Overlay: gleiche
          // Landmarke ("Schachbrett") und gleiche #board-ID wie das Original
          // verstoßen gegen landmark-unique / duplicate-id — Semantik und
          // IDs im Klon abstreifen (das Original bleibt das echte Brett).
          const wrapper = clone.querySelector('#board-wrapper');
          wrapper?.removeAttribute('role');
          wrapper?.removeAttribute('aria-label');
          wrapper?.removeAttribute('data-i18n-aria-label');
          const clonedBoard = clone.querySelector('#board');
          clonedBoard?.removeAttribute('id');
          clonedBoard?.removeAttribute('data-testid');
          this.replayBoardEl.appendChild(clone);
        }
      }
    }
  }

  exitReplayMode(): void {
    if (!this.replayActive) return;

    this.detachReplayHandlers();
    this.replayActive = false;
    this.replayPosition = -1;
    this.replayTotal = 0;
    this.bestMoveCache.clear();

    const overlay = document.getElementById('replay-overlay');
    if (overlay) overlay.classList.add('hidden');

    const game = this.game;
    game.replayMode = false;
    game.replayPosition = -1;
    game.lastMove = null;
    // Aus dem Snapshot des Replay-Startpunkts zurück auf die Endstellung.
    const saved = game.savedGameState;
    if (saved) {
      game.board = saved.board;
      game.turn = saved.turn;
      game.selectedSquare = saved.selectedSquare;
      game.validMoves = saved.validMoves;
      game.lastMoveHighlight = saved.lastMoveHighlight;
      game.savedGameState = null;
    }
    renderBoard(game);
    updateStatus(game);
  }
}
