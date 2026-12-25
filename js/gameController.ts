/**
 * gameController.ts
 *
 * Central controller for managing game flow, state transitions,
 * and coordinating between game engine, shop, UI, and AI.
 */

import { isMoveRunning } from './move/moveLock.js';
import {
  aiColorOf,
  colorForNewGame,
  isAiTurn,
  isBoardFlipped,
  playerColorOf,
} from './playerSide.js';
import { logGameStart } from './utils/actionLog.js';
import { PHASES, AI_DELAY_MS, BOARD_SIZE, type Game, type PieceWithMoved } from './gameEngine.js';
import type { PuzzleState } from './types/core.js';
import { storageManager } from './storage.js';
import * as UI from './ui.js';
import { soundManager } from './sounds.js';
import { logger } from './logger.js';
import { Tutorial } from './tutorial.js';
import { ArrowRenderer } from './arrows.js';
import { StatisticsManager } from './statisticsManager.js';
import { puzzleManager } from './puzzleManager.js';
import { dailyPuzzle } from './dailyPuzzle.js';
import { TimeManager, TIME_CONTROLS } from './TimeManager.js';
import { ShopManager } from './shop/ShopManager.js';
import { AnalysisController } from './AnalysisController.js';
import type { AIController } from './aiController.js';
import { campaignManager } from './campaign/CampaignManager.js';
import { goalListHtml } from './campaign/goals.js';
import { relocateGiftedPiece } from './campaign/plunderer.js';
import { VICTORY_XP, victoryUnitTypes, victoryXpLine } from './campaign/victoryXp.js';
import { AI_PERSONALITIES } from './ai/personalities.js';
import { AnalysisUI } from './ui/AnalysisUI.js';
import { getHeatmapUI, HeatmapUI } from './ui/HeatmapUI.js';
import { hidePostGameStats, showPostGameStats } from './ui/PostGameAnalysisUI.js';
import { renderMaterialGraph, renderMoveTimeGraph, renderVariantTree } from './ui/GameStatusUI.js';
import { PuzzleMenu } from './ui/PuzzleMenu.js';
import { OwnMistakePractice } from './ownMistakePractice.js';
import { prepareGameFeedback } from './ui/gameFeedback.js';
import { notificationUI } from './ui/NotificationUI.js';
import { confettiSystem } from './effects.js';
import type { Player } from './types/core.js';
import type { GameMode } from './config.js';
import { isBlockedCell, AI_DIFFICULTIES, type AIDifficulty } from './config.js';
import type { Level } from './campaign/types.js';
import { achievementsManager } from './achievements.js';
import { leaderboardManager } from './leaderboard.js';
import { openingBook } from './ai/OpeningBook.js';
import { ensureOpeningBookLoaded } from './ai/OpeningBook.js';
import {
  OpeningTrainerManager,
  loadTrainerProgress,
  saveTrainerProgress,
  reconstructBoardFromHash,
  type TrainerPosition,
} from './openingTrainer.js';
import { OpeningTrainerMenu } from './ui/OpeningTrainerMenu.js';
import type { Square } from './gameEngine.js';
import { parseFEN, toFEN, buildShareUrl } from './utils.js';

import type { GameModeStrategy } from './modes/GameModeStrategy.js';
import { SetupModeStrategy } from './modes/strategies/SetupMode.js';
import { ClassicModeStrategy } from './modes/strategies/ClassicMode.js';
import { StandardModeStrategy } from './modes/strategies/StandardMode.js';
import { CampaignModeStrategy } from './modes/strategies/CampaignMode.js';
import { OpeningTrainerModeStrategy } from './modes/strategies/OpeningTrainerMode.js';
import { t } from './i18n.js';
import { afterDom } from './domTimer.js';

export interface ArrowRendererType {
  clearArrows: () => void;
  addArrow?: (..._args: unknown[]) => void;
  highlightMoves?: (
    _arrows: { fromR: number; fromC: number; toR: number; toC: number; colorKey: string }[]
  ) => void;
}

export interface GameExtended extends Game {
  campaignMode?: boolean;
  currentLevelId?: string;
  updateUndoRedoButtons?: () => void;
  handlePlayClick?: (_r: number, _c: number) => Promise<void>;
  aiSetupKing?: () => void;
  aiSetupPieces?: () => void;
  aiSetupUpgrades?: () => void;
  aiEvaluateDrawOffer?: () => void;
  updateBestMoves?: () => void;
  gameStartTime?: number;
  arrowRenderer?: ArrowRendererType;
  puzzleMode?: boolean;
  currentPuzzle?: PuzzleState | null;
  calculateMaterialAdvantage?: (_color?: Player) => number;
  gameController?: GameController;
  aiController?: AIController;
  moveController?: {
    undoMove: () => void;
    redoMove: () => void;
    reconstructBoardAtMove?: (_moveIndex: number) => void;
  };
  startClock?: () => void;
  stopClock?: () => void;
}

/** Ein Zeitgeber für alle Instanzen: Eine neue Partie löst den Zug der alten nicht mehr aus. */
let aiMoveTimer: ReturnType<typeof afterDom> | undefined;
/** Ebenso für die nächste Trainer-Stellung nach einer richtigen Antwort. */
let trainerTimer: ReturnType<typeof afterDom> | undefined;

const SETUP_MODES = new Set(['setup', 'cross', 'upgrade', 'upgrade8x8']);
/** Modi, deren Spielstand sich nach dem Neuladen fortsetzen lässt. */
const RESUMABLE_MODES = new Set(['classic', 'standard8x8', ...SETUP_MODES]);

export class GameController {
  game: GameExtended;
  statisticsManager: StatisticsManager;
  timeManager: TimeManager;
  shopManager: ShopManager;
  analysisController: AnalysisController;
  analysisUI: AnalysisUI;
  heatmapUI: HeatmapUI;
  puzzleMenu: PuzzleMenu;
  moveExecutor: unknown;
  gameStartTime: number | null;
  currentModeStrategy: GameModeStrategy | null = null;
  openingTrainerManager: OpeningTrainerManager | null = null;
  openingTrainerMenu: OpeningTrainerMenu | null = null;
  currentTrainerPosition: TrainerPosition | null = null;

  private saveAfterMove = false;

  constructor(game: GameExtended) {
    this.game = game;
    this.statisticsManager = new StatisticsManager();
    this.timeManager = new TimeManager(game, this);
    this.shopManager = new ShopManager(game);
    this.analysisController = new AnalysisController(this);
    this.analysisUI = new AnalysisUI({ game });
    this.heatmapUI = getHeatmapUI();
    this.puzzleMenu = new PuzzleMenu(this);
    this.moveExecutor = null; // Circular dependency resolved later
    this.game.gameController = this;
    this.gameStartTime = null;
  }

  startCampaignLevel(levelId: string): void {
    document.getElementById('draw-offer-btn')?.classList.add('hidden');
    this.currentModeStrategy = new CampaignModeStrategy();
    (this.currentModeStrategy as CampaignModeStrategy).startLevel(this.game, this, levelId);
  }

