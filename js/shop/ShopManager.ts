import { SHOP_PIECES, PIECE_VALUES, BOARD_SIZE, isBlockedCell, type ShopPieceConfig } from '../config.js';
import { PIECE_SVGS } from '../chess-pieces.js';
import { PHASES, type Game, type PieceWithMoved } from '../gameEngine.js';
import { campaignManager } from '../campaign/CampaignManager.js';
import { shopPieceCost } from '../campaign/pfeilschnell.js';
import { logger } from '../logger.js';
import { soundManager } from '../sounds.js';
import { t } from '../i18n.js';
import * as UI from '../ui.js';
import { shopSelectionHtml } from '../ui/PieceHint.js';

/**
 * Manages the shop logic during the setup phase.
 */
export class ShopManager {
  game: Game;

  constructor(game: Game) {
    this.game = game;
  }

  /**
   * Selects a piece from the shop to be placed.
   * @param {string} pieceType - The type of the piece to select.
   */
  selectShopPiece(pieceType: string): void {
    if (!pieceType) return;
    const cost = shopPieceCost(pieceType, this.game);

    // Check if player has enough points
    if (cost > this.game.points) {
      if (this.game.log) this.game.log(t('shop.notEnoughPoints'));
      return;
    }

    this.game.selectedShopPiece = pieceType;

    // Update UI highlights
    document.querySelectorAll('.shop-item').forEach(btn => btn.classList.remove('selected'));
    const btn = document.querySelector(`.shop-item[data-piece="${pieceType}"]`);
    if (btn) btn.classList.add('selected');

    const displayEl = document.getElementById('selected-piece-display');
    if (displayEl) displayEl.innerHTML = shopSelectionHtml(pieceType, cost);
  }

  /**
   * Places a selected shop piece on the board.
   * @param {number} r - Row index.
   * @param {number} c - Column index.
   */
  placeShopPiece(r: number, c: number): void {
    // If no piece selected, try to remove/sell existing piece
    if (!this.game.selectedShopPiece) {
      this.handleSellPiece(r, c);
      return;
    }

    // Handle buying/placing new piece
    this.handleBuyPiece(r, c);
  }

  handleSellPiece(r: number, c: number): void {
    const piece = this.game.board[r][c];
    const isWhiteTurn = this.game.phase === PHASES.SETUP_WHITE_PIECES;
    const color = isWhiteTurn ? 'white' : 'black';

    // Can only remove own non-king pieces
    if (piece && piece.gifted) {
      const kept =
        piece.type === 'n' ? t('shop.springSpringerStays') : t('shop.plundererStays');
      if (this.game.log) this.game.log(kept);
      return;
    }
    if (piece && piece.color === color && piece.type !== 'k') {
      // Look up piece value
      const cost = shopPieceCost(piece.type, this.game);

      this.game.points += cost;
      this.game.board[r][c] = null;

      UI.updateShopUI(this.game);
      if (this.game.log) this.game.log(t('shop.pieceRemoved'));

      // Update 3D board if active
      if (window.battleChess3D && window.battleChess3D.enabled) {
        window.battleChess3D.removePiece(r, c);
      }
    } else {
      if (this.game.log) this.game.log(t('log.selectShopPieceFirst'));
    }
  }

  handleBuyPiece(r: number, c: number): void {
    const isWhiteTurn = this.game.phase === PHASES.SETUP_WHITE_PIECES;
    const color = isWhiteTurn ? 'white' : 'black';
    const colStart = isWhiteTurn ? this.game.whiteCorridor : this.game.blackCorridor;

    if (typeof colStart !== 'number') return;

    // Fixed row ranges (9x9: black 0-2, white 6-8; 8x8: black 0-2, white 5-7)
    const rowStart = isWhiteTurn ? (this.game.boardSize || BOARD_SIZE) - 3 : 0;

    // Validate placement area (must be in own corridor)
    if (r < rowStart || r >= rowStart + 3 || c < colStart || c >= colStart + 3) {
      if (this.game.log) this.game.log(t('shop.mustPlaceInOwnCorridor'));
      return;
    }

    // Kreuz-Form: blockierte Felder existieren nicht.
    if (isBlockedCell(r, c, this.game.boardShape)) {
      if (this.game.log) this.game.log(t('shop.cellNotInBoardForm'));
      return;
    }

    // Check if square is occupied
    if (this.game.board[r][c]) {
      if (this.game.log) this.game.log(t('shop.cellOccupied'));
      return;
    }

    const cost = shopPieceCost(this.game.selectedShopPiece!, this.game);
    if (this.game.points >= cost) {
      const pieceType = this.game.selectedShopPiece!;

      this.game.board[r][c] = {
        type: pieceType as PieceWithMoved['type'],
        color: color,
        hasMoved: false,
      };
      this.game.points -= cost;

      // Clear selection after placing (one-time placement per click)
      this.game.selectedShopPiece = null;

      // Deselect all shop buttons
      document.querySelectorAll('.shop-item').forEach(btn => btn.classList.remove('selected'));

      UI.updateShopUI(this.game);
      soundManager.playSetup();

      // Update 3D board if active
      if (window.battleChess3D && window.battleChess3D.enabled) {
        window.battleChess3D.addPiece(pieceType, color, r, c);
      }
    }
  }

