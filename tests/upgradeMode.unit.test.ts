// @vitest-environment node
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { Game } from '../js/gameEngine.js';
import { PHASES } from '../js/config.js';

// Mock UI
vi.mock('../js/ui.js', () => ({
  renderBoard: vi.fn(),
  updateShopUI: vi.fn(),
  showModal: vi.fn(),
  closeModal: vi.fn(),
}));

const { ShopManager } = await import('../js/shop/ShopManager.js');
const { campaignManager } = await import('../js/campaign/CampaignManager.js');

describe('Troop Upgrade Mode - Unit Tests', () => {
  let game: any;
  let shopManager: any;

  beforeEach(() => {
    game = new Game(15, 'setup');
    shopManager = new ShopManager(game);

    // Mock game log
    game.log = vi.fn();

    // Mock PIECE_SVGS globally if needed, though we don't call it directly in ShopManager logic usually
    (global as any).window = {
      PIECE_SVGS: {
        white: { p: '', n: '', b: '', r: '', q: '', a: '', c: '', e: '' },
        black: { p: '', n: '', b: '', r: '', q: '', a: '', c: '', e: '' },
      },
      gameController: {
        shopManager: shopManager,
      },
    };

    // Unlock Angel for testing upgrade logic
    if (!campaignManager.isRewardUnlocked('angel')) {
      (campaignManager as any).state.unlockedRewards.push('angel');
    }
  });

  test('should correctly identify available upgrades', () => {
    const bishopUpgrades = shopManager.getAvailableUpgrades('b');
    expect(bishopUpgrades.some((u: any) => u.symbol === 'a')).toBe(true); // Archbishop

    const queenUpgrades = shopManager.getAvailableUpgrades('q');
    expect(queenUpgrades.some((u: any) => u.symbol === 'e')).toBe(true); // Angel

    const knightUpgrades = shopManager.getAvailableUpgrades('n');
    expect(knightUpgrades.length).toBe(4); // n -> a, c, e, j
  });

  test('should upgrade piece and deduct points', () => {
    // Place a queen (9 points)
    game.board[7][4] = { type: 'q', color: 'white', hasMoved: false };
    game.points = 10;

    // Upgrade Queen (9) -> Angel (14) cost = 5
    shopManager.performUpgrade(7, 4, 'e');

    expect(game.board[7][4].type).toBe('e');
    expect(game.points).toBe(5); // 10 - 5
    expect(game.log).toHaveBeenCalledWith(expect.stringContaining('verbessert'));
  });

  test('should not upgrade if points are insufficient', () => {
    // Place a queen (9 points)
    game.board[7][4] = { type: 'q', color: 'white', hasMoved: false };
    game.points = 2; // Only 2 points, need 5 for Angel

    shopManager.performUpgrade(7, 4, 'e');

    expect(game.board[7][4].type).toBe('q'); // Still Queen
    expect(game.points).toBe(2);
  });

  test('8x8 mode should start in correct phase based on points', () => {
    const classic8x8 = new Game(0, 'standard8x8');
    expect(classic8x8.phase).toBe(PHASES.PLAY);

    const upgrade8x8 = new Game(5, 'standard8x8');
    expect(upgrade8x8.phase).toBe(PHASES.SETUP_WHITE_UPGRADES);
  });
});