  initGame(
    initialPoints: number,
    mode: GameMode | 'puzzle' = 'setup',
    menuOpenedAt?: string
  ): void {
    logGameStart(mode);
    const drawBtn = document.getElementById('draw-offer-btn');
    if (mode === 'campaign') drawBtn?.classList.add('hidden');
    else drawBtn?.classList.remove('hidden');
    // Hide the menu unless the player reopened it while App.init was awaiting
    // its dynamic imports. A stamp from before those awaits keeps that click.
    const mainMenu = document.getElementById('main-menu');
    if (mainMenu) {
      const current = mainMenu.getAttribute?.('data-menu-opened-at') ?? '';
      if (menuOpenedAt === undefined || current === menuOpenedAt) {
        mainMenu.classList.remove('active');
      }
    }

    // Select Strategy
    if (mode === 'setup' || mode === 'upgrade') {
      this.currentModeStrategy = new SetupModeStrategy();
    } else if (mode === 'classic') {
      this.currentModeStrategy = new ClassicModeStrategy();
    } else if (mode === 'standard8x8' || mode === 'upgrade8x8') {
      this.currentModeStrategy = new StandardModeStrategy();
    } else if (mode === 'campaign') {
      this.currentModeStrategy = new CampaignModeStrategy();
    } else if (mode === 'puzzle') {
      // Puzzle mode currently handled slightly differently,
      // but could be a strategy. For now, let's defer if it's not a Strategy yet
      // OR add a basic one.
      // Based on plan, we didn't explicitly make PuzzleStrategy yet but we can stub it or keep legacy logic for puzzle.
      // Actually, let's handle puzzle legacy logic or simple strategy.
      // Re-using legacy logic inside here for simplicity until PuzzleStrategy is prioritized?
      // Wait, the plan said "Missing Coverage: Puzzle Mode", and "New E2E Tests: puzzle.spec.ts".
      // Plan didn't explicitly say Implement PuzzleStrategy, just Classic, Setup, Standard, Campaign.
      this.currentModeStrategy = null; // Puzzle handled ad-hoc or we adhere to legacy for now.
    } else if (mode === 'daily-puzzle') {
      // Daily puzzle reuses the legacy puzzle pipeline with a day-rotating index.
      this.currentModeStrategy = null;
    } else if (mode === 'opening-trainer') {
      this.currentModeStrategy = null;
    } else {
      // Fallback
      this.currentModeStrategy = new SetupModeStrategy();
    }

    if (mode === 'upgrade') {
      initialPoints = 15;
    } else if (mode === 'upgrade8x8') {
      initialPoints = 15;
    }

    // Der Trainer hat keinen Gegner und keine Partie, die Seitenleiste gehört ihm.
    document.body?.classList.toggle('trainer-mode', mode === 'opening-trainer');
    const trainerPanel = document.getElementById('opening-trainer-container');
    if (trainerPanel) trainerPanel.innerHTML = '';
    clearTimeout(trainerTimer);

    this.game.points = initialPoints;
    this.game.initialPoints = initialPoints;

    // Hotseat mode: respect the "AI opponent" setting (only override if explicitly saved)
    const aiOpponent = localStorage.getItem('chess_ai_opponent');
    if (aiOpponent !== null) {
      this.game.isAI = aiOpponent === 'true';
    }
    this.game.playerColor = colorForNewGame(mode, this.game.isAI);
    clearTimeout(aiMoveTimer);

    // KI-Persönlichkeit aus dem Menü. Nur gesetzt, wenn explizit gespeichert —
    // die Kampagne überschreibt das später mit der Level-Vorgabe.
    const savedPersonality = localStorage.getItem('chess_ai_personality');
    if (savedPersonality && AI_PERSONALITIES[savedPersonality]) {
      this.game.aiPersonality = savedPersonality;
    }

    // Schwierigkeit aus dem Menü (gespeichert in `chess_ai_difficulty`).
    // Ohne diesen Lesepunkt startete jedes Spiel mit `beginner`, egal was im
    // Menü gewählt war.
    const savedDifficulty = localStorage.getItem('chess_ai_difficulty') as AIDifficulty | null;
    if (savedDifficulty && Object.values(AI_DIFFICULTIES).includes(savedDifficulty)) {
      this.game.difficulty = savedDifficulty;
    }

    // Uhr aus dem Menü. Ohne diesen Lesepunkt blieb `clockEnabled` auf
    // `false` und die Uhren standen dauerhaft auf 5:00.
    const savedClockEnabled = localStorage.getItem('chess_clock_enabled');
    if (savedClockEnabled !== null) {
      this.game.clockEnabled = savedClockEnabled === 'true';
    }

    // Zeitsteuerung aus dem Menü.
    const savedTimeControl = localStorage.getItem('chess_time_control');
    if (savedTimeControl && Object.keys(TIME_CONTROLS).includes(savedTimeControl)) {
      this.timeManager.setTimeControl(savedTimeControl);
    }

    // Tutor-Modus aus dem Menü. Additiv: nur wenn gespeichert, sonst greift der
    // Konstruktor-Default (Modus aus). Ohne diesen Punkt landet die Wahl im
    // Menü in einem `this.game === null` und der Modus bliebe unerreichbar.
    const savedTutorMode = localStorage.getItem('chess_tutor_mode');
    if (savedTutorMode) {
      this.game.tutorMode = savedTutorMode;
    }

    // Sichtbarkeit an den Zustand anpassen (blendet die eingefrorenen
    // 5:00 aus, solange die Uhr aus ist).
    this.timeManager.updateClockVisibility();

    // Initialize basic stuff common to all
    UI.initBoardUI(this.game);
    UI.updateStatus(this.game);
    UI.updateMoveHistoryUI(this.game);
    // Reste der vorigen Partie
    UI.updateCapturedUI(this.game);
    this.game.updateUndoRedoButtons?.();
    this.game.evaluationBar?.update(0);
    document.getElementById('tutor-feedback')?.remove?.();
    // Über das Menü verlassen: Puzzle-Kasten und Shop blieben stehen und verdeckten Brett
    // oder Knopfleiste. Der neue Modus öffnet, was er braucht.
    document.getElementById('puzzle-overlay')?.classList?.add('hidden');
    document.getElementById('shop-panel')?.classList?.add('hidden');
    // Kampagnen-Missionen setzen danach ihren eigenen Gegner ein.
    const opponentName = document.getElementById('opponent-name');
    if (opponentName) opponentName.textContent = t('opponent');

    // Opening-trainer mode must render AFTER the board cells exist
    if (mode === 'opening-trainer') {
      this.startOpeningTrainerMode();
    }

    // Delegate to Strategy
    if (this.currentModeStrategy) {
      this.currentModeStrategy.init(this.game, this, initialPoints);
    } else if (mode === 'puzzle') {
      // Legacy Puzzle initialization
      this.puzzleMenu.show();
      this.game.mode = 'puzzle';
      UI.renderBoard(this.game);
    } else if (mode === 'daily-puzzle') {
      this.startDailyPuzzleMode();
    }

    // Initialize helpers common to all
    soundManager.init();
    // Kurze Einführung vor der ersten Partie. Auf 8×8 gibt es nichts Neues zu erklären.
    if (this.game.boardSize !== 8 && Tutorial.shouldAutoShow()) {
      new Tutorial({ mode: 'quick', gameMode: mode }).show();
    }

    const boardEl = document.querySelector('#board');
    const boardContainer = boardEl ? boardEl.parentElement : null;
    if (boardContainer) {
      this.game.arrowRenderer = new ArrowRenderer(boardContainer);
    }

    logger.info('Game initialized with', initialPoints, 'points in mode:', mode);
  }

