import { aiColorOf, playerColorOf } from './playerSide.js';
import { ReviewWorkers } from './tutor/reviewWorkers.js';
import type { ReviewRequest } from './tutor/gameReview.js';
import { PHASES, type Game } from './gameEngine.js';
import type { Player } from './types/core.js';
import {
  DRAW_OFFER_THRESHOLD_LOW,
  DRAW_OFFER_THRESHOLD_HIGH,
  DRAW_OFFER_MIN_MOVES,
  DRAW_ACCEPT_SCORE_MAX,
  DRAW_ACCEPT_MOVES_MIN,
  HALF_MOVE_CLOCK_NEAR_50,
} from './constants.js';
import {
  SHOP_PIECES,
  AI_DEPTH_CONFIG,
  AI_MISTAKES,
  AI_TIMEOUT_MS,
  AI_CLASSIC_TIMEOUT_MS,
  AI_DIFFICULTY_TIMEOUT_MS,
  isBlockedCell,
  type ShopPieceConfig,
} from './config.js';
import { logger } from './logger.js';
import * as UI from './ui.js';
import * as aiEngine from './aiEngine.js';
import type { MoveResult, SearchResult, RuleState } from './aiEngine.js';
import { AI_PERSONALITIES } from './ai/personalities.js';
import { rulesFromPosition } from './ai/ruleState.js';
import { AnalysisUI } from './ui/AnalysisUI.js';

import AIWorker from './ai/aiWorker.ts?worker';
import { t } from './i18n.js';
import { afterDom } from './domTimer.js';

// Piece values for shop
const PIECES: Record<string, ShopPieceConfig> = SHOP_PIECES;

export class AIController {
  public game: Game;
  public aiWorker: Worker | null;
  public aiWorkers: Worker[];
  public analysisActive: boolean;
  public analysisUI: AnalysisUI | null;
  public currentBookMode: string | null;
  public openingBookData: Record<string, unknown> | null;
  // Dynamic delegate methods set by App.applyDelegates()
  public evaluatePosition?: (_color: Player) => number;
  public requestPositionAnalysis?: () => void;
  private _aiMoveStartTime: number;
  /** Kennung der laufenden Zugsuche. */
  private searching: object | null = null;

  /**
   * Castling/EP state for the integer engine, derived from the live position.
   * The engine keeps this in module-global state, so every worker request has
   * to carry it — otherwise 9×9 searches without en-passant and 8×8 searches
   * with stale castling rights.
   */
  private positionRules(): RuleState {
    return rulesFromPosition(this.game.board, this.game.lastMove);
  }

  /** Der Computer zieht nur, was die Spielregeln erlauben, sonst irgendeinen gültigen Zug. */
  private legalResult(result: SearchResult | null | undefined): SearchResult | null | undefined {
    if (!result?.move) return result;
    const { from, to } = result.move;
    const piece = this.game.board[from.r]?.[from.c];
    const legal = piece && this.game.getValidMoves(from.r, from.c, piece);
    if (legal?.some(m => m.r === to.r && m.c === to.c)) return result;

    logger.error(`[AI] Verbotener Zug verworfen: ${from.r},${from.c} -> ${to.r},${to.c}`);
    const moves = this.game.getAllLegalMoves(aiColorOf(this.game));
    if (moves.length === 0) return null;
    const move = moves[Math.floor(Math.random() * moves.length)];
    return { ...result, move: move as SearchResult['move'], pv: undefined };
  }

  private hintWorker: Worker | null = null;
  private pendingHint: {
    key: string;
    promise: Promise<SearchResult[]>;
    done: (_moves: SearchResult[]) => void;
  } | null = null;

  constructor(game: Game) {
    this.game = game;
    this.aiWorker = null;
    this.aiWorkers = [];
    this.analysisActive = false;
    this.analysisUI = null;
    this.currentBookMode = null;
    this.openingBookData = null;
    this._aiMoveStartTime = 0;
  }

  public setAnalysisUI(analysisUI: AnalysisUI): void {
    this.analysisUI = analysisUI;
  }

  /**
   * Broadcast boardShape to all AI workers
   */
  public setBoardShapeForWorkers(shape: string): void {
    // Also send to main worker
    if (this.aiWorker) {
      this.aiWorker.postMessage({ type: 'setBoardShape', data: { shape } });
    }
    // Send to pool workers
    this.aiWorkers.forEach(w => {
      w.postMessage({ type: 'setBoardShape', data: { shape } });
    });
  }

  /**
   * Sync board variant (9×9 vs 8×8) + castling/EP rule state into all AI workers.
   * Must be called when starting standard8x8 / upgrade8x8 (workers default to 9×9).
   */
  public setBoardVariantForWorkers(variant: '9x9' | '8x8' | string): void {
    const payload = { type: 'setBoardVariant', data: { variant } };
    if (this.aiWorker) {
      this.aiWorker.postMessage(payload);
    }
    this.aiWorkers.forEach(w => {
      w.postMessage(payload);
    });
  }

