import { timesSeen } from './repetition.js';
import { PHASES, PIECE_VALUES } from '../gameEngine.js';
import * as UI from '../ui.js';
import type { Game } from '../gameEngine.js';
import type { Player } from '../types/core.js';
import { campaignManager } from '../campaign/CampaignManager.js';
import { t } from '../i18n.js';

/**
 * Rule-draws already painted the overlay. Hand the result to the same
 * end-of-game path as mate and stalemate. A controller that only knows
 * saveGameToStatistics still gets the stat line.
 */
function recordDraw(game: Game): void {
  const controller = game.gameController as
    | {
        handleGameEnd?: (_result: 'win' | 'draw', _winner: Player | null) => void;
        saveGameToStatistics?: (_result: string, _winner: string | null) => void;
      }
    | undefined;
  if (!controller) return;
  if (typeof controller.handleGameEnd === 'function') {
    controller.handleGameEnd('draw', null);
    return;
  }
  controller.saveGameToStatistics?.('draw', null);
}

/**
 * Checks if the game is a draw based on various rules
 * @param {Game} game - The game instance
 * @param {MoveController} moveController - The move controller instance (for hash access if needed)
 * @returns {boolean} True if the game is a draw
 */
export function checkDraw(game: Game): boolean {
  if (game.halfMoveClock >= 100) {
    game.phase = PHASES.GAME_OVER as unknown as (typeof PHASES)[keyof typeof PHASES];
    game.winner = 'draw';
    UI.renderBoard(game);
    UI.updateStatus(game);
    game.log(t('log.draw50'));
    const overlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = t('game.endDraw50');
    if (overlay) overlay.classList.remove('hidden');

    recordDraw(game);
    return true;
  }

  const currentHash = getBoardHash(game);
  // Der letzte Eintrag ist die Stellung selbst.
  if (timesSeen(game.positionHistory.slice(0, -1), currentHash) >= 2) {
    game.phase = PHASES.GAME_OVER as unknown as (typeof PHASES)[keyof typeof PHASES];
    game.winner = 'draw';
    UI.renderBoard(game);
    UI.updateStatus(game);
    game.log(t('log.drawRepetition'));
    const overlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = t('game.endDrawRepetition');
    if (overlay) overlay.classList.remove('hidden');

    recordDraw(game);
    return true;
  }

  if (isInsufficientMaterial(game)) {
    game.phase = PHASES.GAME_OVER as unknown as (typeof PHASES)[keyof typeof PHASES];
    game.winner = 'draw';
    UI.renderBoard(game);
    UI.updateStatus(game);
    game.log(t('log.drawMaterial'));
    const overlay = document.getElementById('game-over-overlay');
    const winnerText = document.getElementById('winner-text');
    if (winnerText) winnerText.textContent = t('game.endDrawMaterial');
    if (overlay) overlay.classList.remove('hidden');

    recordDraw(game);
    return true;
  }

  return false;
}

/**
 * Checks if there is insufficient material to continue the game
 * @param {Object} game - The game instance
 * @returns {boolean} True if material is insufficient
 */
export function isInsufficientMaterial(game: Game): boolean {
  const pieces = [];
  const size = game.boardSize;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (game.board[r][c]) {
        pieces.push(game.board[r][c]);
      }
    }
  }

  const whitePieces = pieces.filter(p => p && p.color === 'white');
  const blackPieces = pieces.filter(p => p && p.color === 'black');
  const whiteNonKings = whitePieces.filter(p => p && p.type !== 'k');
  const blackNonKings = blackPieces.filter(p => p && p.type !== 'k');

  if (pieces.length === 2) return true;

  if (pieces.length === 3) {
    const nonKings = pieces.filter(p => p && p.type !== 'k');
    if (nonKings.length === 1 && (nonKings[0]!.type === 'n' || nonKings[0]!.type === 'b')) {
      return true;
    }
  }

  if (pieces.length === 4) {
    if (whiteNonKings.length === 2 && blackNonKings.length === 0) {
      if (whiteNonKings.every(p => p && p.type === 'n')) return true;
    }
    if (blackNonKings.length === 2 && whiteNonKings.length === 0) {
      if (blackNonKings.every(p => p && p.type === 'n')) return true;
    }
  }

  if (
    pieces.length === 4 &&
    whiteNonKings.length === 1 &&
    blackNonKings.length === 1 &&
    whiteNonKings[0]!.type === 'b' &&
    blackNonKings[0]!.type === 'b'
  ) {
    let whiteBishopSquare = null;
    let blackBishopSquare = null;

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const piece = game.board[r][c];
        if (piece && piece.type === 'b') {
          if (piece.color === 'white') whiteBishopSquare = { r, c };
          else blackBishopSquare = { r, c };
        }
      }
    }

    if (whiteBishopSquare && blackBishopSquare) {
      const whiteSquareColor = (whiteBishopSquare.r + whiteBishopSquare.c) % 2;
      const blackSquareColor = (blackBishopSquare.r + blackBishopSquare.c) % 2;
      if (whiteSquareColor === blackSquareColor) return true;
    }
  }

  const allNonKings = pieces.filter(p => p && p.type !== 'k');
  if (allNonKings.length > 0 && allNonKings.every(p => p && p.type === 'b')) {
    const bishopSquareColors = new Set();
    const size = game.boardSize;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const piece = game.board[r][c];
        if (piece && piece.type === 'b') {
          bishopSquareColors.add((r + c) % 2);
        }
      }
    }
    if (bishopSquareColors.size === 1) return true;
  }

  return false;
}

/**
 * Generates a hash representing the current board state
 * @param {Game} game - The game instance
 * @returns {string} The board hash
 */
export function getBoardHash(game: Game): string {
  if (!game.board) return '';
  let hash = '';
  const size = game.boardSize || 9;
  for (let r = 0; r < size; r++) {
    if (!game.board[r]) continue;
    for (let c = 0; c < size; c++) {
      const piece = game.board[r][c];
      if (piece) {
        hash += `${piece.color[0]}${piece.type}${r}${c};`;
      }
    }
  }
  return hash;
}

/**
 * Calculates the material advantage of `color` over the other side
 * @param {Game} game - The game instance
 * @param {Player} color - Whose advantage, white by default
 * @returns {number} The material advantage in centipawns or piece points
 */
export function calculateMaterialAdvantage(game: Game, color: Player = 'white'): number {
  let whiteMaterial = 0;
  let blackMaterial = 0;
  const size = game.boardSize;

  // Perk: Stabile Bauern
  const stablePawnsActive = game.campaignMode && campaignManager.isPerkUnlocked('stabile_bauern');

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const piece = game.board[r][c];
      if (piece) {
        let value = PIECE_VALUES[piece.type] || 0 || 0;

        // Apply Perk: Double white pawn value
        if (stablePawnsActive && piece.type === 'p' && piece.color === 'white') {
          value *= 2;
        }

        if (piece.color === 'white') {
          whiteMaterial += value;
        } else {
          blackMaterial += value;
        }
      }
    }
  }

  return color === 'white' ? whiteMaterial - blackMaterial : blackMaterial - whiteMaterial;
}
