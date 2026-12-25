import { isBoardFlipped, playerColorOf } from '../playerSide.js';
/**
 * Handles global keyboard shortcuts for the game.
 * Maps key combinations to game actions.
 * @module KeyboardManager
 */
import { showToast, closeModal, renderBoard, updateStatus } from '../ui.js';
import { t } from '../i18n.js';
import type { App } from '../App.js';
import type { Game, Piece } from '../gameEngine.js';
import { afterDom } from '../domTimer.js';

export class KeyboardManager {
  private app: App;
  private boundHandleKeyDown: (_event: KeyboardEvent) => Promise<void>;
  private pendingFile: string | null = null;
  private pendingFileTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(app: App) {
    this.app = app;
    this.boundHandleKeyDown = this.handleKeyDown.bind(this);
    this.init();
  }

  init(): void {
    window.addEventListener('keydown', this.boundHandleKeyDown);
  }

  dispose(): void {
    window.removeEventListener('keydown', this.boundHandleKeyDown);
  }

  async handleKeyDown(event: KeyboardEvent): Promise<void> {
    const g: Game = this.app.game as unknown as Game;
    if (!this.app.gameController || !g) return;

    // Ignore input fields
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) {
      return;
    }

    const key = event.key.toLowerCase();
    const ctrl = event.ctrlKey || event.metaKey;
    const shift = event.shiftKey;

    // Field selection by typing: Shift + letter (a-i) then number (1-9).
    // E.g. Shift+E then 4 selects e4. Avoids clashing with single-key shortcuts.
    const files = 'abcdefghi';
    if (shift && files.includes(key) && key.length === 1) {
      event.preventDefault();
      this.pendingFile = key;
      if (this.pendingFileTimer) clearTimeout(this.pendingFileTimer);
      this.pendingFileTimer = afterDom(() => {
        this.pendingFile = null;
        this.pendingFileTimer = null;
      }, 2000);
      showToast(t('toast.field', { key: key.toUpperCase() }), 'info');
      return;
    }
    if (this.pendingFile && /^[1-9]$/.test(key)) {
      event.preventDefault();
      const col = files.indexOf(this.pendingFile);
      const rank = parseInt(key, 10);
      const row = 9 - rank; // rank 1 -> row 8, rank 9 -> row 0
      const piece = g.board[row]?.[col];
      g.selectedSquare = { r: row, c: col };
      g.validMoves = piece ? (g.getValidMoves(row, col, piece) ?? []) : [];
      const game = this.app.game;
      if (game) renderBoard(game);
      if (g.selectedSquare) {
        showToast(
          t('toast.fieldSelected', {
            square: `${this.pendingFile.toUpperCase()}${key}`,
          }),
          'info'
        );
      }
      if (this.pendingFileTimer) clearTimeout(this.pendingFileTimer);
      this.pendingFile = null;
      this.pendingFileTimer = null;
      return;
    }
    // Any other key cancels a pending file selection.
    if (this.pendingFile) {
      if (this.pendingFileTimer) clearTimeout(this.pendingFileTimer);
      this.pendingFile = null;
      this.pendingFileTimer = null;
    }

    // Undo: Ctrl+Z or 'u'
    if ((ctrl && key === 'z' && !shift) || key === 'u') {
      event.preventDefault();
      this.app.gameController.undoMove();
      showToast(t('toast.undo'), 'info');
      return;
    }

    // Redo: Ctrl+Y, Ctrl+Shift+Z, or 'r'
    if ((ctrl && key === 'y') || (ctrl && shift && key === 'z') || key === 'r') {
      event.preventDefault();
      this.app.gameController.redoMove();
      showToast(t('toast.redo'), 'info');
      return;
    }

    // Hint: 'h'
    if (key === 'h') {
      event.preventDefault();
      // Wie der Knopf „Tipps“, samt Prüfung, ob man am Zug ist.
      if (this.app.gameController?.requestHint) {
        await this.app.gameController.requestHint();
      } else if (this.app.tutorController) {
        await this.app.tutorController.showHint();
      }
      return;
    }

    // Threats: 't'
    if (key === 't') {
      event.preventDefault();
      if (g.analysisManager) {
        const active = g.analysisManager.toggleThreats();
        showToast(active ? t('toast.threatsOn') : t('toast.threatsOff'), 'info');
        const btn = document.getElementById('threats-btn');
        if (btn) btn.classList.toggle('active', active);
      }
      return;
    }

