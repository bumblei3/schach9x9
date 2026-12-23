import type { GameModeStrategy } from '../GameModeStrategy.js';
import type { GameExtended, GameController } from '../../gameController.js';
import { PHASES, AI_DELAY_MS } from '../../config.js';
import * as UI from '../../ui.js';
import { soundManager } from '../../sounds.js';
import { logger } from '../../logger.js';
import { t } from '../../i18n.js';
import { offerTaktikGenieTip } from '../../campaign/taktikGenie.js';
import { afterDom } from '../../domTimer.js';

export class SetupModeStrategy implements GameModeStrategy {
  init(game: GameExtended, controller: GameController, initialPoints: number): void {
    if (game.mode === 'upgrade' || game.mode === 'upgrade8x8') {
      game.phase = PHASES.SETUP_WHITE_UPGRADES;
    } else {
      game.phase = PHASES.SETUP_WHITE_KING;
    }
    game.points = initialPoints;

    // Initialize UI
    UI.updateStatus(game);
    UI.updateShopUI(game);
    // Show shop for Setup Mode
    controller.showShop(true);

    // Render board to show corridor highlighting
    UI.renderBoard(game);

    logger.info('SetupModeStrategy initialized with', initialPoints, 'points');
  }

  async handleInteraction(
    game: GameExtended,
    controller: GameController,
    r: number,
    c: number
  ): Promise<boolean> {
    if (game.phase === PHASES.SETUP_WHITE_KING) {
      controller.placeKing(r, c, 'white');
      return true;
    } else if (game.phase === PHASES.SETUP_BLACK_KING) {
      controller.placeKing(r, c, 'black');
      return true;
    } else if (
      game.phase === PHASES.SETUP_WHITE_PIECES ||
      game.phase === PHASES.SETUP_BLACK_PIECES
    ) {
      controller.placeShopPiece(r, c);
      return true;
    } else if (
      game.phase === PHASES.SETUP_WHITE_UPGRADES ||
      game.phase === PHASES.SETUP_BLACK_UPGRADES
    ) {
      controller.upgradePiece(r, c);
      return true;
    }

    // If we reach here, it might be PLAY or ANALYSIS which are handled generally,
    // or this strategy doesn't handle it.
    // For Setup Mode, once we hit PLAY, we treat it as standard gameplay interaction.
    if (game.phase === PHASES.PLAY || game.phase === PHASES.ANALYSIS) {
      if (game.handlePlayClick) {
        await game.handlePlayClick(r, c);
        return true;
      }
    }

    return false;
  }

  onPhaseEnd(game: GameExtended, controller: GameController): void {
    // Kampagne: Das gegnerische Heer steht fest. Weiß zieht zuerst und hätte den
    // König sonst im ersten Zug geschlagen.
    if (
      game.campaignMode &&
      game.phase === PHASES.SETUP_WHITE_PIECES &&
      game.isInCheck('black')
    ) {
      UI.showToast(t('setup.enemyKingInCheck'), 'warning');
      return;
    }

    const handleTransition = () => {
      if (game.phase === PHASES.SETUP_WHITE_PIECES) {
        game.phase = PHASES.SETUP_WHITE_UPGRADES;
        game.selectedShopPiece = null;
        controller.updateShopUI();
        game.log(t('log.setupWhiteUpgrades'));
      } else if (game.phase === PHASES.SETUP_WHITE_UPGRADES) {
        // Setup Mode Transition
        if (game.campaignMode) {
          // In Campaign budget levels, Black setup is already in FEN.
          // Finish White and start the game!
          this.startGame(game, controller);
          offerTaktikGenieTip(controller);
          game.log(t('log.whiteDone'));
          return;
        }

        if (game.mode === 'upgrade' || game.mode === 'upgrade8x8') {
          game.phase = PHASES.SETUP_BLACK_UPGRADES;
          game.points = game.initialPoints;
          // AI trigger
          if (game.isAI) {
            afterDom(() => {
              if (game.phase !== PHASES.SETUP_BLACK_UPGRADES) return;
              if (game.aiSetupUpgrades) game.aiSetupUpgrades();
              controller.finishSetupPhase();
            }, 1000);
          }
          game.log(t('log.whiteDoneBlackSetup'));
        } else {
          game.phase = PHASES.SETUP_BLACK_PIECES;
          game.points = game.initialPoints;
          game.selectedShopPiece = null;
          controller.updateShopUI();
          game.log(t('log.whiteDoneBlackBuys'));

          controller.autoSave();

          if (game.isAI) {
            afterDom(() => {
              if (game.phase !== PHASES.SETUP_BLACK_PIECES) return;
              if (game.aiSetupPieces) game.aiSetupPieces();
            }, AI_DELAY_MS);
          }
        }
      } else if (game.phase === PHASES.SETUP_BLACK_PIECES) {
        game.phase = PHASES.SETUP_BLACK_UPGRADES;
        game.selectedShopPiece = null;
        controller.updateShopUI();
        game.log(t('log.blackUpgrades'));

        if (game.isAI) {
          // AI Upgrades
          afterDom(() => {
            if (game.phase !== PHASES.SETUP_BLACK_UPGRADES) return;
            if (game.aiSetupUpgrades) game.aiSetupUpgrades();
            controller.finishSetupPhase();
          }, 1000); // Give it a moment
        }
      } else if (game.phase === PHASES.SETUP_BLACK_UPGRADES) {
        this.startGame(game, controller);
      }
      UI.updateStatus(game);
      UI.renderBoard(game);
    };

    // Handle "Unused Points" modal logic (moved from GameController)
    if (game.points > 0) {
      // Don't warn AI if it's their turn to finish setup
      const isAIBlackSetup =
        game.isAI &&
        (game.phase === PHASES.SETUP_BLACK_PIECES || game.phase === PHASES.SETUP_BLACK_UPGRADES);

      if (isAIBlackSetup) {
        handleTransition();
        return;
      }

      UI.showModal(
        t('setup.unusedPoints'),
        t('setup.unusedPointsMsg', { points: game.points }),
        [
          { text: t('tutor.cancel'), class: 'btn-secondary', callback: () => {} },
          { text: t('setup.continue'), class: 'btn-primary', callback: handleTransition },
        ]
      );
      return;
    }

    handleTransition();
  }

  private startGame(game: GameExtended, controller: GameController): void {
    game.phase = PHASES.PLAY;
    game.captureInitialBoard();
    controller.showShop(false);

    // Track game start time for statistics
    controller.gameStartTime = Date.now();

    document.querySelectorAll('.cell.selectable-corridor').forEach(cell => {
      cell.classList.remove('selectable-corridor');
    });
    logger.debug('Removed all corridor highlighting for PLAY phase');

    // Ensure Action Bar is visible
    const actionBar = document.querySelector('.action-bar');
    if (actionBar) actionBar.classList.remove('hidden');

    game.log(t('log.gameStarts'));
    if (game.updateBestMoves) game.updateBestMoves();
    controller.startClock();
    UI.updateStatistics(game);
    soundManager.playGameStart();
    controller.autoSave();
  }
}
