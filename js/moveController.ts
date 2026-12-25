import { isMoveRunning } from './move/moveLock.js';
import { aiColorOf, isAiTurn, onlyAiHasMoved, playerColorOf } from './playerSide.js';
import {
  PHASES,
  PIECE_VALUES,
  type Player,
  type Game,
  type Piece,
  type MoveHistoryEntry,
  type Square,
  type PieceWithMoved,
} from './gameEngine.js';
import { campaignManager } from './campaign/CampaignManager.js';
import {
  checkDraw,
  isInsufficientMaterial,
  getBoardHash,
  calculateMaterialAdvantage,
} from './move/MoveValidator.js';
import {
  executeMove as executeMoveFromExecutor,
  finishMove as finishMoveFromExecutor,
} from './move/MoveExecutor.js';
import {
  undoMove as undoMoveFromManager,
  reconstructBoardAtMove as reconstructBoardAtMoveFromManager,
  undoMoveForReplay as undoMoveForReplayFromManager,
} from './move/GameStateManager.js';
import * as UI from './ui.js';
import { animateMove as animateMoveFromBoardRenderer } from './ui/BoardRenderer.js';
import { t } from './i18n.js';

/**
 * Orchestrator for move-related logic, delegating to specialized sub-modules.
 * Maintains backward compatibility with the original MoveController API.
 */
export class MoveController {
  public game: Game;
  public redoStack: MoveHistoryEntry[];
  private checkingMove = false;
  /** „Rückgängig“ kam, während der Zug noch lief. */
  public undoRequested = false;
  // Dynamic delegate methods set by App.applyDelegates()
  public autoSave?: (_show: boolean) => void;

  constructor(game: Game) {
    this.game = game;
    this.redoStack = [];
  }

  public async handlePlayClick(r: number, c: number): Promise<void> {
    // Der Tutor prüft gerade einen Zug: Ein zweiter Klick würde ihn doppelt ausführen.
    if (this.checkingMove) return;

    const clickedPiece = this.game.board[r][c];
    const isCurrentPlayersPiece = clickedPiece && clickedPiece.color === this.game.turn;
    if (isCurrentPlayersPiece) {
      this.game.selectedSquare = { r, c };
      this.game.validMoves = this.game.getValidMoves(r, c, clickedPiece);
      UI.renderBoard(this.game);
      return;
    }

    // 2. If we have a selected piece belonging to us, check if we want to move/capture
    const selectedPiece = this.game.selectedSquare
      ? this.game.board[this.game.selectedSquare.r][this.game.selectedSquare.c]
      : null;
    const isSelectedMine = selectedPiece && selectedPiece.color === this.game.turn;

    if (isSelectedMine && this.game.validMoves) {
      const move = this.game.validMoves.find((m: Square) => m.r === r && m.c === c);

      if (move) {
        const from: Square = { r: this.game.selectedSquare!.r, c: this.game.selectedSquare!.c };

        let stillValid = () => true;
        const finalizeMove = async () => {
          if (stillValid()) await this.executeMove(from, move);
        };

        // 🎯 KI-Mentor (Coach) - Proaktive Warnung vor Fehlern
        if (this.game.kiMentorEnabled && this.game.tutorController?.analyzePlayerMovePreExecution) {
          let analysis: Awaited<
            ReturnType<typeof this.game.tutorController.analyzePlayerMovePreExecution>
          >;
          const { moveHistory } = this.game;
          const ply = moveHistory.length;
          this.checkingMove = true;
          try {
            analysis = await this.game.tutorController.analyzePlayerMovePreExecution({
              from,
              to: move,
            });
          } finally {
            this.checkingMove = false;
          }
          // Inzwischen zurückgenommen, geladen oder schon gezogen: Dann gilt der Zug nicht mehr.
          stillValid = () => this.game.moveHistory === moveHistory && moveHistory.length === ply;
          if (!stillValid()) return;
          if (analysis && this.game.tutorController.showBlunderWarning) {
            this.game.tutorController.showBlunderWarning(analysis, finalizeMove);
            return;
          }
        }

        await finalizeMove();
        return;
      }

      // Invalid destination for the selected piece — clear visual feedback
      const from = this.game.selectedSquare!;
      if (typeof UI.showInvalidMoveFeedback === 'function') {
        UI.showInvalidMoveFeedback({ r, c }, from);
      }

      // Empty square: deselect (classic chess UI) after the flash
      if (!clickedPiece) {
        this.game.selectedSquare = null;
        this.game.validMoves = null;
        UI.renderBoard(this.game);
        return;
      }
      // Enemy piece: fall through to show its threats, with invalid flash already shown
    }

    // 3. If clicking an enemy piece (and not capturing it), select it to show threats
    if (clickedPiece) {
      this.game.selectedSquare = { r, c };
      this.game.validMoves = this.game.getValidMoves(r, c, clickedPiece);
      UI.renderBoard(this.game);
      return;
    }

    // 4. Otherwise deselect
    this.game.selectedSquare = null;
    this.game.validMoves = null;
    UI.renderBoard(this.game);
  }