  async handleCellClick(r: number, c: number): Promise<void> {
    logger
      .context('GameController')
      .debug(
        '[GameController] handleCellClick called: row=%d, col=%d, phase=%s',
        r,
        c,
        this.game.phase
      );

    // Prevent interaction in replay mode
    if (this.game.replayMode) {
      logger.context('GameController').debug('[GameController] Blocked: replay mode');
      return;
    }
    // Disable clicks if it's AI's turn
    if (this.isAiSetup() || (this.game.phase === PHASES.PLAY && isAiTurn(this.game))) {
      logger.context('GameController').debug('[GameController] Blocked: AI turn');
      return;
    }

    if (this.game.isAnimating || isMoveRunning(this.game)) {
      logger.context('GameController').debug('[GameController] Blocked: animating');
      return; // Block input during animation
    }

    // Delegate to Strategy
    if (this.currentModeStrategy) {
      const handled = await this.currentModeStrategy.handleInteraction(this.game, this, r, c);
      if (handled) {
        UI.renderBoard(this.game);
        this.sync3DSelection();
        return;
      }
    }

    // Fallback or Global Interactions (like Play Phase default if strategy didn't handle it detailedly)
    if (this.game.phase === PHASES.PLAY || this.game.phase === PHASES.ANALYSIS) {
      if (this.game.handlePlayClick) {
        await this.game.handlePlayClick(r, c);
      }
    }

    UI.renderBoard(this.game);
    this.sync3DSelection();
  }

  /** Lässt den Computer ziehen, falls er dran ist: mit Weiß zu Beginn und nach dem Laden. */
  letAiMove(): void {
    clearTimeout(aiMoveTimer);
    if (!isAiTurn(this.game)) return;
    const ply = this.game.moveHistory.length;
    aiMoveTimer = afterDom(() => {
      const { game } = this;
      if (game.phase !== PHASES.PLAY || !isAiTurn(game) || game.moveHistory.length !== ply) return;
      void game.aiController?.aiMove();
    }, AI_DELAY_MS);
  }

  /** Mirror selection + legal-move hints into the 3D scene (if enabled). */
  private sync3DSelection(): void {
    if (window.battleChess3D?.enabled) {
      window.battleChess3D.syncSelection(this.game);
    }
  }

  // Helper methods made public for Strategies
  placeKing(r: number, c: number, color: Player): void {
    // White at bottom (last three rows), Black at top (0)
    const size = this.game.boardSize || BOARD_SIZE;
    const validRowStart = color === 'white' ? size - 3 : 0;

    if (r < validRowStart || r >= validRowStart + 3) {
      this.game.log(t('log.invalidKingSquare'));
      return;
    }

    // Remove existing king of this color
    for (let row = 0; row < this.game.boardSize; row++) {
      for (let col = 0; col < this.game.boardSize; col++) {
        const p = this.game.board[row][col];
        if (p && p.type === 'k' && p.color === color) {
          this.game.board[row][col] = null;
        }
      }
    }

    const colBlock = Math.floor(c / 3);
    const colStart = colBlock * 3;

    // Kreuz-Form: Ein Korridor mit blockierten Feldern existiert nicht. Ohne
    // diesen Guard landete der König auf einem Eckfeld ohne Zell.
    let corridorBlocked = false;
    for (let r = validRowStart; r < validRowStart + 3; r++) {
      for (let cc = colStart; cc < colStart + 3; cc++) {
        if (
          r >= 0 &&
          r < size &&
          cc >= 0 &&
          cc < size &&
          isBlockedCell(r, cc, this.game.boardShape)
        ) {
          corridorBlocked = true;
        }
      }
    }
    if (corridorBlocked) {
      this.game.log(t('log.onlyCenterCorridor'));
      return;
    }

    const kingR = validRowStart + 1;
    const kingC = colStart + 1;
    const occupant = this.game.board[kingR]?.[kingC];
    if (occupant?.gifted && occupant.color === color) {
      if (!relocateGiftedPiece(this.game.board, kingR, kingC)) {
        this.game.log(t('log.plundererPawnStays'));
        return;
      }
      this.game.log(occupant.type === 'n' ? t('log.sprungfederMoves') : t('log.plundererMoves'));
    }

    this.game.board[kingR][kingC] = { type: 'k', color: color, hasMoved: false } as PieceWithMoved;

    if (color === 'white') {
      this.game.whiteCorridor = colStart;

      if (this.game.campaignMode) {
        // In Campaign, Black (AI) setup is usually predefined in FEN.
        // Skip AI King placement and go straight to player piece buying.
        this.game.phase = PHASES.SETUP_WHITE_PIECES;
        this.game.points = this.game.initialPoints;
        this.game.log(t('log.kingPlaced'));
        this.showShop(true);
      } else {
        this.game.phase = PHASES.SETUP_BLACK_KING;
        this.game.log(t('log.whiteKingPlaced'));
        UI.updateStatus(this.game);

        if (this.game.isAI) {
          afterDom(() => {
            if (this.game.phase === PHASES.SETUP_BLACK_KING && this.game.aiSetupKing) {
              this.game.aiSetupKing();
            }
          }, AI_DELAY_MS);
        }
      }
    } else {
      this.game.blackCorridor = colStart;
      this.game.phase = PHASES.SETUP_WHITE_PIECES;
      this.game.points = this.game.initialPoints;
      UI.updateStatus(this.game);
      this.showShop(true);
      this.game.log(t('log.whiteBuys'));
    }
    UI.updateStatus(this.game);
  }

  selectShopPiece(pieceType: string): void {
    this.shopManager.selectShopPiece(pieceType);
  }

  placeShopPiece(r: number, c: number): void {
    this.shopManager.placeShopPiece(r, c);
  }

  upgradePiece(r: number, c: number): void {
    const piece = this.game.board[r][c];
    if (!piece) return;

    const isWhiteTurn = this.game.phase === PHASES.SETUP_WHITE_UPGRADES;
    const color = isWhiteTurn ? 'white' : 'black';

    if (piece.color !== color) {
      this.game.log(t('log.ownPiecesOnly'));
      return;
    }

    // Call ShopManager to handle the upgrade logic/UI
    this.shopManager.showUpgradeOptions(r, c);
  }

  /** Baut der Computer gerade auf? Dann sind Brett und „Fertig“ gesperrt. */
  isAiSetup(): boolean {
    const { isAI, phase } = this.game;
    return (
      isAI &&
      (phase === PHASES.SETUP_BLACK_KING ||
        phase === PHASES.SETUP_BLACK_PIECES ||
        phase === PHASES.SETUP_BLACK_UPGRADES)
    );
  }

  finishSetupPhase(): void {
    if (this.currentModeStrategy) {
      this.currentModeStrategy.onPhaseEnd(this.game, this);
    } else {
      logger.warn('finishSetupPhase called with no active strategy');
    }
  }