  /**
   * Shows upgrade options for a specific piece.
   */
  showUpgradeOptions(r: number, c: number): void {
    const piece = this.game.board[r][c];
    if (!piece) return;

    const upgrades = this.getAvailableUpgrades(piece.type);
    if (upgrades.length === 0) {
      if (this.game.log) this.game.log(t('log.noUpgradesAvailable'));
      return;
    }

    const pieceInfo = Object.values(SHOP_PIECES).find(p => p.symbol === piece.type);
    const modalTitle = t('shop.upgradeFor', {
      piece: pieceInfo ? t(`piece.${piece.type}` as Parameters<typeof t>[0]) : piece.type,
    });

    let content =
      '<div class="upgrade-options" style="display: flex; flex-direction: column; gap: 1rem;">';

    upgrades.forEach(up => {
      const currentVal = PIECE_VALUES[piece.type] || 0;
      const targetVal = PIECE_VALUES[up.symbol] || 0;
      const cost = targetVal - currentVal;
      const givesCheck = this.wouldStartInCheck(r, c, up.symbol);
      const canAfford = this.game.points >= cost && !givesCheck;

      content += `
        <button class="btn upgrade-btn ${canAfford ? 'btn-primary' : 'btn-disabled'}" 
                style="display: flex; justify-content: space-between; align-items: center; padding: 1rem; text-align: left;"
                ${!canAfford ? 'disabled' : ''}
                data-r="${r}" data-c="${c}" data-symbol="${up.symbol}">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="width: 32px; height: 32px;">${PIECE_SVGS[piece.color as 'white' | 'black'][up.symbol]}</div>
            <div>
              <div style="font-weight: bold;">${t(`piece.${up.symbol}` as Parameters<typeof t>[0])}</div>
              <div style="font-size: 0.8rem; opacity: 0.8;">${t('shop.upgradeCost', { cost })}</div>
            </div>
          </div>
          ${canAfford ? '<span>Upgrade ➔</span>' : `<span style="color: var(--accent-danger);">${t(givesCheck ? 'shop.startsInCheck' : 'shop.tooExpensive')}</span>`}
        </button>
      `;
    });
    content += '</div>';

    UI.showModal(modalTitle, content, [
      { text: t('cancel'), class: 'btn-secondary', callback: () => {} },
    ]);
    // Wire up upgrade buttons (CSP-compliant: no inline onclick handlers).
    document.querySelectorAll('.upgrade-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const r = parseInt(btn.getAttribute('data-r') || '0', 10);
        const c = parseInt(btn.getAttribute('data-c') || '0', 10);
        const symbol = btn.getAttribute('data-symbol') || '';
        this.performUpgrade(r, c, symbol);
      });
    });
  }

  /**
   * Returns list of available upgrades for a piece type.
   */
  private getAvailableUpgrades(type: string): ShopPieceConfig[] {
    const upgrades: Record<string, string[]> = {
      p: ['n', 'b', 'r', 'j', 'a', 'c', 'q', 'e'], // Pawn upgrades (incl. Angel)
      q: ['e'], // Queen -> Angel
      r: ['c'], // Rook -> Chancellor
      b: ['a'], // Bishop -> Archbishop
      n: ['a', 'c', 'e', 'j'], // Knight -> Archbishop, Chancellor, Angel or Nightrider
      j: ['a', 'c', 'e'], // Nightrider -> Archbishop, Chancellor or Angel
      c: ['e'], // Chancellor -> Angel
      a: ['e'], // Archbishop -> Angel
    };

    const symbols = upgrades[type] || [];
    return symbols
      .map(sym => Object.values(SHOP_PIECES).find(p => p.symbol === sym) ?? null)
      .filter((p): p is ShopPieceConfig => {
        if (!p) return false;
        // Check for specific unlock conditions
        // Angel ('e') requires campaign unlock in 'setup' mode
        // But in 'upgrade' or 'upgrade8x8' modes, all pieces are available
        if (p.symbol === 'e') {
          const mode = this.game.mode;
          // In upgrade modes, Angel is always available
          if (mode === 'upgrade' || mode === 'upgrade8x8') {
            return true;
          }
          // In other modes (setup, campaign), require campaign unlock
          return campaignManager.isRewardUnlocked('angel');
        }
        return true;
      })
      .filter(Boolean);
  }

  /**
   * Performs automatic upgrades for AI
   */
  aiPerformUpgrades(): void {
    // Determine context. In 'setup' mode, corridor matters. In 'upgrade' mode, it doesn't.
    // Also, we only upgrade existing pieces, so findPieces handles availability.

    // 1. Upgrade Pawns to Knights/Bishops first (cheap efficiency)
    let pawns = this.findPieces('p', 'black');

    // While we have points, try to upgrade random pieces
    let attempts = 0;
    while (this.game.points > 0 && attempts < 20) {
      attempts++;

      // Strategy:
      // 50% chance to upgrade a Pawn
      // 50% chance to upgrade a Knight/Bishop/Rook
      const coinFlip = Math.random() > 0.5;
      let candidates: { r: number; c: number; type: string }[] = [];

      if (coinFlip && pawns.length > 0) {
        candidates = pawns;
      } else {
        candidates = [
          ...this.findPieces('n', 'black'),
          ...this.findPieces('b', 'black'),
          ...this.findPieces('r', 'black'),
        ];
        if (candidates.length === 0) candidates = pawns;
      }

      if (candidates.length === 0) break;

      const piece = candidates[Math.floor(Math.random() * candidates.length)];
      const availableUpgrades = this.getAvailableUpgrades(piece.type);
      const affordable = availableUpgrades.filter(u => {
        const currentVal = PIECE_VALUES[piece.type] || 0;
        const targetVal = PIECE_VALUES[u.symbol] || 0;
        if (targetVal - currentVal > this.game.points) return false;
        return !this.wouldStartInCheck(piece.r, piece.c, u.symbol);
      });

      if (affordable.length > 0) {
        // Pick expensive upgrade if possible
        affordable.sort((a, b) => b.points - a.points);
        const choice = affordable[0]; // Greedily capture best upgrade

        this.performUpgrade(piece.r, piece.c, choice.symbol);

        // Refund list update not needed as we re-query or it just works on next iteration
        pawns = this.findPieces('p', 'black'); // Refresh logic slightly inefficient but safe
      }
    }

    // Finish phase handled by caller
  }

  /**
   * In den Upgrade-Modi und in der Kampagne stehen beide Heere schon. Eine Aufwertung, die den
   * gegnerischen König sofort bedroht, würde ihn im ersten Zug verlieren lassen.
   */
  private wouldStartInCheck(r: number, c: number, symbol: string): boolean {
    const { game } = this;
    if (game.mode !== 'upgrade' && game.mode !== 'upgrade8x8' && !game.campaignMode) return false;
    const piece = game.board[r][c];
    if (!piece) return false;
    const before = piece.type;
    piece.type = symbol as PieceWithMoved['type'];
    const check = game.isInCheck(piece.color === 'white' ? 'black' : 'white');
    piece.type = before;
    return check;
  }

  private findPieces(type: string, color: string): { r: number; c: number; type: string }[] {
    const pieces: { r: number; c: number; type: string }[] = [];
    for (let r = 0; r < this.game.boardSize; r++) {
      for (let c = 0; c < this.game.boardSize; c++) {
        const p = this.game.board[r][c];
        if (p && p.type === type && p.color === color) {
          pieces.push({ r, c, type: p.type });
        }
      }
    }
    return pieces;
  }

  /**
   * Performs the actual upgrade logic.
   */
  performUpgrade(r: number, c: number, targetType: string): void {
    logger
      .context('ShopManager')
      .debug('[ShopManager] performUpgrade called:', { r, c, targetType });
    const piece = this.game.board[r][c];
    if (!piece) {
      logger.context('ShopManager').warn('[ShopManager] No piece found at', r, c);
      return;
    }

    const currentVal = PIECE_VALUES[piece.type] || 0;
    const targetVal = PIECE_VALUES[targetType] || 0;
    const cost = targetVal - currentVal;

    if (this.game.points >= cost) {
      logger.context('ShopManager').debug('[ShopManager] Deducting points and updating piece type');
      this.game.points -= cost;
      piece.type = targetType as PieceWithMoved['type'];

      if (this.game.log)
        this.game.log(
          t('shop.pieceUpgraded', {
            color: piece.color === 'white' ? t('piece.colorWhite') : t('piece.colorBlack'),
            target: targetType,
          })
        );

      UI.updateShopUI(this.game);
      UI.renderBoard(this.game);
      UI.closeModal();

      // Update 3D board if active
      if (window.battleChess3D && window.battleChess3D.enabled) {
        window.battleChess3D.removePiece(r, c);
        window.battleChess3D.addPiece(targetType, piece.color, r, c);
      }
    } else {
      logger
        .context('ShopManager')
        .warn('[ShopManager] Not enough points:', this.game.points, '<', cost);
    }
  }
}