  private is8x8Mode(): boolean {
    return this.game.mode === 'standard8x8' || this.game.mode === 'upgrade8x8';
  }

  public toggleAnalysisMode(): boolean {
    this.analysisActive = !this.analysisActive;

    if (this.game.evaluationBar) {
      this.game.evaluationBar.show(this.analysisActive);
    }

    if (this.game.analysisManager) {
      this.game.analysisManager.showBestMove = this.analysisActive;
      this.game.analysisManager.updateArrows();
    }

    if (this.analysisActive) {
      this.analyzePosition();
    }
    return this.analysisActive;
  }

  public aiSetupKing(): void {
    // Choose random corridor (0, 3, 6)
    let cols = [0, 3, 6];

    // For cross-shaped board, only center corridor (3) is valid
    if (this.game.boardShape && this.game.boardShape !== 'standard') {
      cols = [3]; // Only center column in cross mode
    }

    const randomCol = cols[Math.floor(Math.random() * cols.length)];
    // Black King goes to row 0-2 (top), specifically row 1, col randomCol+1
    if (this.game.gameController) {
      this.game.gameController.placeKing(1, randomCol + 1, 'black');
    }
    UI.renderBoard(this.game);
  }

  public aiSetupPieces(): void {
    // blackCorridor is just the colStart number, not an object
    const colStart = this.game.blackCorridor;
    if (colStart === null || colStart === undefined) {
      return;
    }

    // Black corridor is at top (row 0-2)
    const rowStart = 0;

    // Map piece names to their symbols
    const pieceSymbols: Record<string, string> = {
      QUEEN: 'q',
      CHANCELLOR: 'c',
      ARCHBISHOP: 'a',
      ROOK: 'r',
      BISHOP: 'b',
      KNIGHT: 'n',
      PAWN: 'p',
    };

    // Simple greedy strategy: buy expensive stuff first
    while (this.game.points > 0) {
      // Filter affordable pieces
      const pieceNames = ['QUEEN', 'CHANCELLOR', 'ARCHBISHOP', 'ROOK', 'BISHOP', 'KNIGHT', 'PAWN'];
      const affordable = pieceNames.filter(name => PIECES[name].points <= this.game.points);
      if (affordable.length === 0) break;

      const choice = affordable[Math.floor(Math.random() * affordable.length)];
      const symbol = pieceSymbols[choice];
      this.game.selectedShopPiece = symbol;

      // Find empty spot in the 3x3 corridor
      let emptySpots: { r: number; c: number }[] = [];
      for (let r = rowStart; r < rowStart + 3; r++) {
        for (let c = colStart; c < colStart + 3; c++) {
          if (!this.game.board[r][c]) emptySpots.push({ r, c });
        }
      }

      // Filter out blocked squares for cross-shaped board
      if (this.game.boardShape && this.game.boardShape !== 'standard') {
        emptySpots = emptySpots.filter(s => !isBlockedCell(s.r, s.c, this.game.boardShape));
      }

      if (emptySpots.length === 0) break;

      // Heuristic Placement Logic
      let candidates: { r: number; c: number }[] = [];
      const kingPos = this.game.findKing('black'); // Should be present from aiSetupKing

      if (symbol === 'p' && kingPos) {
        // Pawns prefer protecting the King (same col or adjacent) and being forward
        candidates = emptySpots.filter(s => s.r > kingPos.r);
        // Sort by closeness to King's column
        candidates.sort((a, b) => Math.abs(a.c - kingPos.c) - Math.abs(b.c - kingPos.c));
        // Steht die vordere Reihe voll, fällt ein Bauer nie auf die Grundreihe:
        // dort kann er nichts angreifen und blockiert die eigenen Figuren.
        // Erst wenn sonst nichts frei ist, greift der Fallback weiter unten.
        if (candidates.length === 0) {
          candidates = emptySpots.filter(s => s.r !== rowStart);
        }
      } else if (symbol === 'r' || symbol === 'q') {
        // Rooks/Queens prefer back rank
        candidates = emptySpots.filter(s => s.r === rowStart);
      } else if (symbol === 'n' || symbol === 'b') {
        // Knights/Bishops prefer not to be on edges of valid area if possible
        candidates = emptySpots.filter(s => s.r > rowStart);
      }

      // Fallback if no specific candidates found
      if (candidates.length === 0) {
        candidates = emptySpots;
      }

      const spot = candidates[Math.floor(Math.random() * candidates.length)];
      if (this.game.gameController) {
        this.game.gameController.placeShopPiece(spot.r, spot.c);
      }
    }
    this.shieldSetupKing(colStart);
    if (this.game.gameController) {
      this.game.gameController.finishSetupPhase();
    }
  }