  setTimeControl(mode: string): void {
    this.timeManager.setTimeControl(mode);
  }

  updateClockVisibility(): void {
    this.timeManager.updateClockVisibility();
  }

  startClock(): void {
    this.timeManager.startClock();
  }

  stopClock(): void {
    this.timeManager.stopClock();
  }

  tickClock(): void {
    this.timeManager.tickClock();
  }

  updateClockDisplay(): void {
    this.timeManager.updateClockDisplay();
  }

  updateClockUI(): void {
    this.timeManager.updateClockUI();
  }

  showShop(show: boolean): void {
    UI.showShop(this.game, show);
  }

  updateShopUI(): void {
    UI.updateShopUI(this.game);
  }

  undoMove(): void {
    if (this.game.moveController?.undoMove) {
      this.game.moveController.undoMove();
      soundManager.playUndo();
    }
  }

  redoMove(): void {
    if (this.game.moveController?.redoMove) {
      this.game.moveController.redoMove();
    }
  }

  resign(color?: Player): void {
    if (this.game.phase !== PHASES.PLAY) {
      return;
    }

    const resigningColor = color || this.game.turn;
    const winningColor = resigningColor === 'white' ? 'black' : 'white';

    this.game.phase = PHASES.GAME_OVER;
    this.game.winner = winningColor;
    UI.renderBoard(this.game);
    UI.updateStatus(this.game);

    const message = t('game.resignResult', {
      side: t(resigningColor === 'white' ? 'game.sideWhite' : 'game.sideBlack'),
      winner: t(resigningColor === 'white' ? 'game.sideBlack' : 'game.sideWhite'),
    });
    this.game.log(message);

    const overlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = message;
    if (overlay) overlay.classList.remove('hidden');

    soundManager.playGameOver(false); // Play defeat sound for resigner
    this.stopClock();

    // Trigger confetti if the winner is the human player
    if (winningColor === this.game.playerColor) {
      confettiSystem.spawn();
    }

    // Call central game end handler
    this.handleGameEnd('win', winningColor);
  }

  offerDraw(color?: Player): void {
    // In der Kampagne zählt ein Remis oft als Sieg, ein Angebot wäre eine Abkürzung.
    if (this.game.campaignMode || this.game.phase !== PHASES.PLAY) {
      return;
    }

    // Don't allow multiple pending offers
    if (this.game.drawOffered) {
      this.game.log(t('log.drawAlreadyOffered'));
      return;
    }

    this.game.drawOffered = true;
    this.game.drawOfferedBy = color || this.game.turn;

    const offeringColor =
      this.game.drawOfferedBy === 'white' ? t('piece.colorWhite') : t('piece.colorBlack');
    this.game.log(t('draw.offerLog', { color: offeringColor }));

    // If AI is the opponent, let AI evaluate and respond
    if (this.game.isAI) {
      if (this.game.drawOfferedBy !== aiColorOf(this.game)) {
        // Player offered draw to AI
        afterDom(() => {
          if (this.game.aiEvaluateDrawOffer) this.game.aiEvaluateDrawOffer();
        }, AI_DELAY_MS);
      }
    } else {
      // Show draw offer dialog to human opponent
      this.showDrawOfferDialog();
    }
  }

  showDrawOfferDialog(): void {
    const overlay = document.getElementById('draw-offer-overlay');
    const message = document.getElementById('draw-offer-message');

    const offeringColor =
      this.game.drawOfferedBy === 'white' ? t('piece.colorWhite') : t('piece.colorBlack');
    if (message) message.textContent = t('draw.offerMessage', { color: offeringColor });

    if (overlay) overlay.classList.remove('hidden');
  }

  acceptDraw(): void {
    if (!this.game.drawOffered) {
      return;
    }

    this.game.phase = PHASES.GAME_OVER;
    this.game.winner = 'draw';
    this.game.drawOffered = false;
    this.game.drawOfferedBy = null;

    // Hide draw offer dialog
    const overlay = document.getElementById('draw-offer-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
    }

    UI.renderBoard(this.game);
    UI.updateStatus(this.game);
    this.game.log(t('log.drawAgreed'));

    const gameOverOverlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = t('game.endDrawAgreed');
    if (gameOverOverlay) gameOverOverlay.classList.remove('hidden');

    this.stopClock();
    // Same end-of-game path as mate and stalemate: stats, book, analysis.
    this.handleGameEnd('draw', null);
  }

  declineDraw(): void {
    if (!this.game.drawOffered) {
      return;
    }

    const decliningColor =
      this.game.turn === this.game.drawOfferedBy
        ? this.game.turn === 'white'
          ? 'black'
          : 'white'
        : this.game.turn;
    this.game.log(
      t('log.drawDeclined', {
        color: decliningColor === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
      })
    );

    this.game.drawOffered = false;
    this.game.drawOfferedBy = null;

    // Hide draw offer dialog
    const overlay = document.getElementById('draw-offer-overlay');
    if (overlay) {
      overlay.classList.add('hidden');
    }
  }

  /**
   * Von Hand gespeichert wird in einen eigenen Platz, den das automatische
   * Speichern nicht überschreibt. „Fortsetzen“ nimmt immer den neuesten Stand.
   */
  saveGame(fromAutoSave = false): void {
    // Mitten im Zug passen Brett, Zugliste und Seite nicht zusammen.
    if (isMoveRunning(this.game)) {
      this.saveAfterMove = true;
      return;
    }
    const game = this.game as unknown as import('./storage.js').GameLike;
    const saved = storageManager.saveGame(game);
    if (saved && (fromAutoSave || storageManager.saveGame(game, 'manual'))) {
      this.game.log(t('log.gameSavedOk'));
      if (!fromAutoSave) notificationUI.show(t('log.gameSaved'), 'success');
      soundManager.playMove(); // Feedback sound
    } else {
      this.game.log(t('log.saveFailed'));
      if (!fromAutoSave) notificationUI.show(t('log.saveFailed'), 'error');
    }
  }

  /** „Laden“ holt den eigenen Spielstand, ohne einen solchen den automatischen. */
  loadGame(fromAutoSave = false): void {
    let state: import('./storage.js').SavedGameState | null;
    try {
      state = fromAutoSave ? null : storageManager.loadGame('manual');
      state ??= storageManager.loadGame();
      if (!state) {
        this.game.log(t('log.noSaveFound'));
        notificationUI.show(t('log.noSavedGame'), 'info');
        return;
      }
    } catch (e: unknown) {
      this.game.log(t('log.loadFailedMsg', { error: e instanceof Error ? e.message : String(e) }));
      return;
    }

    // Brettgröße und Ablauf gehören zum Modus: Ein Stand aus einem anderen Modus
    // startet erst diesen. `state` bleibt im Speicher, der Start überschreibt den Autosave.
    const saved = state;
    const level = saved.mode === 'campaign' ? saved.currentLevelId : null;
    if (level && level !== this.game.currentLevelId && window.app?.init) {
      void window.app.init(0, 'campaign').then(() => {
        window.app?.gameController?.startCampaignLevel(level);
        window.app?.gameController?.restoreSave(saved);
      });
      return;
    }
    if (saved.mode !== this.game.mode && RESUMABLE_MODES.has(saved.mode) && window.app?.init) {
      const points = saved.initialPoints ?? (SETUP_MODES.has(saved.mode) ? 15 : 0);
      void window.app
        .init(points, saved.mode)
        .then(() => window.app?.gameController?.restoreSave(saved));
      return;
    }
    this.restoreSave(saved);
  }

