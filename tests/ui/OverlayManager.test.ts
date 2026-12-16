import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
// Mock BoardRenderer
vi.mock('../../js/ui/BoardRenderer.js', () => ({
  renderBoard: vi.fn(),
}));

// Mock SoundManager
vi.mock('../../js/sounds.js', () => ({
  soundManager: {
    playPromotion: vi.fn(),
    enabled: true,
  },
}));

const OverlayManager = await import('../../js/ui/OverlayManager.js');
const { renderBoard } = await import('../../js/ui/BoardRenderer.js');

describe('OverlayManager', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="generic-modal" class="hidden">
        <div id="modal-title"></div>
        <div id="modal-message"></div>
        <div id="modal-actions"></div>
      </div>
      <div id="promotion-overlay" class="hidden">
        <div id="promotion-options"></div>
      </div>
      <div id="puzzle-overlay" class="hidden">
        <div id="puzzle-title"></div>
        <div id="puzzle-description"></div>
        <div id="puzzle-status"></div>
        <button id="puzzle-next-btn" class="hidden"></button>
        <button id="puzzle-exit-btn" class="hidden"></button>
      </div>
    `;

    const PIECE_SVGS = {
      white: {
        e: '<svg>we</svg>',
        q: '<svg>wq</svg>',
        r: '<svg>wr</svg>',
        b: '<svg>wb</svg>',
        n: '<svg>wn</svg>',
        c: '<svg>wc</svg>',
        a: '<svg>wa</svg>',
        k: '<svg>wk</svg>',
        p: '<svg>wp</svg>',
        j: '<svg>wj</svg>',
      } as any,
      black: {
        e: '<svg>be</svg>',
        q: '<svg>bq</svg>',
        r: '<svg>br</svg>',
        b: '<svg>bb</svg>',
        n: '<svg>bn</svg>',
        c: '<svg>bc</svg>',
        a: '<svg>ba</svg>',
        k: '<svg>bk</svg>',
        p: '<svg>bp</svg>',
        j: '<svg>bj</svg>',
      } as any,
    };

    (window as any).PIECE_SVGS = PIECE_SVGS;

    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('showModal / closeModal', () => {
    test('showModal displays modal with title and message', () => {
      OverlayManager.showModal('Test Title', 'Test Message');

      const modal = document.getElementById('generic-modal');
      expect(modal!.classList.contains('hidden')).toBe(false);
      expect(document.getElementById('modal-title')!.textContent).toBe('Test Title');
      expect(document.getElementById('modal-message')!.textContent).toBe('Test Message');
    });

    test('showModal adds action buttons', () => {
      const callback = vi.fn();
      OverlayManager.showModal('Title', 'Msg', [
        { text: 'OK', class: 'btn-primary', callback },
        { text: 'Cancel', class: 'btn-secondary' },
      ]);

      const actions = document.getElementById('modal-actions');
      expect(actions!.children.length).toBe(2);
      expect(actions!.children[0].textContent).toBe('OK');

      // Click button
      (actions!.children[0] as HTMLElement).click();
      expect(callback).toHaveBeenCalled();
      expect(document.getElementById('generic-modal')!.classList.contains('hidden')).toBe(true);
    });

    test('closeModal hides modal', () => {
      OverlayManager.showModal('Title', 'Msg');
      OverlayManager.closeModal();
      expect(document.getElementById('generic-modal')!.classList.contains('hidden')).toBe(true);
    });

    test('showModal returns early if elements missing', () => {
      document.body.innerHTML = '';
      OverlayManager.showModal('Title', 'Msg'); // Should not throw
    });
  });

  describe('showPromotionUI', () => {
    test('bietet im normalen 8×8 nur die regulären Figuren an', () => {
      const offered = (mode: string) => {
        const board = Array.from({ length: 9 }, () => Array(9).fill(null));
        board[0][0] = { type: 'p', color: 'white' };
        OverlayManager.showPromotionUI({ board, mode } as any, 0, 0, 'white', {} as any);
        return [...document.querySelectorAll<HTMLElement>('#promotion-options .promotion-option')]
          .map(button => button.dataset.piece)
          .sort();
      };
      expect(offered('standard8x8')).toEqual(['b', 'n', 'q', 'r']);
      expect(offered('upgrade8x8')).toEqual(['a', 'b', 'c', 'e', 'n', 'q', 'r']);
      expect(offered('classic')).toEqual(['a', 'b', 'c', 'e', 'n', 'q', 'r']);
    });

    test('displays promotion options', () => {
      const game = {
        board: Array(9)
          .fill(null)
          .map(() => Array(9).fill(null)),
        log: vi.fn(),
      };
      game.board[0][0] = { type: 'p', color: 'white' };

      const callback = vi.fn();
      OverlayManager.showPromotionUI(
        game as any,
        0,
        0,
        'white',
        { from: { r: 0, c: 0 }, to: { r: 0, c: 0 } },
        callback
      );

      const overlay = document.getElementById('promotion-overlay');
      expect(overlay!.classList.contains('hidden')).toBe(false);

      const options = document.getElementById('promotion-options');
      expect(options!.children.length).toBe(7); // e, q, c, a, r, b, n
    });

    test('clicking promotion option updates piece', () => {
      const game = {
        board: Array(9)
          .fill(null)
          .map(() => Array(9).fill(null)),
        log: vi.fn(),
      };
      game.board[0][0] = { type: 'p', color: 'white' };
      const moveRecord = { from: { r: 0, c: 0 }, to: { r: 0, c: 0 } };
      const callback = vi.fn();

      OverlayManager.showPromotionUI(game as any, 0, 0, 'white', moveRecord, callback);

      // Options are sorted by cost descending: e(12), q(9), c(8), a(7), r(5), b(3), n(3)
      // Click second option (q = Dame)
      const options = document.getElementById('promotion-options');
      (options!.children[1] as HTMLElement).click();

      expect(game.board[0][0].type).toBe('q');
      expect((moveRecord as any).specialMove).toEqual({ type: 'promotion', promotedTo: 'q' });
      expect(game.log).toHaveBeenCalled();
      expect(renderBoard).toHaveBeenCalled();
      expect(callback).toHaveBeenCalled();
      expect(document.getElementById('promotion-overlay')!.classList.contains('hidden')).toBe(true);
    });

    test('returns early if overlay missing', () => {
      document.body.innerHTML = '';
      OverlayManager.showPromotionUI(
        {} as any,
        0,
        0,
        'white',
        { from: { r: 0, c: 0 }, to: { r: 0, c: 0 } },
        vi.fn()
      ); // Should not throw
    });
  });

  describe('Puzzle Overlay', () => {
    test('showPuzzleOverlay displays puzzle info', () => {
      const puzzle = {
        id: 'p1',
        title: 'Puzzle 1',
        description: 'Find the best move',
        difficulty: 'easy',
        solution: [],
      };
      OverlayManager.showPuzzleOverlay(puzzle);

      const overlay = document.getElementById('puzzle-overlay')!;
      expect(overlay.classList.contains('hidden')).toBe(false);
      expect(document.getElementById('puzzle-title')!.textContent).toBe('Puzzle 1');
      expect(document.getElementById('puzzle-description')!.textContent).toBe('Find the best move');
      expect(document.getElementById('puzzle-status')!.textContent).toBe('Weiß am Zug');
      expect(document.getElementById('puzzle-next-btn')!.classList.contains('hidden')).toBe(true);
      expect(document.getElementById('puzzle-exit-btn')!.classList.contains('hidden')).toBe(false);
    });

    test('hidePuzzleOverlay hides overlay', () => {
      document.getElementById('puzzle-overlay')!.classList.remove('hidden');
      OverlayManager.hidePuzzleOverlay();
      expect(document.getElementById('puzzle-overlay')!.classList.contains('hidden')).toBe(true);
    });

    test('updatePuzzleStatus updates message and class', () => {
      OverlayManager.updatePuzzleStatus('error', 'Wrong move!');
      const status = document.getElementById('puzzle-status')!;
      expect(status.textContent).toBe('Wrong move!');
      expect(status.className).toContain('error');
    });

    test('updatePuzzleStatus shows next button on success', () => {
      OverlayManager.updatePuzzleStatus('success', 'Solved!');
      expect(document.getElementById('puzzle-next-btn')!.classList.contains('hidden')).toBe(false);
    });

    test('updatePuzzleStatus keeps next hidden when showNext is false', () => {
      const nextBtn = document.getElementById('puzzle-next-btn')!;
      nextBtn.classList.remove('hidden');
      OverlayManager.updatePuzzleStatus('success', 'Heute gelöst', false);
      expect(nextBtn.classList.contains('hidden')).toBe(true);
    });

    test('showPuzzleOverlay returns early if overlay missing', () => {
      document.body.innerHTML = '';
      OverlayManager.showPuzzleOverlay({
        id: 'x',
        title: 'X',
        description: 'Y',
        difficulty: 'easy',
        solution: [],
      }); // Should not throw
    });
  });

  describe('showToast', () => {
    test('creates toast container if missing', () => {
      expect(document.getElementById('toast-container')).toBeNull();
      OverlayManager.showToast('Test message');
      expect(document.getElementById('toast-container')).not.toBeNull();
    });

    test('displays toast with correct type via NotificationUI', () => {
      OverlayManager.showToast('Success!', 'success');
      const container = document.getElementById('toast-container')!;
      const toast = container.querySelector('.toast-notification')!;
      expect(toast.classList.contains('toast-success')).toBe(true);
      // Icon lives in its own node; message is rendered as text
      expect(toast.querySelector('.toast-message')?.textContent).toBe('Success!');
    });

    test('maps legacy "neutral" type to info', () => {
      OverlayManager.showToast('Neutral', 'neutral');
      const toast = document.querySelector('.toast-notification')!;
      expect(toast.classList.contains('toast-info')).toBe(true);
    });

    test('toast gets hiding class after timeout', () => {
      OverlayManager.showToast('Fading...');
      const toast = document.querySelector('.toast-notification')!;
      expect(toast).not.toBeNull();

      // Default NotificationUI duration is 3000ms
      vi.advanceTimersByTime(3000);
      expect(toast.classList.contains('hiding')).toBe(true);
    });
  });

  describe('edge cases', () => {
    test('promotion UI logs missing SVGs, still renders and focuses the first recommended option', () => {
      (window as any).PIECE_SVGS = { white: {}, black: {} };
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        const game = {
          board: Array(9)
            .fill(null)
            .map(() => Array(9).fill(null)),
          log: vi.fn(),
        };
        game.board[0][0] = { type: 'p', color: 'white' };

        OverlayManager.showPromotionUI(
          game as any,
          0,
          0,
          'white',
          { from: { r: 0, c: 0 }, to: { r: 0, c: 0 } },
          vi.fn()
        );

        expect(errSpy).toHaveBeenCalledWith(expect.stringContaining('Missing SVG'));
        expect(document.querySelectorAll('.promotion-option').length).toBe(7);
        const first = document.querySelector('.promotion-option.recommended') as HTMLElement;
        expect(first).not.toBeNull();
        expect(document.activeElement).toBe(first);
      } finally {
        errSpy.mockRestore();
      }
    });

    test('showPuzzleOverlay fills the difficulty line when the element exists', () => {
      document
        .getElementById('puzzle-overlay')!
        .insertAdjacentHTML('beforeend', '<div id="puzzle-difficulty">unset</div>');

      OverlayManager.showPuzzleOverlay({
        id: 'x',
        title: 'X',
        description: 'Y',
        difficulty: 'easy',
        solution: [],
      } as any);

      const diffEl = document.getElementById('puzzle-difficulty')!;
      expect(diffEl.textContent).not.toBe('unset');
      expect(diffEl.textContent!.length).toBeGreaterThan(0);
    });

    test('showCampaignVictoryModal renders analysis and animates the stars', async () => {
      await import('../../js/ui/ui_effects.js'); // Modul vorab laden (Cache), damit der Delay-Callback unten deterministisch feuert
      await OverlayManager.showCampaignVictoryModal('Kapitel 7', 2, [], {
        accuracy: 85,
        advice: 'Stark gespielt.',
      });

      expect(document.getElementById('modal-title')!.textContent).toBe('Sieg!');
      const message = document.getElementById('modal-message')!.innerHTML;
      expect(message).toContain('Kapitel 7');
      expect(message).toContain('85%');
      expect(message).toContain('Stark gespielt.');

      await vi.advanceTimersByTimeAsync(150);
      const stars = [...document.querySelectorAll('.victory-star-anim')].map(
        s => s.textContent
      );
      expect(stars).toEqual(['★', '★', '☆']);
    });

    test('showCampaignVictoryModal without analysis omits the summary block', async () => {
      await OverlayManager.showCampaignVictoryModal('Kapitel 3', 1);

      const message = document.getElementById('modal-message')!.innerHTML;
      expect(message).toContain('Kapitel 3');
      expect(message).not.toContain('Genauigkeit');

      await vi.advanceTimersByTimeAsync(150);
      const stars = [...document.querySelectorAll('.victory-star-anim')].map(
        s => s.textContent
      );
      expect(stars).toEqual(['★', '☆', '☆']);
    });
  });
});