  /**
   * Executes a move on the board
   * @param {Object} from Source square {r, c}
   * @param {Object} to Destination square {r, c}
   * @param {boolean} isUndoRedo Whether this move is from an undo/redo operation
   */
  public async executeMove(
    from: Square,
    to: Square,
    isUndoRedo: boolean = false,
    promotionType?: string
  ): Promise<void> {
    if (this.game.ownMistakePractice) return this.game.ownMistakePractice.tryMove(from, to);
    // Ein Tipp aus dem offenen Fenster darf nicht ziehen, während der Computer dran ist.
    const mover = this.game.board[from.r]?.[from.c];
    if (mover && mover.color !== this.game.turn) return;
    return executeMoveFromExecutor(this.game, this, from, to, isUndoRedo, promotionType);
  }

  /**
   * Finalizes the move, switches turns, and checks for game over
   */
  public finishMove(): void {
    return finishMoveFromExecutor(this.game);
  }

  /**
   * Undoes the last move
   */
  public undoMove(): void {
    if (this.game.isAnimating || isMoveRunning(this.game)) {
      this.undoRequested = true;
      return;
    }
    if (onlyAiHasMoved(this.game)) return;
    return undoMoveFromManager(this.game, this);
  }

  /** Holt ein „Rückgängig“ nach, sobald der laufende Zug fertig ist. */
  public runRequestedUndo(): void {
    if (!this.undoRequested) return;
    this.undoRequested = false;
    this.undoMove();
  }

  /**
   * Redoes the last undone move
   */
  public async redoMove(): Promise<void> {
    // Läuft schon eins (Doppelklick): Sonst käme die Antwort vor dem Zug.
    if (this.game.replayingReply || isMoveRunning(this.game)) return;
    const move = this.popRedo();
    if (!move) return;

    // Gegenstück zu undoMove(): Das nimmt gegen die KI Zug und Antwort zurück.
    const reply = this.redoStack[this.redoStack.length - 1];
    this.game.replayingReply =
      this.game.isAI &&
      move.piece?.color === playerColorOf(this.game) &&
      reply?.piece?.color === aiColorOf(this.game);
    try {
      await this.replay(move);
      if (this.game.replayingReply && isAiTurn(this.game)) {
        const next = this.popRedo();
        if (next) await this.replay(next);
      }
    } finally {
      this.game.replayingReply = false;
    }
    this.updateUndoRedoButtons();
  }

  private popRedo(): MoveHistoryEntry | undefined {
    if (this.game.phase !== PHASES.PLAY && this.game.phase !== PHASES.ANALYSIS) return undefined;
    return this.redoStack.pop();
  }

  private async replay(move: MoveHistoryEntry): Promise<void> {
    this.game.selectedSquare = move.from;
    const piece = this.game.board[move.from.r][move.from.c];
    if (piece) {
      this.game.validMoves = this.game.getValidMoves(move.from.r, move.from.c, piece);
    }
    // Mit der damals gewählten Figur, sonst fragte der Dialog erneut.
    await this.executeMove(move.from, move.to, true, move.promotion ?? undefined);
  }

  /**
   * Shows the promotion UI
   */
  public showPromotionUI(r: number, c: number, color: string, moveRecord: MoveHistoryEntry): void {
    UI.showPromotionUI(this.game, r, c, color as Player, moveRecord, () => this.finishMove());
  }