  /** Übernimmt einen Stand in die laufende Partie desselben Modus. */
  restoreSave(state: import('./storage.js').SavedGameState): void {
    // Stop any running clock before loading
    this.stopClock();

    // Restore state
    if (
      storageManager.loadStateIntoGame(
        this.game as unknown as import('./storage.js').GameLike,
        state
      )
    ) {
      this.game.log(t('log.loadedFromFile'));
      notificationUI.show(t('log.gameLoaded'), 'success');
    } else {
      this.game.log(t('log.loadFailed'));
      notificationUI.show(t('log.loadFailed'), 'error');
      return;
    }

    // Re-initialize UI components
    UI.renderBoard(this.game);
    UI.updateStatus(this.game);
    UI.updateShopUI(this.game);
    UI.updateStatistics(this.game);
    this.timeManager.updateClockVisibility();
    UI.updateClockUI(this.game);
    UI.updateClockDisplay(this.game);

    // Restore captured pieces display
    UI.updateCapturedUI(this.game);

    // Restore move history display
    UI.updateMoveHistoryUI(this.game);

    // Sync UI elements (Difficulty, AI Toggle, Panels)
    // `#ai-toggle` existierte nie — der Schalter heißt `#ai-opponent-toggle`.
    // Die Synchronisation aus dem Spielzustand landete daher in einer null-
    // Guard und der Schalter zeigte nach einem geladenen Partiestand den
    // alten Wert (dort steht `isAI` im Save, z. B. Hotseat).
    const aiToggle = document.getElementById('ai-opponent-toggle') as HTMLInputElement;
    if (aiToggle) aiToggle.checked = this.game.isAI;

    const diffSelects = document.querySelectorAll<HTMLSelectElement>('#difficulty-select');
    diffSelects.forEach(select => {
      select.value = this.game.difficulty;
    });

    // Restart clock if needed
    if (this.game.phase === PHASES.PLAY && this.game.clockEnabled) {
      this.startClock();
    }

    // Trigger AI actions if in setup phase
    if (this.game.isAI) {
      const { phase } = this.game;
      if (this.isAiSetup()) {
        afterDom(() => {
          if (this.game.phase !== phase) return;
          if (phase === PHASES.SETUP_BLACK_KING) this.game.aiSetupKing?.();
          else if (phase === PHASES.SETUP_BLACK_PIECES) this.game.aiSetupPieces?.();
          else {
            this.game.aiSetupUpgrades?.();
            this.finishSetupPhase();
          }
        }, AI_DELAY_MS);
      }
    }

    this.showShop(this.game.phase.startsWith('SETUP'));
    if (this.game.phase === PHASES.PLAY) this.letAiMove();

    this.game.log(t('log.loadedOk'));
    soundManager.playGameStart(); // Feedback sound
  }

  /** Holt das Speichern nach, sobald der laufende Zug fertig ist. */
  runRequestedSave(): void {
    if (!this.saveAfterMove) return;
    this.saveAfterMove = false;
    this.saveGame();
  }

  autoSave(): void {
    if (
      this.game.mode !== 'puzzle' &&
      storageManager.saveGame(this.game as unknown as import('./storage.js').GameLike)
    ) {
      logger.debug('Auto-saved game');
    }
  }

  startPuzzleMode(index?: number): void {
    if (index === undefined) {
      this.puzzleMenu.show();
      return;
    }
    this.loadPuzzle(index);
  }

  loadPuzzle(index: number): void {
    const puzzle = puzzleManager.loadPuzzle(this.game, index);
    if (puzzle && typeof puzzle !== 'boolean') {
      this.game.currentPuzzle = puzzle as unknown as PuzzleState;
      UI.showPuzzleOverlay(puzzle);
      UI.renderBoard(this.game);
      UI.updateStatus(this.game);

      // Update 3D board if active
      if (window.battleChess3D && window.battleChess3D.enabled) {
        window.battleChess3D.updateFromGameState(this.game);
      }

      // Ensure UI controls are appropriate
      this.showShop(false);
      this.puzzleMenu.hide();
    }
  }

  randomPuzzle(): void {
    const puzzle = puzzleManager.randomPuzzle(this.game);
    if (puzzle && typeof puzzle !== 'boolean') {
      UI.showPuzzleOverlay(puzzle);
      UI.renderBoard(this.game);
      UI.updateStatus(this.game);
      if (window.battleChess3D && window.battleChess3D.enabled) {
        window.battleChess3D.updateFromGameState(this.game);
      }
    }
  }

  nextPuzzle(): void {
    // The daily card is one position per day. The catalog's "next" stays on
    // the regular puzzle mode.
    if (this.game.mode === 'daily-puzzle') return;
    if (this.game.ownMistakePractice) {
      this.game.ownMistakePractice.next();
      return;
    }
    const puzzle = puzzleManager.nextPuzzle(this.game);
    if (puzzle && typeof puzzle !== 'boolean') {
      UI.showPuzzleOverlay(puzzle);
      UI.renderBoard(this.game);
      UI.updateStatus(this.game);

      if (window.battleChess3D && window.battleChess3D.enabled) {
        window.battleChess3D.updateFromGameState(this.game);
      }
    } else {
      UI.updatePuzzleStatus('success', t('game.allPuzzlesSolved'));
    }
  }

  /**
   * Daily Puzzle mode: today's position on the board, with the puzzle panel.
   * The catalog (`puzzleMenu`) belongs to the regular Puzzle card.
   * `loadPuzzle` resets `game.mode = 'puzzle'`, so we restore `'daily-puzzle'`
   * afterward to keep this mode distinguishable.
   */
  startDailyPuzzleMode(): void {
    this.showShop(false);
    const idx = dailyPuzzle.getDailyPuzzleIndex();
    this.loadPuzzle(idx);
    this.game.mode = 'daily-puzzle';
    this.puzzleMenu.hide();
  }

  /** Aufgaben aus eigenen Fehlern; erwartet eine im Modus `puzzle` gestartete App. */
  startOwnMistakePractice(): void {
    const workers = this.game.aiController?.createReviewWorkers();
    if (!workers) return;
    this.hidePostGamePanels();
    this.showShop(false);
    this.puzzleMenu.hide();
    this.game.ownMistakePractice = new OwnMistakePractice(this.game, workers.search);
    this.game.ownMistakePractice.next();
  }

  exitPuzzleMode(): void {
    this.game.puzzleMode = false;
    UI.hidePuzzleOverlay();
    // Return to main menu or restart
    this.reloadPage();
  }

  // ===== OPENING TRAINER MODE =====

