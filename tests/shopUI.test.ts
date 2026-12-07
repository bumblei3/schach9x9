// Mock config
import { describe, expect, test, beforeEach, vi } from 'vitest';

vi.mock('../js/config.js', () => ({
  PIECE_VALUES: { p: 100, n: 300, b: 300, r: 500, q: 900, k: 0, a: 800, c: 800, e: 1000 },
}));

// Mock BoardRenderer
vi.mock('../js/ui/BoardRenderer.js', () => ({
  getPieceText: (piece: any) => `Piece(${piece.type}, ${piece.color})`,
}));

// Mock TutorUI
vi.mock('../js/ui/TutorUI.js', () => ({
  updateTutorRecommendations: vi.fn(),
}));

import * as ShopUI from '../js/ui/ShopUI.js';
import { updateTutorRecommendations } from '../js/ui/TutorUI.js';

describe('ShopUI', () => {
  let game: any;

  beforeEach(() => {
    document.body.innerHTML = `
      <div id="shop-panel" class="hidden">
        <div class="shop-header"><h2>Truppen anheuern</h2></div>
      </div>
      <div id="shop-buttons"></div>
      <div id="tutor-recommendations-section"></div>
      <div id="points-display"></div>
      <div id="selected-piece-display"></div>
      <button id="finish-setup-btn"></button>
      <div class="shop-item" data-cost="100"></div>
      <div class="shop-item" data-cost="500"></div>
    `;

    game = {
      points: 200,
      tutorPoints: 50,
      turn: 'white',
      selectedShopPiece: null,
      phase: 'SETUP_WHITE_PIECES', // Default phase
    };

    (window as any).updateTutorRecommendations = updateTutorRecommendations;

    vi.clearAllMocks();
  });

  test('showShop toggles panel and body class', () => {
    ShopUI.showShop(game, true);
    expect(document.getElementById('shop-panel')?.classList.contains('hidden')).toBe(false);
    expect(document.body.classList.contains('setup-mode')).toBe(true);

    ShopUI.showShop(game, false);
    expect(document.getElementById('shop-panel')?.classList.contains('hidden')).toBe(true);
    expect(document.body.classList.contains('setup-mode')).toBe(false);
  });

  test('updateShopUI updates displays and item states', () => {
    ShopUI.updateShopUI(game);

    expect(document.getElementById('points-display')?.textContent).toBe('200');

    const items = document.querySelectorAll('.shop-item');
    expect(items[0].classList.contains('disabled')).toBe(false); // cost 100 < 200
    expect(items[1].classList.contains('disabled')).toBe(true); // cost 500 > 200

    expect(updateTutorRecommendations).toHaveBeenCalledWith(game);
  });

  test('updateShopUI reflects selected piece', () => {
    game.selectedShopPiece = 'p';
    ShopUI.updateShopUI(game);
    expect(document.getElementById('selected-piece-display')?.textContent).toContain(
      'Piece(p, white)'
    );

    game.selectedShopPiece = null;
    ShopUI.updateShopUI(game);
    expect(document.getElementById('selected-piece-display')?.textContent).toBe(
      'Wähle eine Figur zum Kaufen'
    );
  });

  test('updateShopUI handles UPGRADE phase', () => {
    game.phase = 'SETUP_WHITE_UPGRADES';
    ShopUI.updateShopUI(game);

    const header = document.querySelector('#shop-panel .shop-header h2');
    const shopBtn = document.getElementById('shop-buttons');
    const tutor = document.getElementById('tutor-recommendations-section');
    const status = document.getElementById('selected-piece-display');

    expect(header?.textContent).toBe('Truppen verbessern');
    expect(shopBtn?.classList.contains('hidden')).toBe(true);
    expect(tutor?.classList.contains('hidden')).toBe(true);
    expect(status?.textContent).toBe(
      'Dame zum Engel 100, Läufer zum Erzbischof 500, Bauer zum Engel 900. Klicke eine Figur auf dem Brett.'
    );

    // Revert to normal
    game.phase = 'SETUP_WHITE_PIECES';
    ShopUI.updateShopUI(game);
    expect(header?.textContent).toBe('Truppen anheuern');
    expect(shopBtn?.classList.contains('hidden')).toBe(false);
  });

  test('showShop returns early without panel', () => {
    document.body.innerHTML = '';
    expect(() => ShopUI.showShop(game, true)).not.toThrow();
  });

  test('showShop shows the mobile backdrop on small viewports', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="sheet-backdrop" class="hidden"></div><div id="action-overflow-menu" class="hidden"></div>'
    );
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        media: '(max-width: 768px)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })
    );
    try {
      ShopUI.showShop(game, true);
      const backdrop = document.getElementById('sheet-backdrop')!;
      expect(backdrop.classList.contains('hidden')).toBe(false);
      expect(backdrop.getAttribute('aria-hidden')).toBe('false');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test('showShop(false) hides the backdrop only when the overflow is closed', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="sheet-backdrop"></div><div id="action-overflow-menu" class="hidden"></div>'
    );
    ShopUI.showShop(game, false);
    const backdrop = document.getElementById('sheet-backdrop')!;
    expect(backdrop.classList.contains('hidden')).toBe(true);
    expect(backdrop.getAttribute('aria-hidden')).toBe('true');

    backdrop.classList.remove('hidden');
    document.getElementById('action-overflow-menu')!.classList.remove('hidden');
    ShopUI.showShop(game, false);
    expect(backdrop.classList.contains('hidden')).toBe(false);
  });

  test('updateShopUI prefers the global UI updateTutorRecommendations', () => {
    const globalUpdate = vi.fn();
    (window as any).UI = { updateTutorRecommendations: globalUpdate };
    try {
      ShopUI.updateShopUI(game);
      expect(globalUpdate).toHaveBeenCalledWith(game);
      expect(updateTutorRecommendations).not.toHaveBeenCalled();
    } finally {
      delete (window as any).UI;
    }
  });

  test('updateShopUI falls back to the legacy global updateTutorRecommendations', () => {
    const legacy = vi.fn();
    (window as any).updateTutorRecommendations = legacy;
    try {
      ShopUI.updateShopUI(game);
      expect(legacy).toHaveBeenCalledWith(game);
      expect(updateTutorRecommendations).not.toHaveBeenCalled();
    } finally {
      delete (window as any).updateTutorRecommendations;
    }
  });
});
