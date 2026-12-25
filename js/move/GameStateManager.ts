import { isAiTurn } from '../playerSide.js';
import { PHASES } from '../gameEngine.js';
import type { Phase } from '../config.js';
import * as UI from '../ui.js';
import type { Game, PieceWithMoved, MoveHistoryEntry, Piece } from '../gameEngine.js';
import type { MoveController } from '../moveController.js';
import { t } from '../i18n.js';

/**
 * Undoes the last move
 * @param {Game} game - The game instance
 * @param {MoveController} moveController - The move controller instance
 */
export function undoMove(game: Game, moveController: MoveController): void {
  if (
    game.moveHistory.length === 0 ||
    (game.phase !== (PHASES.PLAY as Phase) &&
      game.phase !== (PHASES.ANALYSIS as Phase) &&
      game.phase !== (PHASES.GAME_OVER as Phase))
  ) {
    return;
  }

  const move = game.moveHistory.pop()!;
  moveController.redoStack.push(move);

  const piece = game.board[move.to.r][move.to.c] as PieceWithMoved;
  if (!piece) return;

  // Restore the piece to its original position
  game.board[move.from.r][move.from.c] = piece;
  game.board[move.to.r][move.to.c] = move.captured
    ? ({
        type: move.captured.type,
        color: move.captured.color,
        // Stände vor v2.10.1 kennen den Wert nicht.
        hasMoved: move.captured.hasMoved ?? true,
      } as PieceWithMoved)
    : null;

  // Restore piece properties (hasMoved and type)
  if (move.piece?.hasMoved !== undefined) {
    piece.hasMoved = move.piece.hasMoved;
  }
  if (move.piece) {
    piece.type = move.piece.type;
  }

  if (move.specialMove) {
    const sm = move.specialMove;
    if (sm.type === 'castling') {
      // Undo rook movement
      const rook = game.board[sm.rookTo!.r][sm.rookTo!.c] as PieceWithMoved;
      if (rook) {
        game.board[sm.rookFrom!.r][sm.rookFrom!.c] = rook;
        game.board[sm.rookTo!.r][sm.rookTo!.c] = null;
        rook.hasMoved = sm.rookHadMoved ?? false;
        if (sm.rookType) {
          rook.type = sm.rookType as Piece['type'];
        }
      }
    } else if (sm.type === 'enPassant') {
      game.board[sm.capturedPawnPos!.r][sm.capturedPawnPos!.c] = {
        type: 'p',
        color: sm.capturedPawn!.color as Piece['color'],
        hasMoved: true,
      };
    }
  }

  // Handle captured pieces restoration
  if (move.captured) {
    const capturerColor = move.piece!.color;
    game.capturedPieces[capturerColor].pop();
    UI.updateCapturedUI(game);
  } else if (move.specialMove && move.specialMove.type === 'enPassant') {
    const capturerColor = move.piece!.color;
    game.capturedPieces[capturerColor].pop();
    UI.updateCapturedUI(game);
  }

  game.halfMoveClock = move.halfMoveClock || 0;
  // Ältere Stände haben keine Länge gespeichert: Jeder Zug fügt eine Stellung hinzu.
  game.positionHistory.length = Math.min(
    game.positionHistory.length,
    move.positionHistoryLength ?? Math.max(0, game.positionHistory.length - 1)
  );
  game.lastMove = move.previousLastMove ?? null;

  // Nicht einfach wechseln: Nach einem Remis durch zu wenig Material blieb die Seite stehen.
  game.turn = move.piece?.color ?? (game.turn === 'white' ? 'black' : 'white');
  game.stats.totalMoves--;
  UI.updateStatus(game);
  UI.updateMoveHistoryUI(game);
  UI.updateStatistics(game);

  if (game.moveHistory.length > 0) {
    const lastMove = game.moveHistory[game.moveHistory.length - 1];
    game.lastMoveHighlight = { from: lastMove.from, to: lastMove.to };
  } else {
    game.lastMoveHighlight = null;
  }

  game.selectedSquare = null;
  game.validMoves = null;

  UI.renderBoard(game);
  UI.updateMoveHistoryUI(game);
  UI.updateStatus(game);
  game.log(
    t('log.undoMove', {
      color:
        move.piece && move.piece?.color === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
    })
  );

  // If we undid a move that caused game over, reset phase to PLAY
  if (game.phase === PHASES.GAME_OVER) {
    game.phase = PHASES.PLAY as Phase;
    // Hide game over overlay
    const overlay = document.getElementById('game-over-overlay');
    if (overlay) overlay.classList.add('hidden');
  }

  // Update 3D board if active
  const battle3D = window.battleChess3D;
  if (battle3D && battle3D.enabled) {
    battle3D.updateFromGameState(game);
  }

  if (game.updateBestMoves) game.updateBestMoves();

  // Trigger analysis update if in analysis mode
  if (game.analysisMode && game.gameController) {
    // requestPositionAnalysis is a dynamic method set by applyDelegates()
    if (game.gameController.requestPositionAnalysis) {
      game.gameController.requestPositionAnalysis();
    }
  }

  moveController.updateUndoRedoButtons();

  // If playing against AI and we undid to AI's turn, undo again to get back to Player's turn
  if (isAiTurn(game) && game.moveHistory.length > 0) {
    undoMove(game, moveController);
  }
}

/**
 * Reconstructs the board state at a specific move index for replay
 * @param {Game} game - The game instance
 * @param {number} moveIndex - The index in moveHistory
 */
export function reconstructBoardAtMove(game: Game, moveIndex: number): void {
  if (game.savedGameState) {
    game.board = JSON.parse(JSON.stringify(game.savedGameState.board));
    for (let i = game.moveHistory.length - 1; i > moveIndex; i--) {
      const move = game.moveHistory[i];
      undoMoveForReplay(game, move);
    }
  }

  if (moveIndex >= 0) {
    const move = game.moveHistory[moveIndex];
    game.lastMoveHighlight = {
      from: move.from,
      to: move.to,
    };
  } else {
    game.lastMoveHighlight = null;
  }
}

/**
 * Specific undo for replay mode (doesn't affect history or UI as much)
 * @param {Game} game - The game instance
 * @param {MoveHistoryEntry} move - The move to undo
 */
export function undoMoveForReplay(game: Game, move: MoveHistoryEntry): void {
  const piece = game.board[move.to.r][move.to.c] as PieceWithMoved;
  if (!piece) return;

  game.board[move.from.r][move.from.c] = piece;
  game.board[move.to.r][move.to.c] = move.captured
    ? ({
        type: move.captured.type,
        color: move.captured.color,
        hasMoved: true,
      } as PieceWithMoved)
    : null;

  if (move.piece && move.piece?.hasMoved !== undefined) {
    piece.hasMoved = move.piece?.hasMoved;
  }

  if (move.specialMove) {
    const sm = move.specialMove;
    if (sm.type === 'castling') {
      const rookFrom = sm.rookFrom!;
      const rookTo = sm.rookTo!;
      const rook = game.board[rookTo.r][rookTo.c] as PieceWithMoved;
      if (rook) {
        game.board[rookFrom.r][rookFrom.c] = rook;
        game.board[rookTo.r][rookTo.c] = null;
        rook.hasMoved = false;
      }
    } else if (sm.type === 'enPassant') {
      const capturedPos = sm.capturedPawnPos!;
      game.board[capturedPos.r][capturedPos.c] = {
        type: 'p',
        color: sm.capturedPawn!.color as Piece['color'],
        hasMoved: true,
      };
    } else if (sm.type === 'promotion') {
      piece.type = 'p';
    }
  }
}