  /**
   * Start the opening-trainer mode: load a book position onto the board and
   * show the trainer menu. The menu's "Start" button advances to the next
   * position. Logic lives in OpeningTrainerManager; this method only wires
   * the existing board-render pipeline to it.
   */
  async startOpeningTrainerMode(): Promise<void> {
    this.game.mode = 'opening-trainer';
    this.game.phase = PHASES.PLAY;
    UI.hidePuzzleOverlay();
    this.showShop(false);

    // The main-thread opening book is empty unless the AI loaded it (worker
    // context). Without this, the trainer has no positions to show. Load it
    // idempotently before building the manager / first position.
    await ensureOpeningBookLoaded();

    const manager = new OpeningTrainerManager(openingBook, loadTrainerProgress());
    this.openingTrainerManager = manager;

    const container = document.getElementById('opening-trainer-container');
    if (this.openingTrainerMenu) {
      this.openingTrainerMenu.destroy();
    }
    if (container) {
      container.innerHTML = '';
    }
    this.openingTrainerMenu = new OpeningTrainerMenu(container ?? document.body, manager, () =>
      this.loadTrainerPosition()
    );

    // Wire the play-loop strategy: board clicks now go through the trainer.
    this.currentModeStrategy = new OpeningTrainerModeStrategy(this);

    this.loadTrainerPosition();
  }

  /**
   * Load the next opening-book position onto the board. Reconstructs the board
   * + turn from the position hash and renders it. Does NOT mutate game state
   * beyond the displayed board (the trainer only checks moves, never plays them).
   */
  private loadTrainerPosition(): void {
    clearTimeout(trainerTimer);
    const manager = this.openingTrainerManager;
    if (!manager) {
      return;
    }
    const pos = manager.getNextPosition();
    if (!pos) {
      notificationUI.show(t('openingTrainer.noPositions'), 'info');
      this.currentTrainerPosition = null;
      return;
    }
    this.currentTrainerPosition = pos;

    const { board } = reconstructBoardFromHash(pos.hash);
    this.game.board = board as (PieceWithMoved | null)[][];
    // The trainer always presents a position where the player is to move
    // (white by default). The book hash encodes the turn, but some entries
    // record "b" (black to move), which would make handleCellClick reject
    // every click as "AI turn" and silently break the trainer. Force the
    // turn to the player's color so the player can actually enter the move.
    this.game.turn = this.game.playerColor;
    // Clear any stale selection from a previous position (e.g. via Start button).
    this.game.selectedSquare = null;
    this.game.validMoves = null;
    this.game.arrowRenderer?.highlightMoves?.([]);
    this.openingTrainerMenu?.updateProgress('');
    UI.renderBoard(this.game);
    UI.updateStatus(this.game);
    if (window.battleChess3D && window.battleChess3D.enabled) {
      window.battleChess3D.updateFromGameState(this.game);
    }
  }

  /**
   * Handle a move submitted by the player during opening-trainer play.
   * Checks the move against the book and shows the book move as an arrow.
   * A correct answer advances by itself. After a mistake the position stays
   * until the player asks for the next one.
   */
  submitTrainerMove(move: { from: Square; to: Square }): void {
    const manager = this.openingTrainerManager;
    const pos = this.currentTrainerPosition;
    if (!manager || !pos) {
      return;
    }

    const result = manager.submitMove(pos, move);
    saveTrainerProgress(manager.progress);
    this.openingTrainerMenu?.updateProgress(result.feedback, result.correct);

    const { from, to } = result.correct ? move : result.expected;
    this.game.arrowRenderer?.highlightMoves?.([
      { fromR: from.r, fromC: from.c, toR: to.r, toC: to.c, colorKey: 'green' },
    ]);

    // Beantwortet: weitere Züge zählen erst wieder in der nächsten Stellung.
    this.currentTrainerPosition = null;
    if (result.correct) {
      trainerTimer = afterDom(() => this.loadTrainerPosition(), 900);
    }
  }

  /** Räumt Spielende-Fenster, Diagramme und Pfeile der letzten Partie weg. */
  private hidePostGamePanels(): void {
    document.getElementById('game-over-overlay')?.classList.add('hidden');
    hidePostGameStats();
    this.heatmapUI?.hide();
    for (const id of [
      'material-graph-container',
      'move-time-graph-container',
      'variant-tree-container',
      'eval-graph-container',
    ]) {
      document.getElementById(id)?.classList.add('hidden');
    }
    document.getElementById('arrow-layer')?.remove?.();
  }

  /**
   * "Neues Spiel" on the game-over dialog. Same mode again.
   * A campaign chapter stays put: that button returns to the menu.
   */
  restartCurrentMode(): void {
    const mode = this.game.mode;
    if (this.game.campaignMode || mode === 'campaign') {
      this.reloadPage();
      return;
    }

    const points = this.game.initialPoints ?? 0;
    this.stopClock();
    this.hidePostGamePanels();
    const logPanel = document.getElementById('log-panel');
    if (logPanel) logPanel.textContent = '';
    const historyEl = document.getElementById('move-history');
    if (historyEl) historyEl.textContent = '';

    const size = this.game.boardSize || 9;
    this.game.board = Array.from({ length: size }, () => Array(size).fill(null));
    this.game.moveHistory = [];
    this.game.redoStack = [];
    this.game.positionHistory = [];
    this.game.capturedPieces = { white: [], black: [] };
    this.game.halfMoveClock = 0;
    this.game.selectedSquare = null;
    this.game.validMoves = null;
    this.game.lastMove = null;
    this.game.lastMoveHighlight = null;
    this.game.drawOffered = false;
    this.game.drawOfferedBy = null;
    this.game.puzzleState = null;
    this.game.turn = 'white';
    this.game.stats = {
      totalMoves: 0,
      playerMoves: 0,
      playerBestMoves: 0,
      captures: 0,
      promotions: 0,
      accuracies: [],
    };

    // initBoardUI rebuilds empty cells. The render cache still matches the
    // opening position, so a classic rematch would skip every square.
    // Phase is still GAME_OVER; ClassicMode sets PLAY without refreshing
    // the status line, which would stay on "Spiel vorbei".
    this.game._forceFullRender = true;
    this.game._previousBoardState = undefined;
    this.game.phase = PHASES.PLAY;

    this.initGame(points, mode ?? 'classic');
    UI.updateStatus(this.game);
  }

  private syncGameOverRestartLabel(): void {
    const btn = document.getElementById('restart-btn-overlay');
    if (!btn) return;
    btn.textContent =
      this.game.campaignMode || this.game.mode === 'campaign'
        ? t('game.toMenu')
        : t('game.newGame');
  }

  reloadPage(): void {
    location.reload();
  }

  // ===== SHARED POSITION (FEN link) =====

  /**
   * Serialize the current board for sharing (FEN string).
   */
  getCurrentFEN(): string {
    return toFEN(this.game.board, this.game.turn, this.game.halfMoveClock ?? 0, 1);
  }

