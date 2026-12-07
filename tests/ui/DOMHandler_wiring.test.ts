import { describe, it, expect, vi, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Mirrors the mock setup of DOMHandler_coverage.test.ts so DOMHandler imports
// cleanly under vitest/jsdom. Focus here is REAL wiring invariants, not
// coverage bumps: each test asserts the DOM state the handler actually drives.
vi.mock('../../js/ui.js', () => ({
  renderBoard: vi.fn(),
  updateStatus: vi.fn(),
  showStatisticsOverlay: vi.fn(),
  updateShopUI: vi.fn(),
  showShop: vi.fn(),
  showToast: vi.fn(),
  clearPieceCache: vi.fn(),
  showModal: (
    title: string,
    message: string,
    actions: Array<{ text: string; class?: string; callback?: () => void }> = []
  ) => {
    const modal = document.getElementById('generic-modal');
    const titleEl = document.getElementById('modal-title');
    const messageEl = document.getElementById('modal-message');
    const actionsEl = document.getElementById('modal-actions');
    if (!modal || !titleEl || !messageEl || !actionsEl) return;
    titleEl.textContent = title;
    messageEl.textContent = message;
    actionsEl.replaceChildren();
    actions.forEach(action => {
      const btn = document.createElement('button');
      btn.textContent = action.text;
      btn.className = action.class || 'btn-secondary';
      btn.addEventListener('click', () => action.callback?.());
      actionsEl.appendChild(btn);
    });
    modal.classList.remove('hidden');
  },
}));

vi.mock('../../js/ui/OverlayManager.js', async importOriginal => {
  const orig = await importOriginal<any>();
  return { ...orig, showToast: vi.fn() };
});

vi.mock('../../js/sounds.js', () => ({
  soundManager: {
    enabled: true,
    volume: 0.5,
    setEnabled: vi.fn(),
    setVolume: vi.fn(),
    playMove: vi.fn(),
    playGameStart: vi.fn(),
  },
}));

vi.mock('../../js/utils.js', () => ({ debounce: (fn: any) => fn }));
vi.mock('../../js/chess-pieces.js', () => ({ setPieceSkin: vi.fn() }));
vi.mock('../../js/utils/PGNGenerator.js', () => ({
  generatePGN: vi.fn(() => 'MOCK PGN'),
  copyPGNToClipboard: vi.fn(),
  downloadPGN: vi.fn(),
}));
vi.mock('../../js/ui/CampaignUI.js', () => ({ CampaignUI: class { show = vi.fn(); } }));
vi.mock('../../js/ui/AnalysisUI.js', () => ({
  AnalysisUI: class {
    panel = document.createElement('div');
    update = vi.fn();
    updateLiveProgress = vi.fn();
    togglePanel = vi.fn();
  },
}));
vi.mock('../../js/ui/OpeningBookUI.js', () => ({
  OpeningBookUI: class {
    visible = false;
    toggle = vi.fn(function (this: any) { this.visible = !this.visible; });
    hide = vi.fn();
    setGame = vi.fn();
    updateCurrentOpening = vi.fn();
  },
}));
vi.mock('../../js/ui/PostGameAnalysisUI.js', () => ({ hidePostGameStats: vi.fn() }));
vi.mock('../../js/tutorial.js', () => ({ Tutorial: class { show = vi.fn(); } }));

global.URL.createObjectURL = vi.fn(() => 'blob:mock');
global.URL.revokeObjectURL = vi.fn();

const { DOMHandler } = await import('../../js/ui/DOMHandler.js');

// jsdom does not implement matchMedia — stub it so mobile/desktop branches
// (setSheetBackdrop, action-overflow bottom-sheet) are exercised deterministically.
function stubMatchMedia(maxWidthMatches: boolean) {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: maxWidthMatches && q.includes('max-width: 768px'),
    media: q,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    onchange: null,
    dispatchEvent: vi.fn(),
  }));
}

