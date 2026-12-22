import { isAiTurn } from '../playerSide.js';
import { logger } from '../logger.js';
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
        hasMoved: true,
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
  while (game.positionHistory.length > (move.positionHistoryLength ?? 0)) {
    game.positionHistory.pop();
  }

  game.turn = game.turn === 'white' ? 'black' : 'white';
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
        move.piece && move.piece?.color === 'white'
          ? t('piece.colorWhite')
          : t('piece.colorBlack'),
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
  if (game.analysisMode && game.continuousAnalysis && game.gameController) {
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

/**
 * Saves the current game state to local storage
 * @param {Game} game - The game instance
 */
export function saveGame(game: Game): void {
  const gameState = {
    board: game.board,
    phase: game.phase,
    turn: game.turn,
    points: game.points,
    selectedShopPiece: game.selectedShopPiece,
    whiteCorridor: game.whiteCorridor,
    blackCorridor: game.blackCorridor,
    isAI: game.isAI,
    playerColor: game.playerColor,
    difficulty: game.difficulty,
    moveHistory: game.moveHistory,
    halfMoveClock: game.halfMoveClock,
    positionHistory: game.positionHistory,
    capturedPieces: game.capturedPieces,
    drawOffered: game.drawOffered,
    drawOfferedBy: game.drawOfferedBy,
    winner: game.winner,
  };
  localStorage.setItem('schach9x9_save_autosave', JSON.stringify(gameState));
  game.log(t('log.gameSaved'));
}

/**
 * Loads a saved game state from local storage
 * @param {Game} game - The game instance
 * @returns {boolean} True if loaded successfully
 */
export function loadGame(game: Game): boolean {
  const savedData = localStorage.getItem('schach9x9_save_autosave');
  if (!savedData) {
    game.log(t('log.noSavedGame'));
    return false;
  }

  try {
    const state = JSON.parse(savedData);

    game.board = state.board;
    game.phase = state.phase;
    game.turn = state.turn;
    game.points = state.points;
    game.selectedShopPiece = state.selectedShopPiece;
    game.whiteCorridor = state.whiteCorridor;
    game.blackCorridor = state.blackCorridor;
    game.isAI = state.isAI;
    game.playerColor = state.playerColor ?? 'white';
    game.difficulty = state.difficulty;
    game.moveHistory = state.moveHistory;
    game.halfMoveClock = state.halfMoveClock;
    game.positionHistory = state.positionHistory;
    game.capturedPieces = state.capturedPieces || { white: [], black: [] };

    // Wie in `gameController`: der Schalter heißt `#ai-opponent-toggle`, die
    // alte ID `#ai-toggle` gab es nie.
    const aiToggle = document.getElementById('ai-opponent-toggle') as HTMLInputElement;
    if (aiToggle) aiToggle.checked = game.isAI;
    const diffSelects = document.querySelectorAll<HTMLSelectElement>('#difficulty-select');
    diffSelects.forEach(select => {
      select.value = game.difficulty;
    });

    UI.renderBoard(game);
    UI.updateStatus(game);
    UI.updateShopUI(game);
    UI.updateMoveHistoryUI(game);
    UI.updateCapturedUI(game);

    game.drawOffered = state.drawOffered || false;
    game.drawOfferedBy = state.drawOfferedBy || null;
    game.winner = state.winner ?? null;
    const drawOverlay = document.getElementById('draw-offer-overlay');
    if (drawOverlay) {
      if (game.drawOffered) {
        const message = document.getElementById('draw-offer-message');
        const offeringColor = t(
          game.drawOfferedBy === 'white' ? 'piece.colorWhite' : 'piece.colorBlack'
        );
        if (message)
          message.textContent = t('draw.offerMessage', { color: offeringColor });
        drawOverlay.classList.remove('hidden');
      } else {
        drawOverlay.classList.add('hidden');
      }
    }

    if (
      game.phase === (PHASES.SETUP_WHITE_PIECES as Phase) ||
      game.phase === (PHASES.SETUP_BLACK_PIECES as Phase)
    ) {
      UI.showShop(game, true);
    } else {
      UI.showShop(game, false);
    }

    if (game.phase === PHASES.PLAY) {
      // `#move-history-panel`/`#captured-pieces-panel` existierten nie — die
      // Historie liegt im Info-Overlay, die geschlagenen Figuren in
      // `#captured-white`/`#captured-black`.
      if (game.updateBestMoves) game.updateBestMoves();
    }

    game.log(t('log.gameLoaded'));
    return true;
  } catch (e) {
    logger.context('GameStateManager').error('Fehler beim Laden:', e);
    game.log(t('log.loadFailed'));
    return false;
  }
}