  /**
   * Load a shared FEN into the current game and open analysis mode.
   * Intended for classic/setup play boards (9x9). Returns false on parse failure.
   */
  loadSharedPosition(fen: string, preferredTurn?: Player): boolean {
    try {
      const parsed = parseFEN(fen.trim());
      const turn = preferredTurn ?? parsed.turn;
      // Attach hasMoved so MoveExecutor / castling checks stay consistent.
      this.game.board = parsed.board.map(row =>
        row.map(p => (p ? ({ ...p, hasMoved: false } as PieceWithMoved) : null))
      );
      this.game.turn = turn;
      this.game.playerColor = 'white';
      clearTimeout(aiMoveTimer);
      this.game.phase = PHASES.PLAY;
      this.game.moveHistory = [];
      this.game.redoStack = [];
      this.game.selectedSquare = null;
      this.game.validMoves = null;
      this.game.lastMove = null;
      this.game.lastMoveHighlight = null;
      this.game.halfMoveClock = 0;
      this.game.positionHistory = [];
      this.game.capturedPieces = { white: [], black: [] };
      this.game.analysisMode = false;

      this.stopClock();
      UI.renderBoard(this.game);
      UI.updateStatus(this.game);
      UI.updateCapturedUI(this.game);
      UI.updateMoveHistoryUI(this.game);

      const ok = this.enterAnalysisMode();
      if (ok) {
        notificationUI.show(t('toast.positionSharedLoaded'), 'success');
        this.requestPositionAnalysis();
      } else {
        notificationUI.show(t('toast.positionLoaded'), 'info');
      }
      logger.info('[Share] Loaded FEN into analysis:', fen.slice(0, 40));
      return true;
    } catch (e) {
      logger.error('[Share] Failed to load FEN:', e);
      notificationUI.show(t('toast.fenLoadFailed'), 'error');
      return false;
    }
  }