  /**
   * Animates a move
   */
  public async animateMove(from: Square, to: Square, piece: PieceWithMoved | null): Promise<void> {
    // BoardRenderer.animateMove expects Piece, but PieceWithMoved extends Piece.
    // The null case is handled by the caller — this cast is safe.
    await animateMoveFromBoardRenderer(this.game, from, to, piece as Piece);
  }

  /**
   * Updates the UI buttons for undo and redo
   */
  public updateUndoRedoButtons(): void {
    const undoBtn = document.getElementById('undo-btn') as HTMLButtonElement;
    const redoBtn = document.getElementById('redo-btn') as HTMLButtonElement;

    if (undoBtn) {
      const count = this.game.moveHistory.length;
      const canUndo =
        count > 0 &&
        !onlyAiHasMoved(this.game) &&
        (this.game.phase === PHASES.PLAY || this.game.phase === PHASES.ANALYSIS);
      undoBtn.disabled = !canUndo;
      const label = undoBtn.querySelector?.('.action-label');
      if (label) {
        label.textContent = count > 0 ? t('action.undoCount', { count }) : t('action.undoPlain');
      } else {
        undoBtn.textContent =
          count > 0 ? `⏮ ${t('action.undoCount', { count })}` : `⏮ ${t('action.undoPlain')}`;
      }
    }

    if (redoBtn) {
      const canRedo =
        this.redoStack.length > 0 &&
        (this.game.phase === PHASES.PLAY || this.game.phase === PHASES.ANALYSIS);
      redoBtn.disabled = !canRedo;
      // Wie beim Rückgängig-Button den Label-Knoten ersetzen, nicht
      // `textContent` auf dem Button: das würde das `<span class="action-label">`
      // samt `data-i18n`-Attribut löschen.
      const label = redoBtn.querySelector?.('.action-label');
      if (label) {
        label.textContent =
          this.redoStack.length > 0
            ? t('action.redoCount', { count: this.redoStack.length })
            : t('action.redoPlain');
      } else {
        redoBtn.textContent =
          this.redoStack.length > 0
            ? `⏭ ${t('action.redoCount', { count: this.redoStack.length })}`
            : `⏭ ${t('action.redoPlain')}`;
      }
    }
  }

  /**
   * Checks for a draw
   */
  public checkDraw(): boolean {
    return checkDraw(this.game);
  }

  /**
   * Checks for insufficient material
   */
  public isInsufficientMaterial(): boolean {
    return isInsufficientMaterial(this.game);
  }

  /**
   * Gets a hash of the current board state
   */
  public getBoardHash(): string {
    return getBoardHash(this.game);
  }

  /**
   * Calculates the current material advantage
   */
  public calculateMaterialAdvantage(color?: Player): number {
    return calculateMaterialAdvantage(this.game, color);
  }

  /**
   * Returns the material value of a piece
   */
  public getMaterialValue(piece: PieceWithMoved | null): number {
    if (!piece) return 0;
    let baseValue = PIECE_VALUES[piece.type] || 0;

    // RPG Bonus in Campaign
    if (this.game.mode === 'campaign' && piece.color === this.game.playerColor) {
      const xp = campaignManager.getUnitXp(piece.type);
      if (xp.level > 1) {
        // +10% value per level above 1
        baseValue *= 1 + (xp.level - 1) * 0.1;
      }

      // Champion bonus
      const championType = campaignManager.getChampion();
      if (championType === piece.type) {
        baseValue += 0.5; // Flat hero bonus
      }
    }

    return baseValue;
  }

  public reconstructBoardAtMove(moveIndex: number): void {
    return reconstructBoardAtMoveFromManager(this.game, moveIndex);
  }

  public undoMoveForReplay(move: MoveHistoryEntry): void {
    return undoMoveForReplayFromManager(this.game, move);
  }

  /**
   * Sets the visual theme
   */
  public setTheme(themeName: string): void {
    this.game.currentTheme = themeName;
    this.applyTheme(themeName);
    localStorage.setItem('chess_theme', themeName);
  }

  public applyTheme(themeName: string): void {
    document.body.setAttribute('data-theme', themeName);
  }
}