describe('DOMHandler wiring invariants', () => {
  let app: any;
  let handler: any;

  beforeEach(() => {
    app = {
      init: vi.fn().mockResolvedValue(undefined),
      game: {
        phase: 'PLAY',
        turn: 'white',
        moveHistory: [],
        analysisManager: { toggleBestMove: vi.fn() },
        getValidMoves: vi.fn(() => []),
        tutorController: { showHint: vi.fn() },
        aiController: {
          toggleAnalysisMode: vi.fn(),
          analysisActive: false,
          setAnalysisUI: vi.fn(),
        },
        analysisMode: false,
        continuousAnalysis: false,
        setTheme: vi.fn(),
      },
      gameController: {
        enterAnalysisMode: vi.fn(),
        exitAnalysisMode: vi.fn(),
        toggleContinuousAnalysis: vi.fn(),
        loadGame: vi.fn(),
        offerDraw: vi.fn(),
        showShop: vi.fn(),
        exitPuzzleMode: vi.fn(),
        nextPuzzle: vi.fn(),
        randomPuzzle: vi.fn(),
        acceptDraw: vi.fn(),
        declineDraw: vi.fn(),
        shareCurrentPosition: vi.fn().mockResolvedValue(true),
        updateClockVisibility: vi.fn(),
      },
      battleChess3D: { enabled: false },
    };

    document.body.innerHTML = `
      <div id="main-menu" class="active"></div>
      <button id="main-menu-continue-btn" class="hidden"></button>
      <button id="action-more-btn"></button>
      <div id="action-overflow-menu" class="hidden"></div>
      <div id="sheet-backdrop" class="hidden"></div>
      <button id="shop-panel" class="hidden"></button>
      <button id="info-toggle-btn" type="button"></button>
      <button id="stats-btn" type="button"></button>
      <div id="info-overlay" class="hidden">
        <div class="info-tabs">
          <button class="tab-btn active" data-tab="history" type="button"></button>
          <button class="tab-btn" data-tab="log" type="button"></button>
        </div>
        <div id="tab-history" class="tab-pane active"></div>
        <div id="tab-log" class="tab-pane"></div>
        <button id="info-close-btn" type="button"></button>
      </div>
      <div id="stats-overlay" class="hidden">
        <button id="stats-close-btn" type="button"></button>
      </div>
      <input type="checkbox" id="ai-opponent-toggle" checked />
      <input type="checkbox" id="clock-toggle" />
      <button id="critical-restart-btn" type="button"></button>
      <button id="leaderboard-btn" type="button"></button>
      <div id="leaderboard-overlay" class="hidden">
        <div id="leaderboard-list"></div>
        <button id="leaderboard-close-btn" type="button"></button>
        <button id="leaderboard-clear-btn" type="button"></button>
      </div>
      <select id="language-select">
        <option value="de">Deutsch</option>
        <option value="en">English</option>
      </select>
      <button id="report-issue-btn" type="button"></button>
      <div id="issue-report-overlay" class="hidden">
        <select id="issue-report-kind">
          <option value="Fehler">Fehler</option>
        </select>
        <input id="issue-report-summary" />
        <textarea id="issue-report-detail"></textarea>
        <p id="issue-report-error" hidden></p>
        <button id="issue-report-cancel" type="button"></button>
        <button id="issue-report-copy" type="button"></button>
        <button id="issue-report-open" type="button"></button>
      </div>
      <button id="help-btn" type="button"></button>
      <div id="help-overlay" class="hidden">
        <button id="close-help-btn" type="button"></button>
      </div>
      <button id="accept-draw-btn" type="button"></button>
      <button id="decline-draw-btn" type="button"></button>
      <button id="export-gif-btn" type="button"></button>
      <button id="share-position-btn" type="button"></button>
      <select id="skin-selector">
        <option value="classic">classic</option>
        <option value="neon">neon</option>
      </select>
      <select id="skin-selector-menu">
        <option value="classic">classic</option>
        <option value="neon">neon</option>
      </select>
      <input type="checkbox" id="auto-hint-blunder" />
      <input type="checkbox" id="auto-hint-blunder" />
      <button id="puzzle-random-btn" type="button"></button>
      <button id="puzzle-hint-btn" type="button"></button>
      <div id="more-modes-grid" class="is-collapsed" hidden></div>
      <button id="toggle-more-modes" aria-expanded="false"></button>
      <div data-init-mode="classic" data-init-points="0"></div>
      <div data-init-mode="standard8x8" data-init-points="0"></div>
      <div data-init-mode="campaign" data-init-points="10"></div>
      <div data-init-mode-no-points="x"></div>
    `;

    const store: any = {};
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store[k] || null,
      setItem: (k: string, v: string) => { store[k] = v; },
    });
    vi.stubGlobal('location', { reload: vi.fn() });
    stubMatchMedia(false); // desktop by default

    handler = new DOMHandler(app);
  });

  describe('initActionOverflow — "Mehr" overflow menu', () => {
    it('opens menu: hidden=false, aria-expanded=true, button active', () => {
      handler.init();
      const more = document.getElementById('action-more-btn')!;
      const menu = document.getElementById('action-overflow-menu')!;
      expect(menu.classList.contains('hidden')).toBe(true); // starts closed
      more.click();
      expect(menu.classList.contains('hidden')).toBe(false);
      expect(more.getAttribute('aria-expanded')).toBe('true');
      expect(more.classList.contains('active')).toBe(true);
    });

    it('toggles closed on second click', () => {
      handler.init();
      const more = document.getElementById('action-more-btn')!;
      const menu = document.getElementById('action-overflow-menu')!;
      more.click();
      expect(menu.classList.contains('hidden')).toBe(false);
      more.click();
      expect(menu.classList.contains('hidden')).toBe(true);
      expect(more.getAttribute('aria-expanded')).toBe('false');
      expect(more.classList.contains('active')).toBe(false);
    });

    it('Escape closes an open menu', () => {
      handler.init();
      const more = document.getElementById('action-more-btn')!;
      const menu = document.getElementById('action-overflow-menu')!;
      more.click();
      expect(menu.classList.contains('hidden')).toBe(false);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      expect(menu.classList.contains('hidden')).toBe(true);
    });

    it('mobile: opening the overflow shows the sheet backdrop', () => {
      stubMatchMedia(true); // mobile
      handler.init();
      const more = document.getElementById('action-more-btn')!;
      const menu = document.getElementById('action-overflow-menu')!;
      const backdrop = document.getElementById('sheet-backdrop')!;
      more.click();
      expect(menu.classList.contains('hidden')).toBe(false);
      expect(backdrop.classList.contains('hidden')).toBe(false);
      expect(backdrop.getAttribute('aria-hidden')).toBe('false');
    });

    it('no-op if the trigger/menu elements are absent (guard branch)', () => {
      // Remove the elements entirely — init must not throw.
      document.getElementById('action-more-btn')!.remove();
      document.getElementById('action-overflow-menu')!.remove();
      expect(() => handler.init()).not.toThrow();
    });
  });

  describe('initGameModeCards — data-init-mode wiring', () => {
    it('clicking a mode card inits the app with parsed mode + points', () => {
      handler.init();
      document.querySelector<HTMLElement>('[data-init-mode="campaign"]')!.click();
      expect(app.init).toHaveBeenCalledWith(10, 'campaign');
    });

    it('classic card asks before starting, and does not hide the menu', () => {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div id="generic-modal" class="hidden"><h2 id="modal-title"></h2><div id="modal-message"></div><div id="modal-actions"></div></div>'
      );
      handler.init();
      const menu = document.getElementById('main-menu')!;
      document.querySelector<HTMLElement>('[data-init-mode="classic"]')!.click();
      expect(app.init).not.toHaveBeenCalled();
      expect(menu.classList.contains('active')).toBe(true);
      expect(document.getElementById('modal-title')!.textContent).toBe('Klassisch 9×9');

      const buttons = [...document.querySelectorAll('#modal-actions button')];
      (buttons.find(btn => btn.textContent === 'Sofort spielen') as HTMLButtonElement).click();
      expect(app.init).toHaveBeenCalledWith(0, 'classic');
      expect(menu.classList.contains('active')).toBe(false);
    });

    it('the upgrade choice starts the classic position with 15 points', () => {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div id="generic-modal" class="hidden"><h2 id="modal-title"></h2><div id="modal-message"></div><div id="modal-actions"></div></div>'
      );
      handler.init();
      document.querySelector<HTMLElement>('[data-init-mode="classic"]')!.click();
      const buttons = [...document.querySelectorAll('#modal-actions button')];
      (
        buttons.find(btn => btn.textContent === 'Mit 15 Punkten verbessern') as HTMLButtonElement
      ).click();
      expect(app.init).toHaveBeenCalledWith(15, 'upgrade');
    });

    it('standard 8x8 card asks before starting', () => {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div id="generic-modal" class="hidden"><h2 id="modal-title"></h2><div id="modal-message"></div><div id="modal-actions"></div></div>'
      );
      handler.init();
      const menu = document.getElementById('main-menu')!;
      document.querySelector<HTMLElement>('[data-init-mode="standard8x8"]')!.click();
      expect(app.init).not.toHaveBeenCalled();
      expect(menu.classList.contains('active')).toBe(true);
      expect(document.getElementById('modal-title')!.textContent).toBe('Standard 8×8');

      const buttons = [...document.querySelectorAll('#modal-actions button')];
      (buttons.find(btn => btn.textContent === 'Sofort spielen') as HTMLButtonElement).click();
      expect(app.init).toHaveBeenCalledWith(0, 'standard8x8');
      expect(menu.classList.contains('active')).toBe(false);
    });

    it('the 15 point choice starts the 8x8 position with upgrades', () => {
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div id="generic-modal" class="hidden"><h2 id="modal-title"></h2><div id="modal-message"></div><div id="modal-actions"></div></div>'
      );
      handler.init();
      document.querySelector<HTMLElement>('[data-init-mode="standard8x8"]')!.click();
      const buttons = [...document.querySelectorAll('#modal-actions button')];
      (
        buttons.find(btn => btn.textContent === 'Mit 15 Punkten verbessern') as HTMLButtonElement
      ).click();
      expect(app.init).toHaveBeenCalledWith(15, 'upgrade8x8');
    });

    it('hides the main menu when a card is clicked', () => {
      handler.init();
      const menu = document.getElementById('main-menu')!;
      expect(menu.classList.contains('active')).toBe(true);
      document.querySelector<HTMLElement>('[data-init-mode="campaign"]')!.click();
      expect(menu.classList.contains('active')).toBe(false);
    });

    it('card without a mode attribute does NOT call app.init', () => {
      handler.init();
      app.init.mockClear();
      document.querySelector<HTMLElement>('[data-init-mode-no-points]')!.click();
      expect(app.init).not.toHaveBeenCalled();
    });
  });

  describe('undo button', () => {
    it('clicking Rückgängig calls undoMove and keeps the icon markup', () => {
      app.gameController.undoMove = vi.fn();
      document.body.insertAdjacentHTML(
        'beforeend',
        `<button id="undo-btn">
          <svg class="undo-icon"></svg>
          <span class="action-label">Rückgängig</span>
        </button>`
      );
      handler.init();
      const btn = document.getElementById('undo-btn')!;
      btn.click();
      expect(app.gameController.undoMove).toHaveBeenCalledTimes(1);
      expect(btn.querySelector('.undo-icon')).not.toBeNull();
      expect(btn.querySelector('.action-label')!.textContent).toBe('Rückgängig');
    });
  });

  // Redo existierte als Funktion (`redoStack`, `moveController.redoMove`,
  // Tastaturkürzel `R`) aber nie als Button — der Listener fehlte zusammen mit
  // dem Markup, ohne das `updateUndoRedoButtons` in einen toten Zweig lief.
  describe('redo button', () => {
    it('liegt im ausgelieferten Markup neben Rückgängig', () => {
      const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
      expect(html).toContain('id="redo-btn"');
      const redo = html.indexOf('id="redo-btn"');
      const undo = html.indexOf('id="undo-btn"');
      expect(redo).toBeGreaterThan(undo);
      expect(redo - undo).toBeLessThan(2000);
    });

    it('clicking Wiederholen calls redoMove', () => {
      app.gameController.redoMove = vi.fn();
      document.body.insertAdjacentHTML(
        'beforeend',
        `<button id="redo-btn">
          <svg class="redo-icon"></svg>
          <span class="action-label">Wiederholen</span>
        </button>`
      );
      handler.init();
      const btn = document.getElementById('redo-btn')!;
      btn.click();
      expect(app.gameController.redoMove).toHaveBeenCalledTimes(1);
    });
  });

  describe('initContinueButton — autosave gating', () => {
    it('stays hidden when no autosave exists', () => {
      handler.init();
      const btn = document.getElementById('main-menu-continue-btn')!;
      expect(btn.classList.contains('hidden')).toBe(true);
    });

    it('becomes visible when an autosave exists', () => {
      localStorage.setItem('schach9x9_save_autosave', 'true');
      handler.init();
      const btn = document.getElementById('main-menu-continue-btn')!;
      expect(btn.classList.contains('hidden')).toBe(false);
    });

    it('clicking continue with no gameController inits classic then loads', async () => {
      localStorage.setItem('schach9x9_save_autosave', 'true');
      app.gameController = null;
      handler.init();
      await document.getElementById('main-menu-continue-btn')!.click();
      expect(app.init).toHaveBeenCalledWith(0, 'classic');
    });
  });

  describe('initMoreModesToggle — collapse/expand', () => {
    it('toggles aria-expanded and grid.hidden + is-collapsed', () => {
      handler.init();
      const toggle = document.getElementById('toggle-more-modes')!;
      const grid = document.getElementById('more-modes-grid')!;
      expect(toggle.getAttribute('aria-expanded')).toBe('false');
      expect(grid.hidden).toBe(true);
      toggle.click();
      expect(toggle.getAttribute('aria-expanded')).toBe('true');
      expect(grid.hidden).toBe(false);
      expect(grid.classList.contains('is-collapsed')).toBe(false);
    });
  });

  describe('info & statistics overlays', () => {
    it('info toggle shows and hides the overlay and mirrors the button state', () => {
      handler.init();
      const btn = document.getElementById('info-toggle-btn')!;
      const overlay = document.getElementById('info-overlay')!;

      btn.click();
      expect(overlay.classList.contains('hidden')).toBe(false);
      expect(btn.classList.contains('active')).toBe(true);

      btn.click();
      expect(overlay.classList.contains('hidden')).toBe(true);
      expect(btn.classList.contains('active')).toBe(false);
    });

    it('info close button hides the overlay and clears the toggle state', () => {
      handler.init();
      const btn = document.getElementById('info-toggle-btn')!;
      const overlay = document.getElementById('info-overlay')!;

      btn.click();
      expect(overlay.classList.contains('hidden')).toBe(false);
      document.getElementById('info-close-btn')!.click();
      expect(overlay.classList.contains('hidden')).toBe(true);
      expect(btn.classList.contains('active')).toBe(false);
    });

    it('info tabs switch the active pane', () => {
      handler.init();
      const historyBtn = document.querySelector<HTMLElement>('.tab-btn[data-tab="history"]')!;
      const logBtn = document.querySelector<HTMLElement>('.tab-btn[data-tab="log"]')!;

      logBtn.click();
      expect(logBtn.classList.contains('active')).toBe(true);
      expect(historyBtn.classList.contains('active')).toBe(false);
      expect(document.getElementById('tab-log')!.classList.contains('active')).toBe(true);
      expect(document.getElementById('tab-history')!.classList.contains('active')).toBe(false);

      historyBtn.click();
      expect(historyBtn.classList.contains('active')).toBe(true);
      expect(document.getElementById('tab-history')!.classList.contains('active')).toBe(true);
      expect(document.getElementById('tab-log')!.classList.contains('active')).toBe(false);
    });

    it('stats button delegates to showStatisticsOverlay and toggles back', async () => {
      const ui = await import('../../js/ui.js');
      handler.init();
      const btn = document.getElementById('stats-btn')!;
      const overlay = document.getElementById('stats-overlay')!;

      btn.click();
      expect(ui.showStatisticsOverlay).toHaveBeenCalledWith(app.game);
      expect(btn.classList.contains('active')).toBe(true);

      // Die echte showStatisticsOverlay entfernt `hidden` — hier simuliert:
      overlay.classList.remove('hidden');
      btn.click();
      expect(overlay.classList.contains('hidden')).toBe(true);
      expect(btn.classList.contains('active')).toBe(false);
    });

    it('stats close button hides the overlay and clears the toggle state', () => {
      handler.init();
      const btn = document.getElementById('stats-btn')!;
      const overlay = document.getElementById('stats-overlay')!;

      btn.click();
      overlay.classList.remove('hidden');
      expect(btn.classList.contains('active')).toBe(true);
      document.getElementById('stats-close-btn')!.click();
      expect(overlay.classList.contains('hidden')).toBe(true);
      expect(btn.classList.contains('active')).toBe(false);
    });
  });

  describe('settings toggles & leaderboard wiring', () => {
    it('ai opponent toggle restores the saved state on init', () => {
      localStorage.setItem('chess_ai_opponent', 'false');
      handler.init();
      const toggle = document.getElementById('ai-opponent-toggle') as HTMLInputElement;
      expect(toggle.checked).toBe(false);
    });

    it('ai opponent change persists the choice and applies it to the game', () => {
      handler.init();
      const toggle = document.getElementById('ai-opponent-toggle') as HTMLInputElement;
      expect(toggle.checked).toBe(true);

      toggle.click();
      expect(toggle.checked).toBe(false);
      expect(localStorage.getItem('chess_ai_opponent')).toBe('false');
      expect(app.game.isAI).toBe(false);

      toggle.click();
      expect(localStorage.getItem('chess_ai_opponent')).toBe('true');
      expect(app.game.isAI).toBe(true);
    });

    it('clock toggle restores, persists and updates visibility', () => {
      localStorage.setItem('chess_clock_enabled', 'true');
      handler.init();
      const toggle = document.getElementById('clock-toggle') as HTMLInputElement;
      expect(toggle.checked).toBe(true);

      toggle.click();
      expect(toggle.checked).toBe(false);
      expect(localStorage.getItem('chess_clock_enabled')).toBe('false');
      expect(app.game.clockEnabled).toBe(false);
      expect(app.gameController.updateClockVisibility).toHaveBeenCalled();
    });

    it('critical restart button reloads the page', () => {
      handler.init();
      document.getElementById('critical-restart-btn')!.click();
      expect((location as any).reload).toHaveBeenCalled();
    });

    it('leaderboard renders seeded entries, clears them and closes', async () => {
      const { leaderboardManager } = await import('../../js/leaderboard.js');
      leaderboardManager.add('win', 12, 'medium');

      handler.init();
      const overlay = document.getElementById('leaderboard-overlay')!;
      const list = document.getElementById('leaderboard-list')!;

      document.getElementById('leaderboard-btn')!.click();
      expect(overlay.classList.contains('hidden')).toBe(false);
      expect(list.innerHTML).toContain('12');
      expect(list.innerHTML).toContain('medium');

      document.getElementById('leaderboard-clear-btn')!.click();
      expect(leaderboardManager.getAll()).toEqual([]);
      expect(list.innerHTML).toContain('Noch keine');

      document.getElementById('leaderboard-close-btn')!.click();
      expect(overlay.classList.contains('hidden')).toBe(true);
    });
  });

  describe('help, draw, export, skin, auto-hint & puzzle handlers', () => {
    it('isInitialized flips after init', () => {
      expect(handler.isInitialized).toBe(false);
      handler.init();
      expect(handler.isInitialized).toBe(true);
    });

    it('help button shows the overlay and deactivates the menu, close hides it', () => {
      handler.init();
      const overlay = document.getElementById('help-overlay')!;
      const mainMenu = document.getElementById('main-menu')!;

      document.getElementById('help-btn')!.click();
      expect(overlay.classList.contains('hidden')).toBe(false);
      expect(mainMenu.classList.contains('active')).toBe(false);

      document.getElementById('close-help-btn')!.click();
      expect(overlay.classList.contains('hidden')).toBe(true);
    });

    it('draw buttons delegate accept and decline', () => {
      handler.init();
      document.getElementById('accept-draw-btn')!.click();
      expect(app.gameController.acceptDraw).toHaveBeenCalledTimes(1);
      document.getElementById('decline-draw-btn')!.click();
      expect(app.gameController.declineDraw).toHaveBeenCalledTimes(1);
    });

    it('gif export without moves only warns', async () => {
      const { showToast } = await import('../../js/ui/OverlayManager.js');
      handler.init();
      document.getElementById('export-gif-btn')!.click();
      expect(showToast).toHaveBeenCalledWith(expect.any(String), 'warning');
    });

    it('share button delegates to the game controller', async () => {
      handler.init();
      document.getElementById('share-position-btn')!.click();
      await vi.waitFor(() => expect(app.gameController.shareCurrentPosition).toHaveBeenCalled());
    });

    it('skin menu select syncs the display select and applies the skin', async () => {
      const { setPieceSkin } = await import('../../js/chess-pieces.js');
      handler.init();
      const menu = document.getElementById('skin-selector-menu') as HTMLSelectElement;
      const display = document.getElementById('skin-selector') as HTMLSelectElement;

      menu.value = 'neon';
      menu.dispatchEvent(new Event('change'));

      expect(display.value).toBe('neon');
      expect(setPieceSkin).toHaveBeenCalledWith('neon');
      expect(app.game._forceFullRender).toBe(true);
    });

    it('auto-hint boxes restore, sync and persist', async () => {
      const { showToast } = await import('../../js/ui/OverlayManager.js');
      localStorage.setItem('auto_hint_blunder', 'true');
      handler.init();
      const boxes = document.querySelectorAll<HTMLInputElement>('#auto-hint-blunder');
      expect([...boxes].every(b => b.checked)).toBe(true);

      boxes[0].click();
      expect(localStorage.getItem('auto_hint_blunder')).toBe('false');
      expect([...boxes].every(b => !b.checked)).toBe(true);
      expect(showToast).toHaveBeenCalled();
    });

    it('puzzle random button delegates, hint selects the solution move', async () => {
      const ui = await import('../../js/ui.js');
      handler.init();

      document.getElementById('puzzle-random-btn')!.click();
      expect(app.gameController.randomPuzzle).toHaveBeenCalledTimes(1);

      app.game.puzzleState = {
        active: true,
        solution: [{ from: { r: 6, c: 4 }, to: { r: 4, c: 4 } }],
        currentMoveIndex: 0,
      };
      app.game.board = Array(9)
        .fill(null)
        .map(() => Array(9).fill(null));
      app.game.board[6][4] = { type: 'p', color: 'white' };
      app.game.getValidMoves = vi.fn(() => [{ r: 4, c: 4 }]);
      vi.mocked(ui.renderBoard).mockClear();

      document.getElementById('puzzle-hint-btn')!.click();
      expect(app.game.selectedSquare).toEqual({ r: 6, c: 4 });
      expect(app.game.validMoves).toEqual([{ r: 4, c: 4 }]);
      expect(ui.renderBoard).toHaveBeenCalledWith(app.game);
    });

    it('puzzle hint does nothing outside an active puzzle', async () => {
      const ui = await import('../../js/ui.js');
      handler.init();
      vi.mocked(ui.renderBoard).mockClear();

      document.getElementById('puzzle-hint-btn')!.click();
      expect(ui.renderBoard).not.toHaveBeenCalled();
    });

    it('overflow backdrop closes the menu and the mobile shop', () => {
      handler.init();
      const more = document.getElementById('action-more-btn')!;
      const menu = document.getElementById('action-overflow-menu')!;
      more.click();
      expect(menu.classList.contains('hidden')).toBe(false);

      const shop = document.getElementById('shop-panel')!;
      shop.classList.remove('hidden');
      document.getElementById('sheet-backdrop')!.click();

      expect(menu.classList.contains('hidden')).toBe(true);
      expect(app.gameController.showShop).toHaveBeenCalledWith(false);
    });
  });

  describe('language select, reporter getGame and startMode failure', () => {
    it('language select applies a valid locale and refreshes status, ignores invalid values', async () => {
      const { setLocale } = await import('../../js/i18n.js');
      const ui = await import('../../js/ui.js');
      handler.init();
      const select = document.getElementById('language-select') as HTMLSelectElement;
      try {
        select.value = 'en';
        select.dispatchEvent(new Event('change'));
        expect(document.documentElement.lang).toBe('en');
        expect(ui.updateStatus).toHaveBeenCalledWith(app.game);

        vi.mocked(ui.updateStatus).mockClear();
        select.value = 'xx';
        select.dispatchEvent(new Event('change'));
        expect(ui.updateStatus).not.toHaveBeenCalled();
      } finally {
        setLocale('de');
      }
    });

    it('reporter copy flow reaches the bound getGame', async () => {
      const { showToast } = await import('../../js/ui/OverlayManager.js');
      handler.init();

      document.getElementById('report-issue-btn')!.click();
      const overlay = document.getElementById('issue-report-overlay')!;
      expect(overlay.classList.contains('hidden')).toBe(false);

      (document.getElementById('issue-report-detail') as HTMLTextAreaElement).value =
        'Die Sonne blendet auf der Startseite.';
      document.getElementById('issue-report-copy')!.click();
      await vi.waitFor(() => expect(showToast).toHaveBeenCalled());
    });

    it('logs when app init rejects from a mode card', async () => {
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      document.body.insertAdjacentHTML(
        'beforeend',
        '<div id="generic-modal" class="hidden"><h2 id="modal-title"></h2><div id="modal-message"></div><div id="modal-actions"></div></div>'
      );
      (app.init as any).mockRejectedValueOnce(new Error('boom'));
      handler.init();

      document.querySelector<HTMLElement>('[data-init-mode="classic"]')!.click();
      const buttons = [...document.querySelectorAll('#modal-actions button')];
      (buttons.find(b => b.textContent === 'Sofort spielen') as HTMLButtonElement).click();

      await vi.waitFor(() =>
        expect(errSpy).toHaveBeenCalledWith('[DOMHandler] App init failed:', expect.any(Error))
      );
      errSpy.mockRestore();
    });
  });
});