    // Opportunities: 'o'
    if (key === 'o') {
      event.preventDefault();
      if (g.analysisManager) {
        const active = g.analysisManager.toggleOpportunities();
        showToast(active ? t('toast.opportunitiesOn') : t('toast.opportunitiesOff'), 'info');
        const btn = document.getElementById('opportunities-btn');
        if (btn) btn.classList.toggle('active', active);
      }
      return;
    }

    // Best Move: 'b'
    if (key === 'b') {
      event.preventDefault();
      if (g.analysisManager) {
        const active = g.analysisManager.toggleBestMove();
        showToast(active ? t('toast.bestMoveOn') : t('toast.bestMoveOff'), 'info');
        const btn = document.getElementById('best-move-btn');
        if (btn) btn.classList.toggle('active', active);
      }
      return;
    }

    // Arrow-key navigation: move the selection on the board.
    if (key === 'arrowup' || key === 'arrowdown' || key === 'arrowleft' || key === 'arrowright') {
      event.preventDefault();
      const size = (g as { boardSize?: number }).boardSize || 9;
      let r = g.selectedSquare ? g.selectedSquare.r : Math.floor(size / 2);
      let c = g.selectedSquare ? g.selectedSquare.c : Math.floor(size / 2);
      const step = isBoardFlipped(g) ? -1 : 1;
      if (key === 'arrowup') r -= step;
      if (key === 'arrowdown') r += step;
      if (key === 'arrowleft') c -= step;
      if (key === 'arrowright') c += step;
      r = Math.max(0, Math.min(size - 1, r));
      c = Math.max(0, Math.min(size - 1, c));
      const piece = g.board?.[r]?.[c];
      g.selectedSquare = { r, c };
      g.validMoves = piece ? (g.getValidMoves(r, c, piece as Piece) ?? []) : [];
      const game = this.app.game;
      if (game) renderBoard(game);
      // Move DOM focus to the selected cell for keyboard/screen-reader users.
      const cell = document.querySelector(
        `.cell[data-r="${r}"][data-c="${c}"]`
      ) as HTMLElement | null;
      if (cell) cell.focus();
      return;
    }

    // Enter/Space: confirm selection (click the selected cell).
    if (key === 'enter' || key === ' ') {
      event.preventDefault();
      if (g.selectedSquare) {
        const gc = this.app.gameController as {
          handleCellClick?: (_r: number, _c: number) => void;
        } | null;
        if (gc?.handleCellClick) {
          gc.handleCellClick(g.selectedSquare.r, g.selectedSquare.c);
        }
      }
      return;
    }

    // Save: 's'
    if (key === 's') {
      event.preventDefault();
      if (this.app.gameController.saveGame) {
        this.app.gameController.saveGame();
      }
      return;
    }

    // Fullscreen: 'f'
    if (key === 'f') {
      event.preventDefault();
      if (this.app.toggleFullscreen) {
        this.app.toggleFullscreen();
      }
      return;
    }

    // Emergency Recovery: Ctrl+Shift+F12
    if (ctrl && shift && key === 'f12') {
      event.preventDefault();
      this.performEmergencyRecovery();
      showToast(t('toast.emergencyRecovery'), 'warning');
      return;
    }

    // Escape: Cancel selection / Close modals
    if (key === 'escape') {
      event.preventDefault();
      if (this.pendingFileTimer) clearTimeout(this.pendingFileTimer);
      this.pendingFile = null;
      this.pendingFileTimer = null;

      closeModal();

      if (g.selectedSquare) {
        const gc = this.app.gameController as { resetSelection?: () => void } | null;
        if (gc?.resetSelection) {
          gc.resetSelection();
        } else {
          g.selectedSquare = null;
          g.validMoves = [];
          const game = this.app.game;
          if (game) {
            renderBoard(game);
          }
        }
      }
      return;
    }
  }

  /**
   * Emergency recovery function to unstick frozen games.
   */
  performEmergencyRecovery(): void {
    const g: Game = this.app.game as unknown as Game;
    if (!g) return;

    const previousTurn = g.turn;
    g.turn = playerColorOf(g);
    g.isAnimating = false;
    g.activeMove = null;

    const spinner = document.getElementById('spinner-overlay');
    if (spinner) spinner.classList.add('hidden');

    g.selectedSquare = null;
    g.validMoves = null;
    g._forceFullRender = true;

    console.warn(
      `[RECOVERY] Previous turn: ${previousTurn}, isAnimating was reset, spinner hidden`
    );

    renderBoard(g);
    updateStatus(g);
  }
}
