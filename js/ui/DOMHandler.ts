import { PIECE_SVGS } from '../chess-pieces.js';
import { loadColorChoice, saveColorChoice } from '../playerSide.js';
/**
 * DOMHandler.ts
 *
 * Handles all DOM access and event listeners for the main application.
 * Decouples UI event logic from the main App bootstrapper.
 */

import { debounce, parseShareQuery } from '../utils.js';
import * as UI from '../ui.js';
import { clearPieceCache } from '../ui/BoardRenderer.js';
import { showToast } from '../ui/OverlayManager.js';
import { generatePGN, copyPGNToClipboard, downloadPGN } from '../utils/PGNGenerator.js';
import { exportReplayGIF } from '../utils/GIFExporter.js';
import { soundManager } from '../sounds.js';
import { setPieceSkin } from '../chess-pieces.js';
import { renderShopIcons } from './ShopUI.js';
import { CampaignUI } from './CampaignUI.js';
import { leaderboardManager } from '../leaderboard.js';
import { AnalysisUI } from './AnalysisUI.js';
import { OpeningBookUI } from './OpeningBookUI.js';
import { hidePostGameStats } from './PostGameAnalysisUI.js';
import { syncDailyPuzzleMenu } from './dailyPuzzleMenu.js';
import { moveHint } from './PieceHint.js';
import { bindIssueReporter } from './issueReporter.js';
import { bindGameFeedback } from './gameFeedback.js';
import { AI_PERSONALITIES } from '../ai/personalities.js';
import { Tutorial } from '../tutorial.js';
import type { App } from '../App.js';
import type { Game } from '../gameEngine.js';
import type { GameController } from '../gameController.js';
import type { AIDifficulty } from '../config.js';
import { AI_DIFFICULTIES } from '../config.js';
import { TIME_CONTROLS } from '../TimeManager.js';
import { getLocale, isLocale, setLocale, t } from '../i18n.js';
import { afterDom } from '../domTimer.js';

export class DOMHandler {
  private app: App;
  private analysisUI: AnalysisUI;
  private openingBookUI: OpeningBookUI;
  private campaignUI?: CampaignUI;
  private tutorial?: Tutorial;
  private domInitialized: boolean = false;

  public get isInitialized(): boolean {
    return this.domInitialized;
  }

  /**
   * @param app - Reference to the main App instance
   */
  constructor(app: App) {
    this.app = app;
    this.analysisUI = new AnalysisUI(
      app as unknown as { game: Game; gameController: GameController | null }
    );
    this.openingBookUI = new OpeningBookUI();
    if (app.game && app.game.aiController) {
      app.game.aiController.setAnalysisUI(this.analysisUI);
    }
  }

  /**
   * Convenience getter for the game instance
   */
  get game(): Game {
    return this.app.game!;
  }

  /**
   * Convenience getter for game controller
   */
  get gameController(): GameController | null {
    return this.app.gameController;
  }

  /**
   * Initialize all DOM handlers
   */
  public init(): void {
    this.initDOM();
  }