  /**
   * Weiß zieht zuerst: Stünde der eigene König schon im Schach, wäre er im ersten
   * Zug geschlagen. Dann tauschen zwei Felder der Aufstellung, möglichst ohne den
   * König zu versetzen. Bauern bleiben von der Grundreihe weg.
   */
  private shieldSetupKing(colStart: number): void {
    const { board, boardShape } = this.game;
    if (!this.game.findKing('black') || !this.game.isInCheck('black')) return;

    const squares: { r: number; c: number }[] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = colStart; c < colStart + 3; c++) {
        if (!isBlockedCell(r, c, boardShape)) squares.push({ r, c });
      }
    }
    const swaps = squares.flatMap((a, i) => squares.slice(i + 1).map(b => ({ a, b })));
    const movesKing = ({ a, b }: (typeof swaps)[number]) =>
      board[a.r][a.c]?.type === 'k' || board[b.r][b.c]?.type === 'k';
    swaps.sort((x, y) => Number(movesKing(x)) - Number(movesKing(y)));

    for (const { a, b } of swaps) {
      const pieceA = board[a.r][a.c];
      const pieceB = board[b.r][b.c];
      if (!pieceA && !pieceB) continue;
      if ((b.r === 0 && pieceA?.type === 'p') || (a.r === 0 && pieceB?.type === 'p')) continue;
      board[a.r][a.c] = pieceB;
      board[b.r][b.c] = pieceA;
      if (!this.game.isInCheck('black')) {
        if (window.battleChess3D?.enabled) window.battleChess3D.updateFromGameState(this.game);
        return;
      }
      board[a.r][a.c] = pieceA;
      board[b.r][b.c] = pieceB;
    }
  }

  public aiSetupUpgrades(): void {
    if (this.game.gameController && this.game.gameController.shopManager) {
      this.game.gameController.shopManager.aiPerformUpgrades();
    }
  }

  public async aiMove(): Promise<void> {
    // Don't move in puzzle mode - player solves alone
    if (this.game.mode === 'puzzle') {
      logger.debug('[AI] Skipping aiMove - puzzle mode');
      return;
    }

    logger.info('[AI] Starting aiMove...');
    this._aiMoveStartTime = Date.now();

    // Nimmt der Spieler inzwischen zurück oder lädt eine Partie, gilt die Antwort nicht mehr.
    const { turn, phase } = this.game;
    const lastPly = this.game.moveHistory?.at(-1);
    const isStale = (): boolean =>
      this.game.turn !== turn ||
      this.game.phase !== phase ||
      this.game.moveHistory?.at(-1) !== lastPly;

    // Check if AI should resign
    if (await this.aiShouldResign()) {
      if (this.game.gameController) {
        this.game.gameController.resign(aiColorOf(this.game));
      }
      return;
    }

    // Check if AI should offer draw
    if (await this.aiShouldOfferDraw()) {
      if (this.game.gameController) {
        this.game.gameController.offerDraw(aiColorOf(this.game));
      }
      // Continue with move if player hasn't responded yet
    }

    // Check if there's a pending draw offer from player
    if (this.game.drawOffered && this.game.drawOfferedBy === playerColorOf(this.game)) {
      await this.aiEvaluateDrawOffer();
      // If draw was accepted, game is over, so return
      if (this.game.phase === PHASES.GAME_OVER) {
        return;
      }
    }

    if (isStale()) return;

    // Eine überholte Suche beenden, sonst käme ihre Antwort hier an.
    if (this.searching) this.terminate();

    const spinner = document.getElementById('spinner-overlay');
    if (spinner) {
      spinner.classList.remove('hidden');
      let status = spinner.querySelector<HTMLSpanElement>('#ai-status');
      if (!status) {
        status = document.createElement('span');
        status.id = 'ai-status';
        spinner.appendChild(status);
      }
      status.textContent = t('game.aiThinking');
    }

    // Initialize persistent worker pool if not exists
    if (!this.aiWorkers || this.aiWorkers.length === 0) {
      this.initWorkerPool();
    } else if (this.currentBookMode !== this.game.mode) {
      // Reload workers if mode changed (different opening book)
      logger.info(
        `[AI] Mode changed from ${this.currentBookMode} to ${this.game.mode}. Reloading workers.`
      );
      this.terminate();
      this.initWorkerPool();
    }

    // Use centralized depth mapping
    const depth =
      (AI_DEPTH_CONFIG[this.game.difficulty as keyof typeof AI_DEPTH_CONFIG] as number) || 3;

    // Untere Stufen machen ab und zu einen naheliegenden, aber schlechteren Zug.
    const mistake = AI_MISTAKES[this.game.difficulty];
    const maxLoss = mistake && Math.random() < mistake.chance ? mistake.maxLoss : undefined;

    logger.debug(`[AI] Difficulty ${this.game.difficulty}: using depth ${depth}`);

    // Prepare board state for workers - Optimization: Use Int8Array instead of JSON cloning
    const boardInt = aiEngine.convertBoardToInt(this.game.board);
    const lastMove = this.game.lastMove; // Needed for En Passant

    // Track results
    const workerResults: (SearchResult | null)[] = [];
    let completedWorkers = 0;
    const numWorkers = this.aiWorkers.length;

    const search = {};
    this.searching = search;
    return new Promise<void>(resolve => {
      const processResults = () => {
        if (this.searching === search) this.searching = null;
        logger.context('AIController').debug('[DEBUG] AI processResults started');
        const elapsed = Date.now() - this._aiMoveStartTime;
        logger.info(`[AI] Processing results after ${elapsed}ms`);

        if (spinner) {
          spinner.classList.add('hidden');
          const status = spinner.querySelector<HTMLSpanElement>('#ai-status');
          if (status) status.textContent = '';
        }

        if (isStale()) {
          resolve();
          return;
        }

        // Find best result
        const bestResult = this.legalResult(workerResults.find(r => r && r.move));
        logger.debug(
          '[AI] Worker results:',
          workerResults.map(r =>
            r && r.move
              ? `${r.move.from?.r},${r.move.from?.c}->${r.move.to?.r},${r.move.to?.c}`
              : 'null'
          )
        );

        if (bestResult && bestResult.move) {
          logger.info(
            `[AI] Executing move: ${bestResult.move.from.r},${bestResult.move.from.c} -> ${bestResult.move.to.r},${bestResult.move.to.c}${bestResult.move.promotion ? ` (Promote to ${bestResult.move.promotion})` : ''}`
          );
          this.game.executeMove(
            bestResult.move.from,
            bestResult.move.to,
            false,
            bestResult.move.promotion as string | undefined
          );
          if (this.game.renderBoard) this.game.renderBoard();

          // Display AI Thinking (PV)
          if (bestResult.pv && bestResult.pv.length > 0) {
            const bestMoveEl = document.getElementById('ai-best-move');
            if (bestMoveEl) {
              // PV is a UCI string like "e2e4 e7e5 g1f3"
              // Parse each 4-char move into from/to coordinates
              const uciMoves = bestResult.pv.split(' ').filter(Boolean);
              const pvText = uciMoves
                .map((uci: string) => {
                  if (uci.length >= 4) {
                    return uci.slice(0, 2) + uci.slice(2, 4);
                  }
                  return uci;
                })
                .join(' ');
              bestMoveEl.textContent = `KI Plan: ${pvText}`;
            }
          }
        } else {
          logger.warn('[AI] No valid move found in worker results!');
          this.game.log(t('log.aiCannotMove'));
        }
        logger.context('AIController').debug('[DEBUG] AI processResults calling resolve');
        resolve();
      };

      // Add timeout to prevent game from freezing if workers hang
      let hasProcessed = false;
      const timeoutId = afterDom(() => {
        if (!hasProcessed) {
          hasProcessed = true;
          if (this.searching !== search || isStale()) {
            resolve();
            return;
          }
          this.searching = null;
          logger.error('[AI] Worker timeout after 30 seconds! Making fallback move.');
          if (spinner) {
            spinner.classList.add('hidden');
            const status = spinner.querySelector<HTMLSpanElement>('#ai-status');
            if (status) status.textContent = '';
          }

          // Make a random legal move as fallback
          const allMoves = this.game.getAllLegalMoves(aiColorOf(this.game));
          if (allMoves.length > 0) {
            const randomMove = allMoves[Math.floor(Math.random() * allMoves.length)];
            this.game.executeMove(randomMove.from, randomMove.to);
          } else {
            this.game.log(t('log.aiCannotMove'));
          }
          resolve();
        }
      }, 30000); // 30 second timeout

      const processResultsWithTimeout = () => {
        if (hasProcessed) return;
        hasProcessed = true;
        clearTimeout(timeoutId);
        processResults();
      };

      // Dispatch tasks to persistent workers
      this.aiWorkers.forEach((worker, i) => {
        // Use one-time message handler for the move search
        const moveHandler = (e: MessageEvent) => {
          const { type, data } = e.data;
          if (type === 'bestMove') {
            logger.context('AIController').debug(`[DEBUG] AI worker ${i} bestMove received`);
            worker.removeEventListener('message', moveHandler);
            workerResults[i] = data;
            completedWorkers++;
            logger
              .context('AIController')
              .debug(`[DEBUG] AI completedWorkers: ${completedWorkers}`);
            if (completedWorkers === 1) {
              logger
                .context('AIController')
                .debug('[DEBUG] AI triggering processResultsWithTimeout');
              processResultsWithTimeout();
            }
          }
        };
        worker.addEventListener('message', moveHandler);

        worker.onerror = err => {
          logger.error(`[AI] Worker ${i} error:`, err);
          completedWorkers++;
          if (completedWorkers === numWorkers) processResultsWithTimeout();
        };

        logger.debug(`[AI] Dispatching search to worker ${i}`);

        // Calculate Time Limit based on difficulty
        const timeLimit =
          this.game.mode === 'standard8x8' || this.game.mode === 'classic'
            ? AI_CLASSIC_TIMEOUT_MS
            : AI_DIFFICULTY_TIMEOUT_MS[this.game.difficulty] || AI_TIMEOUT_MS;

        // Fall back to the balanced profile if the configured personality has
        // no entry in AI_PERSONALITIES (e.g. campaign level 'final_battle' uses
        // 'expert', which is a valid Level type but not a runtime personality
        // key). Without this, personalityConfig would be undefined and the
        // worker message below would throw on personalityConfig.id.
        const personalityConfig =
          AI_PERSONALITIES[this.game.aiPersonality || 'balanced'] || AI_PERSONALITIES.balanced;

        // Send search request
        worker.postMessage({
          type: 'getBestMove',
          data: {
            board: boardInt,
            color: aiColorOf(this.game),
            depth: depth,
            personality: personalityConfig.id,
            difficulty: this.game.difficulty,
            moveNumber: Math.floor(this.game.moveHistory.length / 2),
            config: personalityConfig,
            lastMove: lastMove,
            timeLimit: timeLimit,
            rules: this.positionRules(),
            positionHistory: this.game.positionHistory,
            maxLoss,
          },
        });
      });
    });
  }

  public initWorkerPool(): void {
    const numWorkers = Math.min(navigator.hardwareConcurrency || 2, 4);
    logger.debug(`[AI] Initializing pool with ${numWorkers} workers`);

    this.aiWorkers = [];
    this.currentBookMode = this.game.mode;

    const bookFile = this.is8x8Mode() ? 'opening-book-8x8.json' : 'opening-book.json';

    // Load opening book once (8×8 book is small; 9×9 is the fairy book)
    fetch(bookFile)
      .then(r => {
        if (!r.ok) throw new Error(`HTTP error! status: ${r.status}`);
        return r.json();
      })
      .then(book => {
        logger.info(
          `[AIController] Opening book loaded (${bookFile}). Positions: ${Object.keys(book.positions || {}).length}`
        );
        this.openingBookData = book;
        this.aiWorkers.forEach(w => w.postMessage({ type: 'loadBook', data: { book } }));
        this.hintWorker?.postMessage({ type: 'loadBook', data: { book } });
      })
      .catch(err => {
        logger.error(`[AIController] Could not load ${bookFile}:`, err);
      });

    for (let i = 0; i < numWorkers; i++) {
      try {
        const worker = this.createWorker();
        this.aiWorkers.push(worker);

        // Dedicated message handler per worker
        worker.onmessage = (e: MessageEvent) => this.handleWorkerMessage(e, i);
      } catch (err) {
        logger.error(`[AI] Failed to initialize worker ${i}:`, err);
      }
    }

    if (this.aiWorkers.length === 0) {
      logger.error(
        '[AI] Worker pool initialization failed: no workers available. AI moves will not work.'
      );
    }
  }

  /** Legt einen Worker an und bringt ihn auf Brett, Form und Eröffnungsbuch. */
  private createWorker(withBook = true): Worker {
    const worker = new AIWorker();
    // Board geometry + castling/EP before any search
    worker.postMessage({
      type: 'setBoardVariant',
      data: { variant: this.is8x8Mode() ? '8x8' : '9x9' },
    });
    if (this.game.boardShape) {
      worker.postMessage({ type: 'setBoardShape', data: { shape: this.game.boardShape } });
    }
    if (withBook && this.openingBookData) {
      worker.postMessage({ type: 'loadBook', data: { book: this.openingBookData } });
    }
    return worker;
  }

  private moveCheckers: ReviewWorkers | null = null;

  /** Kurze Suche für die Zugprüfung des Tutors, blockiert die Oberfläche nicht. */
  public quickSearch(request: ReviewRequest): Promise<SearchResult[]> {
    this.moveCheckers ??= this.createReviewWorkers();
    return this.moveCheckers.search(request);
  }

  /** Eigene Worker für Nachspiel-Analyse und Fehleraufgaben; der Aufrufer räumt auf. */
  public createReviewWorkers(): ReviewWorkers {
    return new ReviewWorkers(() => this.createWorker(false));
  }

  /**
   * Top-N engine moves via Web Worker (never blocks the UI thread with search).
   * Falls back to empty array if workers are unavailable (avoids main-thread freeze).
   *
   * Tipps haben einen eigenen Worker: Eine Suche lässt sich nicht unterbrechen,
   * nur beenden. Im KI-Pool blockierte ein alter Tipp den nächsten, bis dieser
   * ins Zeitlimit lief. Gleiche Anfragen teilen sich eine Suche, eine neue
   * Stellung beendet die alte.
   */
  public requestTopMoves(
    count: number = 3,
    depth: number = 4,
    maxTimeMs: number = 5000,
    moveNumber?: number
  ): Promise<SearchResult[]> {
    const data = {
      board: this.game.board,
      color: this.game.turn,
      count,
      depth,
      maxTimeMs,
      moveNumber,
      rules: this.positionRules(),
      positionHistory: this.game.positionHistory,
    };
    const key = JSON.stringify([this.game.mode, this.game.boardShape, data]);
    if (this.pendingHint?.key === key) return this.pendingHint.promise;
    this.cancelHintSearch();

    if (!this.aiWorkers?.length || this.currentBookMode !== this.game.mode) {
      this.terminate();
      this.initWorkerPool(); // lädt auch das Eröffnungsbuch
    }
    let worker: Worker;
    try {
      worker = this.hintWorker ??= this.createWorker();
    } catch {
      logger.warn('[AI] requestTopMoves: no workers — skipping main-thread search');
      return Promise.resolve([]);
    }

    const reqId = `top-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let finish!: (_moves: SearchResult[]) => void;
    const promise = new Promise<SearchResult[]>(resolve => {
      finish = resolve;
    });
    const timeoutId = afterDom(() => {
      logger.warn('[AI] requestTopMoves timed out');
      this.cancelHintSearch();
    }, maxTimeMs + 2500);
    const done = (moves: SearchResult[]): void => {
      clearTimeout(timeoutId);
      this.pendingHint = null;
      finish(moves);
    };
    this.pendingHint = { key, promise, done };

    worker.onmessage = (e: MessageEvent) => {
      const msg = e.data;
      if (msg?.type !== 'topMoves' || msg.id !== reqId) return;
      done(Array.isArray(msg.data) ? (msg.data as SearchResult[]) : []);
    };
    worker.onerror = err => {
      logger.error('[AI] Hint worker error:', err);
      this.cancelHintSearch();
    };
    worker.postMessage({ type: 'getTopMoves', id: reqId, data });
    return promise;
  }

  /** Beendet eine laufende Tippsuche; wer darauf wartet, bekommt []. */
  private cancelHintSearch(): void {
    if (!this.pendingHint) return;
    this.hintWorker?.terminate();
    this.hintWorker = null;
    this.pendingHint.done([]);
  }

  /**
   * Calculates the best move for the current player without executing it.
   * Used for the Interactive Tutor hint system.
   */
  public async getHint(
    depth: number = 4
  ): Promise<{ move: MoveResult; explanation: string } | null> {
    if (this.game.phase === PHASES.GAME_OVER) return null;

    // Initialize pool if needed
    if (!this.aiWorkers || this.aiWorkers.length === 0) {
      this.initWorkerPool();
    }

    if (this.aiWorkers.length === 0) {
      return Promise.resolve(null);
    }

    const boardInt = aiEngine.convertBoardToInt(this.game.board);
    const lastMove = this.game.lastMove;
    const workerResults: SearchResult[] = [];
    let completedWorkers = 0;
    const numWorkers = this.aiWorkers.length;

    return new Promise(resolve => {
      const processResults = () => {
        const bestResult = workerResults.find(r => r && r.move);
        if (bestResult && bestResult.move) {
          // Generate simple explanation based on score/action
          const explanation =
            bestResult.score > 300
              ? t('ai.explWinning')
              : bestResult.score > 100
                ? t('ai.explAdvantage')
                : bestResult.move.capture
                  ? t('ai.explCapture')
                  : bestResult.move.promotion
                    ? t('ai.explPromotion')
                    : t('ai.explImproves');

          resolve({ move: bestResult.move, explanation });
        } else {
          resolve(null);
        }
      };

      // Set timeout
      const timeoutId = afterDom(() => {
        logger.warn('[AI] Hint generation timed out');
        processResults();
      }, 5000);

      const workerHandler = (e: MessageEvent) => {
        const { type, id, bestMove, score, pv, depth, nodes } = e.data;
        if (type === 'bestMove') {
          workerResults[id] = { move: bestMove, score, pv, depth: depth ?? 0, nodes: nodes ?? 0 };
          completedWorkers++;
          if (completedWorkers >= numWorkers) {
            clearTimeout(timeoutId);
            processResults();
          }
        }
      };

      // Dispatch to workers
      // Use different personalities for broader search, or just Normal/Balanced
      const personalities = ['AGGRESSIVE', 'DEFENSIVE', 'POSITIONAL', 'NORMAL'];

      this.aiWorkers.forEach((w, i) => {
        // Temporarily override onmessage for this hint request
        // Note: This is a bit risky if AI is also moving. Hints should only be requested on player turn.
        w.onmessage = workerHandler;

        const p = personalities[i % personalities.length] || 'NORMAL';
        // Die Engine erwartet 'white'/'black' (Player); 0/1 wuerde als Schwarz
        // interpretiert — der Tipp wuerde fuer die falsche Farbe suchen.
        const color = this.game.turn;

        w.postMessage({
          type: 'search',
          data: {
            board: boardInt,
            color,
            depth,
            alpha: -Infinity,
            beta: Infinity,
            lastMove,
            personality: p,
            id: i,
            rules: this.positionRules(),
          },
        });
      });
    });
  }

  /**
   * Central worker message dispatcher
   */
  private handleWorkerMessage(e: MessageEvent, workerIndex: number): void {
    const { type, data } = e.data;

    if (type === 'progress') {
      if (workerIndex === 0) this.updateAIProgress(data);
    } else if (type === 'bestMove') {
      // Handled by specific promises in aiMove, but we can store it here too
      this.game.lastBestMove = data;
    } else if (type === 'analysis') {
      this.handleAnalysisResult(data);
    }
  }

  /**
   * Processes live engine analysis results
   */
  private handleAnalysisResult(data: {
    score?: number;
    topMoves?: Array<{
      move: MoveResult;
      score: number;
      notation: string;
    }>;
    depth?: number;
    maxDepth?: number;
    nodes?: number;
    color?: Player;
  }): void {
    // Verspätet: Analyse schon beendet oder inzwischen ist die andere Seite dran.
    if (!this.game.analysisMode && !this.analysisActive) return;
    if (data.color && data.color !== this.game.turn) return;

    // Die Suche wertet aus Sicht der Seite am Zug, angezeigt wird aus Sicht von Weiß.
    const sign = this.game.turn === 'black' ? -1 : 1;
    const whiteScore = data.score === undefined ? undefined : sign * data.score;
    if (this.analysisUI) {
      this.analysisUI.update({
        ...data,
        score: whiteScore,
        topMoves: data.topMoves?.map(m => ({ ...m, score: sign * m.score })),
      });
    }

    // Update global game state for best move arrows
    if (data.topMoves && data.topMoves.length > 0) {
      this.game.bestMoves = data.topMoves.map(m => ({
        move: m.move,
        score: m.score,
        notation: m.notation,
      }));

      // Automatically trigger arrow update if analysis manager is present
      if (this.game.analysisManager) {
        this.game.analysisManager.updateArrows();
      }
    }

    // Also update eval bar outside the panel
    if (this.game.evaluationBar && whiteScore !== undefined) {
      this.game.evaluationBar.update(whiteScore);
    }
  }

  public terminate(): void {
    this.moveCheckers?.dispose();
    this.moveCheckers = null;
    this.cancelHintSearch();
    this.hintWorker?.terminate();
    this.hintWorker = null;
    if (this.aiWorkers) {
      this.aiWorkers.forEach(w => w.terminate());
      this.aiWorkers = [];
    }
    if (this.aiWorker) {
      this.aiWorker.terminate();
      this.aiWorker = null;
    }
  }

  public updateAIProgress(
    data: {
      depth?: number;
      maxDepth?: number;
      nodes?: number;
      bestMove?: {
        from: { r: number; c: number };
        to: { r: number; c: number };
      };
    } | null
  ): void {
    const depthEl = document.getElementById('ai-depth');
    const nodesEl = document.getElementById('ai-nodes');
    const bestMoveEl = document.getElementById('ai-best-move');
    const progressFill = document.getElementById('progress-fill');

    if (!data) return; // Guard against null data

    if (depthEl) {
      depthEl.textContent = `Tiefe ${data.depth ?? 0}/${data.maxDepth ?? 0}`;
    }

    if (nodesEl && data.nodes !== undefined) {
      const nodesFormatted = data.nodes.toLocaleString('de-DE');
      nodesEl.textContent = `${nodesFormatted} ${t('board.nodes')}`;
    }

    if (bestMoveEl && data.bestMove) {
      const size = this.game.boardSize;
      const from = String.fromCharCode(97 + data.bestMove.from.c) + (size - data.bestMove.from.r);
      const to = String.fromCharCode(97 + data.bestMove.to.c) + (size - data.bestMove.to.r);
      bestMoveEl.textContent = t('board.bestMoveLabel', { from, to });

      // Show engine arrow
      if (UI.drawEngineArrow) {
        UI.drawEngineArrow(data.bestMove.from, data.bestMove.to);
      }
    }

    if (progressFill) {
      const maxDepth = data.maxDepth ?? 0;
      const depth = data.depth ?? 0;
      if (maxDepth > 0) {
        const progress = (depth / maxDepth) * 100;
        progressFill.style.width = `${progress}%`;
      }
    }
  }

  public async aiEvaluateDrawOffer(): Promise<void> {
    if (!this.game.drawOffered) {
      return;
    }

    const aiColor = aiColorOf(this.game);
    let shouldAccept = false;

    const score = await aiEngine.evaluatePosition(this.game.board, aiColor);

    // Accept if position is bad for AI (score <= -200 means AI is losing)
    if (score <= -200) {
      shouldAccept = true;
      this.game.log(t('log.aiAcceptBadPosition'));
    }

    // Accept if insufficient material
    if (this.game.isInsufficientMaterial && this.game.isInsufficientMaterial()) {
      shouldAccept = true;
      this.game.log(t('log.aiAcceptMaterial'));
    }

    // Accept if 50-move rule is close
    if (this.game.halfMoveClock >= HALF_MOVE_CLOCK_NEAR_50) {
      shouldAccept = true;
      this.game.log(t('log.aiAccept50'));
    }

    // Accept if position is roughly equal and many moves have been played
    if (
      Math.abs(score) < DRAW_ACCEPT_SCORE_MAX &&
      this.game.moveHistory.length > DRAW_ACCEPT_MOVES_MIN
    ) {
      shouldAccept = true;
      this.game.log(t('log.aiAcceptBalanced'));
    }

    if (shouldAccept) {
      if (this.game.gameController) {
        this.game.gameController.acceptDraw();
      }
    } else {
      this.game.log(t('log.aiDeclinesDraw'));
      if (this.game.gameController) {
        this.game.gameController.declineDraw();
      }
    }
  }

  public async aiShouldOfferDraw(): Promise<boolean> {
    if (this.game.campaignMode || this.game.drawOffered) {
      return false; // Campaign has no offers, or one is already pending
    }

    const aiColor = aiColorOf(this.game);
    const score = await aiEngine.evaluatePosition(this.game.board, aiColor);

    // Offer draw if position is bad but not hopeless
    if (
      score >= DRAW_OFFER_THRESHOLD_LOW &&
      score <= DRAW_OFFER_THRESHOLD_HIGH &&
      this.game.moveHistory.length > DRAW_OFFER_MIN_MOVES
    ) {
      this.game.log(t('log.aiOffersDrawBad'));
      return true;
    }

    // Offer draw if threefold repetition is imminent
    const currentHash = this.game.getBoardHash();
    const occurrences = this.game.positionHistory.filter((h: string) => h === currentHash).length;
    if (occurrences >= 2) {
      this.game.log(t('log.aiOffersDrawRepetition'));
      return true;
    }

    // Offer draw if position is roughly equal and game is long
    if (Math.abs(score) < 30 && this.game.moveHistory.length > 50) {
      this.game.log(t('log.aiOffersDrawLong'));
      return true;
    }

    return false;
  }

  public async aiShouldResign(): Promise<boolean> {
    const aiColor = aiColorOf(this.game);

    // Never resign in Campaign mode - bosses fight to the end!
    if (this.game.campaignMode) {
      return false;
    }

    const score = await aiEngine.evaluatePosition(this.game.board, aiColor);
    const materialAdvantage = this.game.calculateMaterialAdvantage
      ? this.game.calculateMaterialAdvantage(playerColorOf(this.game))
      : 0;

    // In "Classic 9x9 + Upgrades" (mode='upgrade'), player starts with extra points (15).
    // So AI is naturally behind in material. We must be much more resilient.
    if (this.game.mode === 'upgrade') {
      // Only resign if truly hopeless (score <= -3000, approx 3 queens down)
      // And ignore pure material difference because player bought upgrades
      if (score <= -3000) {
        this.game.log(t('log.aiResignsUpgrade'));
        return true;
      }
      return false;
    }

    // Normal Modes Resignation Logic
    // Resign if position is hopeless (score <= -1500 means AI is losing badly)
    if (score <= -1500) {
      this.game.log(t('log.aiResigns'));
      return true;
    }

    // Resign if we're down massive material (more than 15 points)
    // materialAdvantage is player - AI, so if it's > 15, the player is way ahead
    if (materialAdvantage > 15) {
      this.game.log(t('log.aiResignsMaterial'));
      return true;
    }

    return false;
  }

  // ===== ANALYSIS MODE METHODS =====

  public analyzePosition(): void {
    // Check if either dedicated analysis mode OR live engine overlay is active
    if (!this.game.analysisMode && !this.analysisActive) {
      return;
    }

    if (!this.aiWorkers || this.aiWorkers.length === 0) {
      this.initWorkerPool();
    }

    this.analysisUI?.showPending?.();

    // Use worker 0 for analysis to avoid conflict with game search
    const worker = this.aiWorkers[0];
    // NOTE: send the UiBoard, NOT the IntBoard. analyzePosition() in aiEngine
    // expects a UiBoard (piece objects); convertBoardToInt here was a bug that
    // produced empty top-moves in the live analysis overlay.
    const boardUi = this.game.board;

    // Deep analysis depth. Keep the live overlay (analysis mode) at a modest
    // depth so the time-bounded getTopMoves loop (8 candidates) finishes well
    // within the 30s E2E budget; depth 12 made a single candidate run for
    // 30-60s and blew the test timeout. Hints use requestTopMoves separately.
    const analysisDepth = this.game.analysisMode ? 8 : 6;

    worker.postMessage({
      type: 'analyze',
      data: {
        board: boardUi,
        color: this.game.turn,
        depth: analysisDepth,
        topMovesCount: 3,
        rules: this.positionRules(),
      },
    });
  }
}