  /**
   * Copy FEN + share URL to the clipboard (falls back to download-style alert).
   */
  async shareCurrentPosition(): Promise<boolean> {
    if (!this.game?.board) {
      notificationUI.show(t('toast.noBoardToShare'), 'warning');
      return false;
    }
    const fen = this.getCurrentFEN();
    const url = buildShareUrl(fen);
    const payload = `${url}\n\nFEN: ${fen}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
        notificationUI.show(t('toast.shareLinkCopied'), 'success');
        return true;
      }
    } catch {
      /* fall through */
    }
    // Fallback: show so the user can copy manually
    notificationUI.show(t('toast.clipboardBlockedFenInLog'), 'warning');
    this.game.log?.(`🔗 Teilen: ${url}`);
    this.game.log?.(`FEN: ${fen}`);
    return false;
  }

  // ===== ANALYSIS MODE METHODS =====

  enterAnalysisMode(): boolean {
    return this.analysisController.enterAnalysisMode();
  }

  exitAnalysisMode(restore: boolean = true): boolean {
    return this.analysisController.exitAnalysisMode(restore);
  }

  requestPositionAnalysis(): void {
    this.analysisController.requestPositionAnalysis();
  }

  async requestHint(): Promise<void> {
    const isPlayerTurn = this.game.turn === this.game.playerColor;
    // Allow hints if:
    // 1. It is the player's turn (vs AI)
    // 2. It is Hotseat mode (!game.isAI) - anyone can ask
    // 3. Debug/Analysis mode (implied if logic reaches here for AI turn)

    if (this.game.phase !== PHASES.PLAY) {
      notificationUI.show(t('toast.tipsOnlyDuringGame'), 'warning');
      return;
    }

    if (this.game.isAI && !isPlayerTurn) {
      notificationUI.show(t('toast.tipsOnlyOnYourTurn'), 'info');
      return;
    }

    // 1. Prioritize TutorController (New System with Overlay)
    if (this.game.tutorController) {
      notificationUI.show(t('toast.tutorThinking'), 'info');
      // Use the showHint method which forces calculation if needed
      await this.game.tutorController?.showHint?.();
      return;
    }

    // 2. Fallback to active AI Controller (Legacy/Hotseat)
    if (!this.game.isAI && !this.game.aiController) {
      notificationUI.show(t('toast.tipsUnavailableMode'), 'warning');
      return;
    }

    notificationUI.show(t('toast.tutorThinking'), 'info');

    // We assume game.aiController is available as fallback
    if (this.game.aiController) {
      if (typeof this.game.aiController.getHint === 'function') {
        // Use lower depth for hints to be fast
        const result = await this.game.aiController.getHint(4);

        if (result) {
          const { move, explanation } = result;
          const from = move.from;
          const to = move.to;

          // Visualize hint
          if (this.game.arrowRenderer) {
            this.game.arrowRenderer.clearArrows();
            this.game.arrowRenderer.addArrow?.(
              { r: from.r, c: from.c },
              { r: to.r, c: to.c },
              '#facc15' // Yellow/Gold for hint
            );
          }

          notificationUI.show(t('toast.tip', { explanation }), 'success', 'Tutor', 5000);
        } else {
          notificationUI.show(t('toast.tutorNoClearAdvice'), 'info');
        }
      }
    }
  }

  /**
   * Jumps to a specific move in the game history (for analysis).
   */
  jumpToMove(moveIndex: number): void {
    this.analysisController.jumpToMove(moveIndex);
  }

  jumpToStart(): void {
    this.analysisController.jumpToStart();
  }

  /**
   * Checks if the player won with only their king remaining on the board
   */
  private checkKingOnlyWin(playerColor: Player): boolean {
    if (!this.game?.board) return false;

    const ownPieces = [];
    for (let r = 0; r < this.game.boardSize; r++) {
      for (let c = 0; c < this.game.boardSize; c++) {
        const piece = this.game.board[r][c];
        if (piece && piece.color === playerColor) {
          ownPieces.push(piece);
        }
      }
    }
    // Only king remaining (king is always present if game ended in win for that color)
    return ownPieces.length === 1 && ownPieces[0]?.type === 'k';
  }

  /**
   * Saves completed game to statistics
   */
  saveGameToStatistics(result: string, losingColor: Player | null = null): void {
    if (!this.gameStartTime) {
      logger.warn('Game start time not set, skipping statistics save');
      return;
    }

    const playerColor = playerColorOf(this.game);

    // Determine opponent
    let opponent = 'Human';
    if (this.game.isAI) {
      const difficultyMap: Record<string, string> = {
        beginner: t('difficulty.aiBeginner'),
        easy: t('difficulty.aiEasy'),
        medium: t('difficulty.aiMedium'),
        hard: t('difficulty.aiHard'),
        expert: t('difficulty.aiExpert'),
      };
      opponent = difficultyMap[this.game.difficulty] || 'AI';
    }

    // Determine actual result from player's perspective
    let playerResult: 'win' | 'draw' | 'loss' = result as 'win' | 'draw' | 'loss';
    if (result !== 'draw') playerResult = losingColor === playerColor ? 'loss' : 'win';

    const gameData = {
      result: playerResult,
      playerColor: playerColor,
      opponent: opponent,
      moveHistory: (this.game.moveHistory || []) as unknown as import('./types/core.js').Move[],
      duration: Date.now() - this.gameStartTime,
      finalPosition: JSON.stringify(this.game.board),
    };

    this.statisticsManager.saveGame(gameData);
    this.gameStartTime = null;
    logger.info('Game saved to statistics:', playerResult, 'vs', opponent);
  }

  handleGameEnd(result: 'win' | 'draw', winnerColor: Player | null): void {
    this.syncGameOverRestartLabel();

    // Save stats
    let saveColorArg: Player | null = null;

    if (result === 'win' && winnerColor) {
      saveColorArg = winnerColor === 'white' ? 'black' : 'white'; // Loser
    } else if (result === 'draw') {
      saveColorArg = null;
    }

    this.saveGameToStatistics(result, saveColorArg);

    // Determine result from player perspective (needed for achievements & opening book)
    let playerResult: 'win' | 'loss' | 'draw' = 'draw';
    if (result === 'win') {
      playerResult = winnerColor === this.game.playerColor ? 'win' : 'loss';
    }

    // Playtest-Rückmeldung im Spielende-Fenster vorbereiten (Issue #225)
    try {
      prepareGameFeedback({
        mode: this.game.mode || 'classic',
        boardSize: this.game.boardSize || BOARD_SIZE,
        isAI: !!this.game.isAI,
        difficulty: this.game.difficulty,
        levelId: this.game.currentLevelId || undefined,
        result: playerResult,
        moves: Math.ceil(this.game.stats?.totalMoves / 2) || 0,
      });
    } catch (e) {
      logger.warn('[GameController] Feedback card failed:', e);
    }

    // Leaderboard entry
    try {
      const moveCount = Math.ceil(this.game.stats?.totalMoves / 2) || 0;
      leaderboardManager.add(playerResult, moveCount, this.game.difficulty || 'medium');
    } catch {
      /* ignore */
    }

    // Check achievements
    try {
      const moveCount = Math.ceil(this.game.stats?.totalMoves / 2) || 0;
      const hasPromotion = (this.game.stats?.promotions || 0) > 0;
      // Check if player won with only king remaining
      const kingOnlyWin = this.checkKingOnlyWin(this.game.playerColor!);

      achievementsManager.checkAndUnlock(playerResult, moveCount, hasPromotion, kingOnlyWin);
    } catch (e) {
      logger.warn('[GameController] Achievement check failed:', e);
    }

    // Apply game result to opening book for learning
    try {
      if (this.game.initialBoard && this.game.moveHistory && this.game.moveHistory.length > 0) {
        const moveHistory = this.game.moveHistory.map(m => ({
          from: m.from,
          to: m.to,
          piece: m.piece?.type || 'p',
          captured: m.captured?.type,
          promotion: m.promotion as PieceWithMoved['type'] | undefined,
        }));
        openingBook.applyGameResult(
          moveHistory,
          this.game.playerColor,
          playerResult,
          this.game.initialBoard
        );
        logger.debug('[GameController] Opening book updated with game result:', playerResult);
      }
    } catch (e) {
      logger.warn('[GameController] Opening book learning failed:', e);
    }

    this.showGameOverResult(playerResult);
    // Zugzahl, „Fehler ansehen“ und Diagramme gibt es in der Kampagne nicht.
    const chartsBtn = document.getElementById('postgame-charts-btn');
    if (chartsBtn) chartsBtn.hidden = !!this.game.campaignMode || !this.game.moveHistory?.length;
    if (!this.game.campaignMode) showPostGameStats(this.game);

    logger.context('GameController').debug('[GameController] handleGameEnd check:', {
      campaignMode: this.game.campaignMode,
      result,
      winnerColor,
      playerColor: this.game.playerColor,
      levelId: this.game.currentLevelId,
    });

    const level = this.game.currentLevelId
      ? campaignManager.getLevel(this.game.currentLevelId)
      : null;
    const isCheckmateWin = result === 'win' && winnerColor === this.game.playerColor;
    const isDrawVictory =
      result === 'draw' && level && level.winCondition && level.winCondition.drawCountsAsWin;

    if (this.game.campaignMode && (isCheckmateWin || isDrawVictory)) {
      logger.context('GameController').info('[GameController] Triggering Campaign Victory');
      if (this.game.currentLevelId) {
        // Gather stats for star calculation
        const stats = {
          moves: Math.ceil(this.game.stats.totalMoves / 2), // Full moves
          materialDiff: this.game.calculateMaterialAdvantage
            ? this.game.calculateMaterialAdvantage(this.game.playerColor!)
            : 0,
          promotedTo: (this.game.moveHistory ?? [])
            .filter(m => m.promotion && m.piece?.color === this.game.playerColor)
            .map(m => String(m.promotion)),
          draw: result === 'draw',
        };

        const levelBefore = level as Level;
        const rewardsBefore = campaignManager.getUnlockedRewards();
        const firstClear = campaignManager.getLevelStars(this.game.currentLevelId) === 0;

        const starsEarned = campaignManager.completeLevel(this.game.currentLevelId, stats);

        if (firstClear) {
          const types = victoryUnitTypes(this.game.moveHistory, this.game.playerColor || 'white');
          for (const type of types) {
            campaignManager.addUnitXp(type, VICTORY_XP);
          }
          notificationUI.show(victoryXpLine(types), 'success', t('xp.title'));
        }

        const rewardsAfter = campaignManager.getUnlockedRewards();
        const newRewards = rewardsAfter.filter((r: string) => !rewardsBefore.includes(r));

        // Feedback: Level Complete Toast
        notificationUI.show(t('campaign.levelCompleted', { title: levelBefore.title }), 'success');

        // Feedback: Reward Unlocked Toasts
        newRewards.forEach((rewardId: string) => {
          notificationUI.show(
            t('campaign.rewardUnlocked', { reward: rewardId.toUpperCase() }),
            'success',
            t('campaign.newRewardTitle')
          );
        });

        afterDom(async () => {
          UI.showCampaignVictoryModal(
            levelBefore.title,
            starsEarned,
            [
              {
                text: t('game.nextMission'),
                class: 'btn-primary',
                callback: () => {
                  window.location.reload();
                },
              },
              {
                text: t('game.mainMenu'),
                class: 'btn-secondary',
                callback: () => {
                  window.location.reload();
                },
              },
            ],
            goalListHtml(levelBefore, stats)
          );
        }, 1500);
      }
    }
  }

  /** Überschrift im Spielende-Fenster aus Sicht des Spielers, zu zweit neutral. */
  private showGameOverResult(result: 'win' | 'loss' | 'draw'): void {
    const el = document.getElementById('game-over-result');
    if (!el) return;
    if (result === 'draw') el.textContent = t('game.resultDraw');
    else if (!this.game.isAI) el.textContent = t('game.gameOver');
    else el.textContent = result === 'win' ? t('game.resultWin') : t('game.resultLoss');
  }

  /** „Diagramme zeigen“: schließt das Spielende-Fenster und blendet sie neben dem Brett ein. */
  showPostGameCharts(): void {
    if (!this.game.moveHistory?.length) return;
    document.getElementById('game-over-overlay')?.classList.add('hidden');
    hidePostGameStats();
    this.heatmapUI?.render(this.game.moveHistory, isBoardFlipped(this.game), this.game.boardSize);
    this.heatmapUI?.show();
    renderMaterialGraph(this.game);
    renderMoveTimeGraph(this.game);
    void renderVariantTree(this.game).catch(e =>
      logger.warn('[GameController] variant-tree render failed:', e)
    );
  }
}