  public initDOM(): void {
    if (this.domInitialized) return;
    this.domInitialized = true;

    try {
      document.body.classList.add('app-ready');
    } catch (e) {
      console.error('[DOMHandler] Failed to add app-ready class:', e);
    }

    // Deep-link: ?fen=… or #fen=… → classic + analysis with shared position
    void this.tryLoadSharedPositionFromUrl();

    // Campaign Mode
    const campaignStartBtn = document.getElementById('campaign-start-btn');
    if (campaignStartBtn) {
      this.campaignUI = new CampaignUI(this.app);
      campaignStartBtn.addEventListener('click', () => {
        const mainMenu = document.getElementById('main-menu');
        if (mainMenu) mainMenu.classList.remove('active');

        this.campaignUI?.show();
      });
    }

    // Tutorial Mode
    const tutorialStartBtn = document.getElementById('start-tutorial-btn');
    if (tutorialStartBtn) {
      tutorialStartBtn.addEventListener('click', () => {
        const mainMenu = document.getElementById('main-menu');
        if (mainMenu) mainMenu.classList.remove('active');

        // Always show full tour from the Learn tab (not the 3-screen quickstart).
        this.tutorial = new Tutorial({ mode: 'full' });
        this.tutorial.show();
      });
    }

    // Action-bar overflow ("Mehr")
    this.initActionOverflow();
    // Play menu: Empfohlen / Mehr Modi
    this.initMoreModesToggle();
    // Game mode cards (data-init-mode) — no inline onclick
    this.initGameModeCards();

    // Shop Item Selection
    document.querySelectorAll<HTMLElement>('.shop-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const pieceType = btn.dataset.piece;
        if (pieceType && this.gameController) {
          this.gameController.selectShopPiece(pieceType);
          // Highlight selected button
          document.querySelectorAll('.shop-item').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
        }
      });
      this.previewMoveHint(btn);
    });

    // Analysis Toggle Buttons
    const bestMoveBtn = document.getElementById('best-move-btn');
    if (bestMoveBtn) {
      bestMoveBtn.addEventListener('click', () => {
        if (this.game.analysisManager) {
          const active = this.game.analysisManager.toggleBestMove();
          bestMoveBtn.classList.toggle('active', active);
        }
      });
    }

    const threatsBtn = document.getElementById('threats-btn');
    if (threatsBtn) {
      threatsBtn.addEventListener('click', () => {
        if (this.game.analysisManager) {
          const active = this.game.analysisManager.toggleThreats();
          threatsBtn.classList.toggle('active', active);
        }
      });
    }

    const opportunitiesBtn = document.getElementById('opportunities-btn');
    if (opportunitiesBtn) {
      opportunitiesBtn.addEventListener('click', () => {
        if (this.game.analysisManager) {
          const active = this.game.analysisManager.toggleOpportunities();
          opportunitiesBtn.classList.toggle('active', active);
        }
      });
    }

    const hintBtn = document.getElementById('hint-btn');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        if (this.gameController && this.gameController.requestHint) {
          this.gameController.requestHint();
        } else {
          // Fallback if gameController isn't ready or doesn't have the method
          console.warn('[DOMHandler] requestHint not available on gameController');
        }
      });
    }

    const undoBtn = document.getElementById('undo-btn');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        this.gameController?.undoMove();
      });
    }

    // Redo hatte einen Handler in `updateUndoRedoButtons` und einen
    // Tastaturkürzel-Eintrag, aber nie einen Button — die Klicklage fehlte.
    const redoBtn = document.getElementById('redo-btn');
    if (redoBtn) {
      redoBtn.addEventListener('click', () => {
        void this.gameController?.redoMove();
      });
    }

    // Info-/Zugprotokoll-Panel. Der Button im Aktionsmenü, das Panel samt
    // Tabs und die Inhalte (`#move-history`, `#log-panel` werden per JS
    // befüllt) existierten; nur Einstieg, Schließen und Tab-Wechsel fehlten —
    // ohne sie war der Button wirkungslos und das Panel unsichtbar.
    const infoToggleBtn = document.getElementById('info-toggle-btn');
    const infoOverlay = document.getElementById('info-overlay');
    if (infoToggleBtn && infoOverlay) {
      infoToggleBtn.addEventListener('click', () => {
        infoOverlay.classList.toggle('hidden');
        infoToggleBtn.classList.toggle('active', !infoOverlay.classList.contains('hidden'));
      });
    }
    const infoCloseBtn = document.getElementById('info-close-btn');
    if (infoCloseBtn && infoOverlay) {
      infoCloseBtn.addEventListener('click', () => {
        infoOverlay.classList.add('hidden');
        infoToggleBtn?.classList.remove('active');
      });
    }
    document.querySelectorAll<HTMLElement>('.info-tabs .tab-btn[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        if (!tab) return;
        btn.parentElement!.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.info-tabs').forEach(tabs => {
          const overlay = tabs.closest('#info-overlay');
          overlay?.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
          overlay?.querySelector(`#tab-${tab}`)?.classList.add('active');
        });
      });
    });

    // Statistik-Overlay: `showStatisticsOverlay()` und `updateStatistics()` waren
    // vollständig, aber ohne Einstieg — und `stats-close-btn` ohne Listener.
    const statsBtn = document.getElementById('stats-btn');
    const statsOverlay = document.getElementById('stats-overlay');
    if (statsBtn && statsOverlay) {
      statsBtn.addEventListener('click', () => {
        const isHidden = statsOverlay.classList.contains('hidden');
        if (isHidden) {
          // `showStatisticsOverlay` füllt die Zahlen und entfernt `hidden`.
          UI.showStatisticsOverlay(this.game);
        } else {
          statsOverlay.classList.add('hidden');
        }
        statsBtn.classList.toggle('active', isHidden);
      });
    }
    const statsCloseBtn = document.getElementById('stats-close-btn');
    if (statsCloseBtn && statsOverlay) {
      statsCloseBtn.addEventListener('click', () => {
        statsOverlay.classList.add('hidden');
        statsBtn?.classList.remove('active');
      });
    }

    const analysisBtn = document.getElementById('toggle-analysis-btn');
    if (analysisBtn) {
      analysisBtn.addEventListener('click', () => {
        if (this.game.aiController) {
          const active = this.game.aiController.toggleAnalysisMode();
          analysisBtn.classList.toggle('active', active);
          this.analysisUI.togglePanel();
        }
      });
    }

    const closeAnalysisBtn = document.getElementById('close-analysis-btn');
    if (closeAnalysisBtn) {
      closeAnalysisBtn.addEventListener('click', () => {
        if (this.game.aiController && this.game.aiController.analysisActive) {
          this.game.aiController.toggleAnalysisMode();
          if (analysisBtn) analysisBtn.classList.remove('active');
        }
        this.analysisUI.panel?.classList.add('hidden');
      });
    }

    // Opening Book Toggle Button
    const openingBookBtn = document.getElementById('toggle-opening-book-btn');
    if (openingBookBtn) {
      openingBookBtn.addEventListener('click', () => {
        this.openingBookUI.toggle();
        openingBookBtn.classList.toggle('active', this.openingBookUI.visible);
        // If opening book is shown, pass the current game to it
        if (this.openingBookUI.visible) {
          this.openingBookUI.setGame(this.game);
          this.openingBookUI.updateCurrentOpening();
        }
      });
    }

    const closeOpeningBookBtn = document.getElementById('close-opening-book-btn');
    if (closeOpeningBookBtn) {
      closeOpeningBookBtn.addEventListener('click', () => {
        this.openingBookUI.hide();
        if (openingBookBtn) openingBookBtn.classList.remove('active');
      });
    }

    // AI Personality Selector
    const personalitySelect = document.getElementById(
      'ai-personality-select'
    ) as HTMLSelectElement | null;
    if (personalitySelect) {
      // Gleiches Muster wie der KI-Mentor: die Wahl gilt auch, wenn sie
      // getroffen wird, bevor das erste Spiel existiert — ohne diesen
      // Speicherpunkt landete sie in einem `this.game === null` und ging
      // verloren.
      const savedPersonality = localStorage.getItem('chess_ai_personality');
      if (savedPersonality && AI_PERSONALITIES[savedPersonality]) {
        personalitySelect.value = savedPersonality;
      }
      if (this.game && AI_PERSONALITIES[personalitySelect.value]) {
        this.game.aiPersonality = personalitySelect.value;
      }

      personalitySelect.addEventListener('change', e => {
        const target = e.target as HTMLSelectElement;
        localStorage.setItem('chess_ai_personality', target.value);
        if (this.game) {
          this.game.aiPersonality = target.value;
        }
      });
    }

    // AI Opponent Toggle (Hotseat mode when off)
    const aiOpponentToggle = document.getElementById(
      'ai-opponent-toggle'
    ) as HTMLInputElement | null;
    if (aiOpponentToggle) {
      // Restore from localStorage
      const saved = localStorage.getItem('chess_ai_opponent');
      if (saved !== null) {
        aiOpponentToggle.checked = saved === 'true';
      }
      aiOpponentToggle.addEventListener('change', () => {
        localStorage.setItem('chess_ai_opponent', String(aiOpponentToggle.checked));
        if (this.game) {
          this.game.isAI = aiOpponentToggle.checked;
        }
      });
    }
    // AI Difficulty Selector (handles both in-game menu and main menu)
    const difficultySelects = document.querySelectorAll<HTMLSelectElement>('#difficulty-select');
    difficultySelects.forEach(select => {
      // Die Schwierigkeit steht im Menü, das Spiel existiert dort noch
      // nicht — ohne Speicherpunkt landete die Wahl in einem `this.game ===
      // null` und jedes Spiel startete mit `beginner`. Gleiches Muster wie
      // KI-Mentor und KI-Persönlichkeit.
      const savedDifficulty = localStorage.getItem('chess_ai_difficulty') as AIDifficulty | null;
      if (savedDifficulty && Object.values(AI_DIFFICULTIES).includes(savedDifficulty)) {
        select.value = savedDifficulty;
      }
      if (this.game && Object.values(AI_DIFFICULTIES).includes(select.value as AIDifficulty)) {
        this.game.difficulty = select.value as AIDifficulty;
      }

      select.addEventListener('change', e => {
        const target = e.target as HTMLSelectElement;
        const value = target.value;
        localStorage.setItem('chess_ai_difficulty', value);
        if (this.game) {
          this.game.difficulty = value as AIDifficulty;
        }
        // Sync other difficulty selects
        difficultySelects.forEach(s => {
          if (s !== target) s.value = value;
        });
      });
    });

    // Zeitsteuerung. Auch diese lag im Menü, wo das Spiel noch nicht
    // existiert — ohne Speicherpunkt startete jede Partie mit der
    // Default-Zeit, egal was gewählt war.
    const timeControlSelect = document.getElementById(
      'time-control-select'
    ) as HTMLSelectElement | null;
    if (timeControlSelect) {
      const savedTimeControl = localStorage.getItem('chess_time_control');
      if (savedTimeControl && Object.keys(TIME_CONTROLS).includes(savedTimeControl)) {
        timeControlSelect.value = savedTimeControl;
      }
      timeControlSelect.addEventListener('change', e => {
        const target = e.target as HTMLSelectElement;
        localStorage.setItem('chess_time_control', target.value);
        if (this.gameController) {
          this.gameController.setTimeControl(target.value);
        }
      });
    }

    // Spieluhr. Davor gab es keine UI dafür: `clockEnabled` wurde im
    // Game-Konstruktor auf `false` gesetzt und in Produktivcode nie mehr
    // gesetzt, also blieben die Uhren dauerhaft auf 5:00 stehen.
    const clockToggle = document.getElementById('clock-toggle') as HTMLInputElement | null;
    if (clockToggle) {
      clockToggle.checked = localStorage.getItem('chess_clock_enabled') === 'true';
      clockToggle.addEventListener('change', () => {
        localStorage.setItem('chess_clock_enabled', String(clockToggle.checked));
        if (this.game) {
          this.game.clockEnabled = clockToggle.checked;
          this.gameController?.updateClockVisibility();
        }
      });
    }

    // Tutor-Modus („Rate den Zug!"). `MoveAnalyzer` wertet
    // `game.tutorMode === 'guess_the_move'` aus, aber das Select fehlte im
    // Markup — der Modus war nur über Tests erreichbar. Gleiches Drei-Punkte-
    // Muster wie KI-Mentor/Schwierigkeit: Init aus dem Speicher, Change
    // speichern und anwenden.
    const tutorModeSelect = document.getElementById(
      'tutor-mode-select'
    ) as HTMLSelectElement | null;
    if (tutorModeSelect) {
      const savedTutorMode = localStorage.getItem('chess_tutor_mode') || '';
      tutorModeSelect.value = savedTutorMode;
      if (this.game) this.game.tutorMode = savedTutorMode;
      tutorModeSelect.addEventListener('change', e => {
        const mode = (e.target as HTMLSelectElement).value;
        if (this.game) this.game.tutorMode = mode;
        localStorage.setItem('chess_tutor_mode', mode);
      });
    }

    // Finish Setup Button
    const finishSetupBtn = document.getElementById('finish-setup-btn');
    if (finishSetupBtn) {
      finishSetupBtn.addEventListener('click', () => {
        if (this.gameController && this.gameController.finishSetupPhase) {
          this.gameController.finishSetupPhase();
        }
      });
    }

    // Game Over Overlay Buttons
    const restartBtnOverlay = document.getElementById('restart-btn-overlay');
    if (restartBtnOverlay) {
      restartBtnOverlay.addEventListener('click', () => {
        if (this.gameController?.restartCurrentMode) {
          this.gameController.restartCurrentMode();
          return;
        }
        document.getElementById('game-over-overlay')?.classList.add('hidden');
        hidePostGameStats();
        window.location.reload();
      });
    }

    const closeGameOverBtn = document.getElementById('close-game-over-btn');
    if (closeGameOverBtn) {
      closeGameOverBtn.addEventListener('click', () => {
        document.getElementById('game-over-overlay')?.classList.add('hidden');
        hidePostGameStats();
      });
    }

    document.getElementById('postgame-charts-btn')?.addEventListener('click', () => {
      this.gameController?.showPostGameCharts();
    });

    // Critical error overlay "Neustarten" (was inline onclick="location.reload()").
    const criticalRestartBtn = document.getElementById('critical-restart-btn');
    if (criticalRestartBtn) {
      criticalRestartBtn.addEventListener('click', () => window.location.reload());
    }

    // Toggle 3D
    const toggle3D = document.getElementById('toggle-3d-btn');
    if (toggle3D) {
      toggle3D.addEventListener('click', async () => {
        const container3D = document.getElementById('battle-chess-3d-container');
        const boardWrapper = document.getElementById('board-wrapper');
        if (!container3D || !boardWrapper) return;

        // Lazily create the 3D engine on first toggle (it is undefined until
        // then). The previous guard `if (this.app.battleChess3D)` skipped the
        // entire toggle on the first click, leaving `enabled` at its
        // constructor default (false) and never flipping to 3D on click #1.
        //
        // `init3D()` lädt den 595-KiB-Chunk per Dynamic Import — offline kann
        // das scheitern. Ohne Abfangen würde das als ungehandelte Rejection
        // des Click-Handlers auftauchen.
        if (!this.app.battleChess3D) {
          try {
            await this.app.init3D();
          } catch (e) {
            console.warn('[DOMHandler] 3D-Initialisierung fehlgeschlagen:', e);
            showToast(t('toast.3dUnavailable'), 'warning');
            return;
          }
        }
        if (!this.app.battleChess3D) return; // init failed; bail out

        // Compute the desired state explicitly. init() also sets `enabled`
        // true on success, so we re-assert the target state *after* init to
        // avoid a race between init()'s write and our toggle (which otherwise
        // made the first toggle non-deterministic).
        const wantOn = !this.app.battleChess3D.enabled;
        if (wantOn && !this.app.battleChess3D.scene) {
          await this.app.init3D();
        }
        this.app.battleChess3D.enabled = wantOn;

        if (wantOn) {
          container3D.classList.remove('hidden');
          void container3D.offsetWidth; // Force reflow
          container3D.classList.add('active');
          document.body.classList.add('mode-3d');
          toggle3D.classList.add('active-3d');
          boardWrapper.style.opacity = '0'; // Hide 2D board

          this.app.battleChess3D.updateFromGameState(this.game);
          this.app.battleChess3D.onWindowResize();
        } else {
          container3D.classList.remove('active');
          document.body.classList.remove('mode-3d');
          toggle3D.classList.remove('active-3d');
          afterDom(() => {
            if (!this.app.battleChess3D!.enabled) {
              container3D.classList.add('hidden');
            }
          }, 500);
          boardWrapper.style.opacity = '1';
        }
      });
    }

    this.initMenuHandlers();
    bindIssueReporter(() => this.app.game);
    bindGameFeedback();
    this.initAnalysisHandlers();
    this.initPuzzleHandlers();
    this.initLeaderboardHandlers();
    this.initContinueButton();
    syncDailyPuzzleMenu();
  }

  private initContinueButton(): void {
    const continueBtn = document.getElementById('main-menu-continue-btn');
    if (!continueBtn) return;

    // Check if an autosave exists
    const hasSave = localStorage.getItem('schach9x9_save_autosave') !== null;
    if (hasSave) {
      continueBtn.classList.remove('hidden');
    }

    continueBtn.addEventListener('click', async () => {
      const mainMenu = document.getElementById('main-menu');
      if (mainMenu) mainMenu.classList.remove('active');

      // If app is not initialized with a game controller, init it first
      if (!this.app.gameController) {
        // We don't know the mode yet, but loadGame will override it.
        // Let's use 'classic' as a default bridge to get the controller.
        await this.app.init(0, 'classic');
      }

      if (this.app.gameController) {
        this.app.gameController.loadGame(true);
      }
    });
  }

  private initLeaderboardHandlers(): void {
    const btn = document.getElementById('leaderboard-btn');
    const overlay = document.getElementById('leaderboard-overlay');
    const closeBtn = document.getElementById('leaderboard-close-btn');
    const clearBtn = document.getElementById('leaderboard-clear-btn');
    const listEl = document.getElementById('leaderboard-list');

    const levels: Record<string, Parameters<typeof t>[0]> = {
      beginner: 'settings.beginner',
      easy: 'easy',
      medium: 'medium',
      hard: 'hard',
      expert: 'expert',
    };
    const levelName = (level: string) => (levels[level] ? t(levels[level]) : level);

    const render = () => {
      if (!listEl) return;
      const entries = leaderboardManager.getAll();
      if (entries.length === 0) {
        listEl.innerHTML = `<p style="opacity:0.7">${t('leaderboard.empty')}</p>`;
        return;
      }
      listEl.innerHTML = entries
        .map(
          (e, i) =>
            `<div style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.1);">
              <strong>${i + 1}.</strong> ${e.result === 'win' ? t('statistics.result.win') : e.result === 'draw' ? t('statistics.result.draw') : t('statistics.result.loss')}
              — ${e.moveCount} ${t('statistics.moves')} — ${levelName(e.difficulty)} — ${e.date}
            </div>`
        )
        .join('');
    };

    if (btn) {
      btn.addEventListener('click', () => {
        render();
        overlay?.classList.remove('hidden');
      });
    }
    if (closeBtn) {
      closeBtn.addEventListener('click', () => overlay?.classList.add('hidden'));
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        leaderboardManager.clear();
        render();
      });
    }
  }

  private initPuzzleHandlers(): void {
    const exitBtn = document.getElementById('puzzle-exit-btn');
    const nextBtn = document.getElementById('puzzle-next-btn');
    const hintBtn = document.getElementById('puzzle-hint-btn');
    const randomBtn = document.getElementById('puzzle-random-btn');
    const menuCloseBtn = document.getElementById('puzzle-menu-close-btn');

    if (exitBtn) {
      exitBtn.addEventListener('click', () => {
        this.gameController?.exitPuzzleMode();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        this.gameController?.nextPuzzle();
      });
    }

    if (randomBtn) {
      randomBtn.addEventListener('click', () => {
        this.gameController?.randomPuzzle();
      });
    }

    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        const game = this.game;
        if (!game?.puzzleState?.active) return;
        const move = game.puzzleState.solution?.[game.puzzleState.currentMoveIndex];
        if (!move) return;
        game.ownMistakePractice?.noteHint();
        game.selectedSquare = { r: move.from.r, c: move.from.c };
        const piece = game.board?.[move.from.r]?.[move.from.c];
        game.validMoves = piece ? (game.getValidMoves(move.from.r, move.from.c, piece) ?? []) : [];
        UI.renderBoard(game);
        showToast(t('toast.hintMovePiece'), 'info');
      });
    }

    if (menuCloseBtn) {
      menuCloseBtn.addEventListener('click', () => {
        if (this.gameController && this.gameController.puzzleMenu) {
          this.gameController.puzzleMenu.hide();
        }
      });
    }
  }

  private initAnalysisHandlers(): void {
    const analysisModeBtn = document.getElementById('analysis-mode-btn');
    const closeAnalysisBtn = document.getElementById('close-analysis-btn');

    if (analysisModeBtn) {
      analysisModeBtn.addEventListener('click', () => {
        if (this.gameController) {
          if (!this.game.analysisMode) {
            this.gameController.enterAnalysisMode();
          } else {
            this.gameController.exitAnalysisMode();
          }
          const mainMenu = document.getElementById('main-menu');
          if (mainMenu) {
            mainMenu.classList.remove('active');
          }
        }
      });
    }

    if (closeAnalysisBtn) {
      closeAnalysisBtn.addEventListener('click', () => {
        this.gameController?.exitAnalysisMode();
      });
    }

  }

  private setSheetBackdrop(open: boolean): void {
    const backdrop = document.getElementById('sheet-backdrop');
    if (!backdrop) return;
    // Desktop shop is a side panel — no dimming needed.
    const mobile = window.matchMedia('(max-width: 768px)').matches;
    if (!mobile && open) return;
    backdrop.classList.toggle('hidden', !open);
    backdrop.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  /** Zeigt beim Überfahren, wie eine 9×9-Figur zieht, noch vor dem Kauf. */
  private previewMoveHint(btn: HTMLElement): void {
    let shown = '';
    let before = '';
    btn.addEventListener('mouseenter', () => {
      const status = document.getElementById('selected-piece-display');
      const hint = moveHint(btn.dataset.piece);
      if (!status || !hint) return;
      before = status.innerHTML;
      status.textContent = shown = hint;
    });
    btn.addEventListener('mouseleave', () => {
      const status = document.getElementById('selected-piece-display');
      // Nach einem Klick steht dort schon die Auswahl, die bleibt.
      if (status && shown && status.textContent === shown) status.innerHTML = before;
      shown = '';
    });
  }

  /** Primary/overflow action bar: keep core actions visible, rest in "Mehr". */
  private initActionOverflow(): void {
    const moreBtn = document.getElementById('action-more-btn');
    const menu = document.getElementById('action-overflow-menu');
    const backdrop = document.getElementById('sheet-backdrop');
    if (!moreBtn || !menu) return;

    const setOpen = (open: boolean) => {
      menu.classList.toggle('hidden', !open);
      moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      moreBtn.classList.toggle('active', open);
      // Mobile: treat overflow as a bottom sheet with backdrop.
      if (window.matchMedia('(max-width: 768px)').matches) {
        menu.classList.toggle('is-sheet', open);
        this.setSheetBackdrop(open);
      }
      if (open) this.placeOverflowMenu(menu, moreBtn);
    };

    window.addEventListener('resize', () => {
      if (!menu.classList.contains('hidden')) this.placeOverflowMenu(menu, moreBtn);
    });

    moreBtn.addEventListener('click', e => {
      e.stopPropagation();
      setOpen(menu.classList.contains('hidden'));
    });

    // Close when clicking outside / on backdrop
    document.addEventListener('click', e => {
      if (menu.classList.contains('hidden')) return;
      const t = e.target as Node;
      if (menu.contains(t) || moreBtn.contains(t)) return;
      setOpen(false);
    });
    backdrop?.addEventListener('click', () => setOpen(false));

    // Nach der Wahl zu. Schalter fürs Brett bleiben offen, um sie auszuprobieren.
    const STAYS_OPEN = '#threats-btn, #opportunities-btn, #toggle-3d-btn';
    menu.addEventListener('click', e => {
      const button = (e.target as Element).closest('button');
      if (button && !button.matches(STAYS_OPEN)) setOpen(false);
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !menu.classList.contains('hidden')) {
        setOpen(false);
      }
    });
  }

  /**
   * „Mehr“ neben das Brett statt darüber legen. Handys haben dort keinen Platz,
   * sie bekommen das Blatt von unten bzw. im Querformat das Panel neben der Leiste.
   */
  private placeOverflowMenu(menu: HTMLElement, moreBtn: HTMLElement): void {
    const GAP = 12;
    const board = document.getElementById('board-container')?.getBoundingClientRect();
    const phone = window.matchMedia(
      '(max-width: 768px), (orientation: landscape) and (max-height: 560px)'
    ).matches;
    const left = (board?.right ?? window.innerWidth) + GAP;
    // #app-container schneidet ab und ist auf breiten Bildschirmen schmaler als sie.
    const area = document.getElementById('app-container')?.getBoundingClientRect();
    const right = Math.min(window.innerWidth, area?.right || window.innerWidth);
    const width = Math.min(360, right - left - GAP);
    const beside = !phone && width >= 170;
    menu.classList.toggle('is-beside', beside);
    if (!beside) return;
    const anchor = (moreBtn.parentElement ?? moreBtn).getBoundingClientRect();
    menu.style.setProperty('--menu-left', `${Math.round(left - anchor.left)}px`);
    menu.style.setProperty('--menu-width', `${Math.round(width)}px`);
    menu.style.setProperty('--menu-max-height', `${Math.round(anchor.bottom - GAP)}px`);
  }

  /** Collapse "Mehr Modi" section on the main play menu. */
  private initMoreModesToggle(): void {
    const toggle = document.getElementById('toggle-more-modes');
    const grid = document.getElementById('more-modes-grid');
    if (!toggle || !grid) return;

    const setExpanded = (next: boolean) => {
      toggle.setAttribute('aria-expanded', next ? 'true' : 'false');
      grid.hidden = !next;
      grid.classList.toggle('is-collapsed', !next);
    };

    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      setExpanded(!expanded);
    });

    // Am PC passen alle Karten auf den Bildschirm.
    if (window.matchMedia?.('(min-width: 769px)').matches) setExpanded(true);

    // Playwright/E2E: keep all mode cards reachable without an extra click.
    try {
      if (typeof navigator !== 'undefined' && navigator.webdriver) {
        setExpanded(true);
      }
    } catch {
      /* ignore */
    }
  }

  /**
   * If the page was opened with a shared FEN, auto-start classic and load it.
   * Runs once at DOM bootstrap so cold links work without a menu click.
   */
  private async tryLoadSharedPositionFromUrl(): Promise<void> {
    try {
      const shared = parseShareQuery(
        typeof location !== 'undefined' ? location.search : '',
        typeof location !== 'undefined' ? location.hash : ''
      );
      if (!shared) return;

      // Hide main menu so the board is visible immediately.
      const mainMenu = document.getElementById('main-menu');
      if (mainMenu) mainMenu.classList.remove('active');

      await this.app.init(0, 'classic');
      const ok = this.gameController?.loadSharedPosition(shared.fen, shared.turn) ?? false;
      if (ok) {
        // Strip share query/hash so a refresh doesn't re-import mid-session.
        if (typeof history !== 'undefined' && typeof location !== 'undefined') {
          history.replaceState(null, '', location.pathname);
        }
      }
    } catch (e) {
      console.error('[DOMHandler] Shared position load failed:', e);
    }
  }

  /**
   * Wire play-menu cards that declare data-init-mode / data-init-points.
   * Replaces inline onclick handlers (UI-B a11y + testability).
   */
  private initGameModeCards(): void {
    document.querySelectorAll<HTMLElement>('[data-init-mode]').forEach(card => {
      card.addEventListener('click', () => {
        const mode = card.getAttribute('data-init-mode');
        if (!mode) return;
        if (mode === 'classic') {
          this.offerClassicStart();
          return;
        }
        if (mode === 'standard8x8') {
          this.offerStandard8x8Start();
          return;
        }
        const points = parseInt(card.getAttribute('data-init-points') || '0', 10);
        this.startMode(mode, points);
      });
    });
  }

  private startMode(mode: string, points: number): void {
    const mainMenu = document.getElementById('main-menu');
    if (mainMenu) mainMenu.classList.remove('active');
    this.app
      .init(points, mode)
      .catch((err: unknown) => console.error('[DOMHandler] App init failed:', err));
  }

  /** Text der Startauswahl, gegen den Computer mit Stufe und Farbwahl. */
  private startDialogBody(): string {
    const intro = `<p>${t('game.startMessage')}</p>`;
    if (localStorage.getItem('chess_ai_opponent') === 'false') return intro;
    const current = loadColorChoice();
    const options = [
      ['white', t('piece.colorWhite')],
      ['black', t('piece.colorBlack')],
      ['random', t('game.colorRandom')],
    ].map(
      ([value, label]) =>
        `<label><input type="radio" name="player-color" value="${value}"${value === current ? ' checked' : ''} /><span>${label}</span></label>`
    );
    // Dieselben Stufen wie in den Einstellungen, in der gewählten Sprache.
    const levels = document.getElementById('difficulty-select')?.innerHTML ?? '';
    const level = `<div class="start-level"><label for="start-difficulty">${t('settings.difficulty')}</label><select id="start-difficulty" class="menu-select">${levels}</select></div>`;
    return `${intro}${level}<fieldset class="color-choice"><legend>${t('game.yourColor')}</legend>${options.join('')}</fieldset><p class="color-choice-note">${t('game.upgradeIsWhite')}</p>`;
  }

  private bindStartChoices(): void {
    const settings = document.querySelector<HTMLSelectElement>('#difficulty-select');
    const level = document.querySelector<HTMLSelectElement>('#start-difficulty');
    if (settings && level) {
      level.value = settings.value;
      // Über das Feld in den Einstellungen: Dort wird gespeichert.
      level.addEventListener('change', () => {
        settings.value = level.value;
        settings.dispatchEvent(new Event('change'));
      });
    }
    document.querySelectorAll<HTMLInputElement>('input[name="player-color"]').forEach(input => {
      input.addEventListener('change', () => saveColorChoice(input.value));
    });
  }

  /** One Klassisch card. The old upgrade card was the same position plus 15 points. */
  private offerClassicStart(): void {
    UI.showModal(t('modes.classic9x9'), this.startDialogBody(), [
      {
        text: t('game.playNow'),
        class: 'btn-primary',
        callback: () => this.startMode('classic', 0),
      },
      {
        text: t('game.upgrade15'),
        class: 'btn-secondary',
        callback: () => this.startMode('upgrade', 15),
      },
      { text: t('setup.back'), class: 'btn-secondary' },
    ]);
    this.bindStartChoices();
  }

  /** One 8×8 card. The old upgrade card was the same position plus 15 points. */
  private offerStandard8x8Start(): void {
    UI.showModal(t('modes.standard8x8'), this.startDialogBody(), [
      {
        text: t('game.playNow'),
        class: 'btn-primary',
        callback: () => this.startMode('standard8x8', 0),
      },
      {
        text: t('game.upgrade15'),
        class: 'btn-secondary',
        callback: () => this.startMode('upgrade8x8', 15),
      },
      { text: t('setup.back'), class: 'btn-secondary' },
    ]);
    this.bindStartChoices();
  }

  private menuOpenSeq = 0;

  /** Stamp the open so a game init that started earlier does not close it. */
  private markMenuOpened(mainMenu: HTMLElement): void {
    this.menuOpenSeq += 1;
    mainMenu.setAttribute('data-menu-opened-at', String(this.menuOpenSeq));
    mainMenu.classList.add('active');
  }

  private initMenuHandlers(): void {
    const menuBtn = document.getElementById('menu-btn');
    const mainMenu = document.getElementById('main-menu');

    // Header Menu Button
    if (menuBtn && mainMenu) {
      menuBtn.addEventListener('click', () => {
        this.markMenuOpened(mainMenu);
        this.updateResumeButton();
      });
    }

    // Tab Navigation
    document.querySelectorAll('.menu-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tab = btn.getAttribute('data-tab');
        if (!tab) return; // e.g. resume button might not have standard tab behavior in all cases

        // Handle "Resume" special case
        if (btn.id === 'resume-game-btn') {
          if (mainMenu) mainMenu.classList.remove('active');
          return;
        }

        // Update active tab styles
        document.querySelectorAll('.menu-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Switch View
        document.querySelectorAll('.menu-view').forEach(view => view.classList.remove('active'));
        const targetView = document.getElementById(`view-${tab}`);
        if (targetView) targetView.classList.add('active');
      });
    });

    // Escape Key Handler
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        const help = document.getElementById('help-overlay');
        if (help && !help.classList.contains('hidden')) {
          help.classList.add('hidden');
          return;
        }
        // Toggle menu if game is running, otherwise ignore (or always toggle?)
        // Better: if menu is setup-only (initial state), maybe prevent closing?
        // But for now, simple toggle is good.
        if (this.game && (!this.game.phase || !this.game.phase.startsWith('SETUP'))) {
          // Simplistic check
          if (mainMenu) {
            if (mainMenu.classList.contains('active')) {
              mainMenu.classList.remove('active');
            } else {
              this.markMenuOpened(mainMenu);
              this.updateResumeButton();
            }
          }
        }
      } else {
        const activeElement = document.activeElement;
        const isInput =
          activeElement &&
          (activeElement.tagName === 'INPUT' ||
            activeElement.tagName === 'TEXTAREA' ||
            activeElement.getAttribute('contenteditable') === 'true');
        if (isInput) return;

        const key = e.key.toLowerCase();
        if (key === 'a') {
          const btn = document.getElementById('toggle-analysis-btn');
          if (btn) btn.click();
        }
        // H, B, T und O gehören dem KeyboardManager. Hier ausgewertet, lösten sie
        // doppelt aus: T/B/O schalteten ein und sofort wieder aus.
      }
    });

    const saveBtn = document.getElementById('save-btn');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        if (this.gameController) {
          this.gameController.saveGame();
          if (mainMenu) {
            mainMenu.classList.remove('active');
          }
        }
      });
    }

    const resignBtn = document.getElementById('resign-btn');
    if (resignBtn) {
      resignBtn.addEventListener('click', () => {
        if (!this.gameController) return;
        // Kein natives `confirm()`: die App hat ein eigenes Modal
        // (`showModal`), und `#generic-modal` ist E2E-klickbar, ein
        // OS-Dialog nicht.
        UI.showModal(t('game.resignTitle'), t('game.resignMessage'), [
          {
            text: t('game.resignConfirm'),
            class: 'btn-primary',
            callback: () => {
              this.gameController!.resign(this.game.turn);
              if (mainMenu) mainMenu.classList.remove('active');
            },
          },
          { text: t('game.drawCancel'), class: 'btn-secondary' },
        ]);
      });
    }

    const loadBtn = document.getElementById('load-btn');
    if (loadBtn) {
      loadBtn.addEventListener('click', () => {
        if (this.gameController) {
          this.gameController.loadGame();
          if (mainMenu) mainMenu.classList.remove('active');
        }
      });
    }

    const drawBtn = document.getElementById('draw-offer-btn');
    if (drawBtn) {
      drawBtn.addEventListener('click', () => {
        if (!this.gameController) return;
        UI.showModal(t('game.drawOfferTitle'), t('game.drawOfferMessage'), [
          {
            text: t('game.drawOfferConfirm'),
            class: 'btn-primary',
            callback: () => {
              this.gameController!.offerDraw(this.game.turn);
              if (mainMenu) mainMenu.classList.remove('active');
            },
          },
          { text: t('game.drawCancel'), class: 'btn-secondary' },
        ]);
      });
    }

    const acceptDrawBtn = document.getElementById('accept-draw-btn');
    if (acceptDrawBtn) {
      acceptDrawBtn.addEventListener('click', () => {
        if (this.gameController) this.gameController.acceptDraw();
      });
    }

    const declineDrawBtn = document.getElementById('decline-draw-btn');
    if (declineDrawBtn) {
      declineDrawBtn.addEventListener('click', () => {
        if (this.gameController) this.gameController.declineDraw();
      });
    }

    const helpBtn = document.getElementById('help-btn');
    const helpOverlay = document.getElementById('help-overlay');
    const closeHelpBtn = document.getElementById('close-help-btn');
    if (helpBtn && helpOverlay) {
      const openHelp = (): void => {
        helpOverlay.querySelectorAll<HTMLElement>('.rules-piece').forEach(el => {
          el.innerHTML = PIECE_SVGS.white[el.dataset.piece ?? ''] ?? '';
        });
        helpOverlay.classList.remove('hidden');
      };
      helpBtn.addEventListener('click', () => {
        openHelp();
        if (mainMenu) mainMenu.classList.remove('active');
      });
      // Aus „Lernen“ bleibt das Menü dahinter offen.
      document.getElementById('open-rules-btn')?.addEventListener('click', openHelp);
      if (closeHelpBtn) {
        closeHelpBtn.addEventListener('click', () => {
          helpOverlay.classList.add('hidden');
        });
      }
    }

    const themeSelect = document.getElementById('theme-select') as HTMLSelectElement | null;
    if (themeSelect) {
      themeSelect.addEventListener('change', e => {
        const target = e.target as HTMLSelectElement;
        if (this.game && this.game.setTheme) {
          this.game.setTheme(target.value);
        } else {
          // Im Hauptmenü gibt es noch keine Partie.
          document.body.setAttribute('data-theme', target.value);
          localStorage.setItem('chess_theme', target.value);
        }
      });
      if (localStorage.getItem('chess_theme')) {
        const savedTheme = localStorage.getItem('chess_theme')!;
        themeSelect.value = savedTheme;
        document.body.setAttribute('data-theme', savedTheme);
      }
    }

    // Anzeigesprache. Die Wahl wirkt sofort auf die statische UI-Schale
    // (Pilot) und wird gespeichert; `initI18n` hat die Sprache beim Boot
    // bereits aus dem Speicher gelesen.
    const languageSelect = document.getElementById('language-select') as HTMLSelectElement | null;
    if (languageSelect) {
      languageSelect.value = getLocale();
      languageSelect.addEventListener('change', e => {
        const target = e.target as HTMLSelectElement;
        if (isLocale(target.value)) {
          setLocale(target.value);
          // `applyI18n` kennt nur die Marker im Markup. Dynamische Texte
          // (Statuspille, Sieger-Zeile, Toasts) wurden schon gesetzt und
          // blieben sonst in der alten Sprache stehen, bis der nächste
          // Render lief.
          if (this.game) UI.updateStatus(this.game);
        }
      });
    }

    const exportPgnBtn = document.getElementById('export-pgn-btn');
    if (exportPgnBtn) {
      exportPgnBtn.addEventListener('click', async () => {
        if (!this.game || !this.game.moveHistory || this.game.moveHistory.length === 0) {
          showToast(t('toast.noMovesToExport'), 'warning');
          return;
        }
        const pgn = generatePGN(this.game);
        const copied = await copyPGNToClipboard(pgn);
        if (copied) {
          showToast(t('toast.pgnCopied'), 'success');
        } else {
          downloadPGN(pgn);
        }
        if (mainMenu) {
          mainMenu.classList.remove('active');
        }
      });
    }

    const exportGifBtn = document.getElementById('export-gif-btn');
    if (exportGifBtn) {
      exportGifBtn.addEventListener('click', async () => {
        if (!this.game || !this.game.moveHistory || this.game.moveHistory.length === 0) {
          showToast(t('toast.noMovesToExport'), 'warning');
          return;
        }
        try {
          await exportReplayGIF(this.game);
        } catch (e) {
          console.error('GIF export failed:', e);
          showToast(t('toast.gifFailed'), 'error');
        }
        if (mainMenu) {
          mainMenu.classList.remove('active');
        }
      });
    }

    const sharePosBtn = document.getElementById('share-position-btn');
    if (sharePosBtn) {
      sharePosBtn.addEventListener('click', async () => {
        if (!this.gameController) {
          showToast(t('toast.startGameFirst'), 'warning');
          return;
        }
        await this.gameController.shareCurrentPosition();
        if (mainMenu) {
          mainMenu.classList.remove('active');
        }
      });
    }

    const skinSelectorMenu = document.getElementById(
      'skin-selector-menu'
    ) as HTMLSelectElement | null;
    const skinSelector = document.getElementById('skin-selector') as HTMLSelectElement | null;
    if (skinSelector) {
      skinSelector.addEventListener('change', e => {
        const target = e.target as HTMLSelectElement;
        const newSkin = target.value;
        setPieceSkin(newSkin);
        clearPieceCache();
        renderShopIcons();
        if (this.game) {
          this.game._forceFullRender = true;
          UI.renderBoard(this.game);
        }

        if (this.app.battleChess3D && this.app.battleChess3D.pieceManager) {
          this.app.battleChess3D.pieceManager.setSkin(newSkin);
          this.app.battleChess3D.pieceManager.updateFromGameState(this.game);
        }
        localStorage.setItem('chess_skin', newSkin);
        if (skinSelectorMenu) skinSelectorMenu.value = newSkin;
      });
      if (localStorage.getItem('chess_skin')) {
        const savedSkin = localStorage.getItem('chess_skin')!;
        skinSelector.value = savedSkin;
        setPieceSkin(savedSkin);
      }
    }

    if (skinSelectorMenu) {
      const savedSkin = localStorage.getItem('chess_skin');
      if (savedSkin) skinSelectorMenu.value = savedSkin;
      skinSelectorMenu.addEventListener('change', () => {
        const display = document.getElementById('skin-selector') as HTMLSelectElement;
        if (display) {
          display.value = skinSelectorMenu.value;
          display.dispatchEvent(new Event('change'));
        }
      });
    }

    const soundToggle = document.getElementById('sound-toggle') as HTMLInputElement | null;
    const volumeSlider = document.getElementById('volume-slider') as HTMLInputElement | null;
    const volumeValue = document.getElementById('volume-value');

    if (soundToggle) {
      soundToggle.checked = soundManager.enabled;
      soundToggle.addEventListener('change', () => {
        soundManager.setEnabled(soundToggle.checked);
        if (volumeSlider) volumeSlider.disabled = !soundToggle.checked;
      });
    }

    if (volumeSlider && volumeValue) {
      volumeSlider.value = Math.round(soundManager.volume * 100).toString();
      volumeValue.textContent = volumeSlider.value + '%';
      volumeSlider.disabled = !soundManager.enabled;

      const handleVolumeInput = () => {
        const val = parseInt(volumeSlider.value);
        soundManager.setVolume(val);
        volumeValue.textContent = val + '%';
      };

      volumeSlider.addEventListener('input', debounce(handleVolumeInput, 50));
      volumeSlider.addEventListener('input', () => {
        volumeValue.textContent = volumeSlider.value + '%';
      });
    }

    const fullscreenBtn = document.getElementById('fullscreen-btn');
    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', () => {
        this.toggleFullscreen();
      });
      document.addEventListener('fullscreenchange', () => {
        this.updateFullscreenIcon();
      });
    }

    const mentorSelect = document.getElementById(
      'ki-mentor-level-select'
    ) as HTMLSelectElement | null;
    if (mentorSelect) {
      const savedLevel = localStorage.getItem('ki_mentor_level') || 'STANDARD';
      mentorSelect.value = savedLevel;
      if (this.game) {
        this.game.mentorLevel = savedLevel;
        this.game.kiMentorEnabled = savedLevel !== 'OFF';
      }

      mentorSelect.addEventListener('change', () => {
        const level = mentorSelect.value;
        if (this.game) {
          this.game.mentorLevel = level;
          this.game.kiMentorEnabled = level !== 'OFF';
        }
        localStorage.setItem('ki_mentor_level', level);

        let msg = t('toast.mentorDisabled');
        if (level === 'STANDARD') msg = t('toast.mentorStandard');
        else if (level === 'STRICT') msg = t('toast.mentorStrict');

        showToast(msg, level !== 'OFF' ? 'success' : 'neutral');
      });
    }

    // Auto-Hint after blunder (M3.3) — persisted, default off
    const autoHintBoxes = document.querySelectorAll<HTMLInputElement>('#auto-hint-blunder');
    if (autoHintBoxes.length > 0) {
      const savedAutoHint = localStorage.getItem('auto_hint_blunder') === 'true';
      const syncBoxes = (checked: boolean) => {
        autoHintBoxes.forEach(box => {
          box.checked = checked;
        });
      };
      syncBoxes(savedAutoHint);
      autoHintBoxes.forEach(box => {
        box.addEventListener('change', () => {
          const enabled = box.checked;
          localStorage.setItem('auto_hint_blunder', String(enabled));
          syncBoxes(enabled);
          showToast(
            enabled ? t('toast.autoHintEnabled') : t('toast.autoHintDisabled'),
            enabled ? 'success' : 'neutral'
          );
        });
      });
    }
  }

  private toggleFullscreen(): void {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(e => {
        console.warn('Fullscreen request failed:', e);
      });
    } else {
      document.exitFullscreen();
    }
  }

  private updateFullscreenIcon(): void {
    const btn = document.getElementById('fullscreen-btn');
    if (!btn) return;

    const isFullscreen = !!document.fullscreenElement;
    const svg = btn.querySelector('svg');
    if (svg) {
      if (isFullscreen) {
        svg.innerHTML = `
          <path d="M4 14h3a2 2 0 0 1 2 2v3"></path>
          <path d="M20 10v-3a2 2 0 0 0-2-2h-3"></path>
          <path d="M4 10V7a2 2 0 0 1 2-2h3"></path>
          <path d="M14 20h3a2 2 0 0 0 2-2v-3"></path>
        `;
      } else {
        svg.innerHTML = `
          <path d="M8 3H5a2 2 0 0 0-2 2v3"></path>
          <path d="M21 8V5a2 2 0 0 0-2-2h-3"></path>
          <path d="M3 16v3a2 2 0 0 0 2 2h3"></path>
          <path d="M16 21h3a2 2 0 0 0 2-2v-3"></path>
        `;
      }
    }
    btn.classList.toggle('active-fullscreen', isFullscreen);
  }

  private updateResumeButton(): void {
    const resumeBtn = document.getElementById('resume-game-btn');
    if (resumeBtn) {
      if (this.game && (!this.game.phase || !this.game.phase.startsWith('SETUP'))) {
        resumeBtn.classList.remove('hidden');
      } else {
        resumeBtn.classList.add('hidden');
      }
    }
  }
}
