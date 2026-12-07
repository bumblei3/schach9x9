import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as TutorUI from '../../js/ui/TutorUI.js';
import { setLocale } from '../../js/i18n.js';

vi.mock('../../js/ui/ShopUI.js', () => ({
  updateShopUI: vi.fn(),
}));

describe('TutorUI Coverage', () => {
  let mockGame: any;
  let container: any;

  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <div id="generic-modal" class="hidden">
        <div id="modal-title"></div>
        <div id="modal-message"></div>
        <div id="modal-actions"></div>
      </div>
      <div id="tutor-recommendations-container"></div>
      <button id="toggle-tutor-recommendations" data-initialized="false"></button>
      <div id="tutor-recommendations-section"></div>
    `;
    container = document.getElementById('tutor-recommendations-container');

    // Mock Game
    mockGame = {
      phase: 'PLAY',
      tutorController: {
        getSetupTemplates: vi.fn().mockReturnValue([
          {
            id: 'defensive',
            name: 'Defensive Festung',
            pieces: ['r', 'k', 'r'],
            isRecommended: true,
            description: 'Stabil',
          },
        ]),
        getTutorHints: vi.fn().mockResolvedValue([]),
        applySetupTemplate: vi.fn(),
      },
      getTutorHints: vi.fn().mockResolvedValue([]), // Required by TutorUI logic line 304
      turn: 'white',
      initialPoints: 40,
      analyzeMoveWithExplanation: vi.fn(),
      executeMove: vi.fn(),
      arrowRenderer: { clearArrows: vi.fn(), highlightMoves: vi.fn() },
    };

    vi.clearAllMocks();
  });

  describe('updateTutorRecommendations (Setup Header)', () => {
    it('should display templates in setup phase', () => {
      mockGame.phase = 'SETUP_WHITE_PIECES';

      TutorUI.updateTutorRecommendations(mockGame);

      expect(container.children.length).toBeGreaterThan(0);
      expect(container.innerHTML).toContain('Defensive Festung');
      expect(mockGame.tutorController.getSetupTemplates).toHaveBeenCalled();
    });

    it('should hide section if not in setup phase', () => {
      mockGame.phase = 'PLAY';
      const section = document.getElementById('tutor-recommendations-section');

      TutorUI.updateTutorRecommendations(mockGame);

      expect(section!.classList.contains('hidden')).toBe(true);
    });

    it('should handle template click', () => {
      mockGame.phase = 'SETUP_WHITE_PIECES';
      TutorUI.updateTutorRecommendations(mockGame);

      const card = container.querySelector('.setup-template-card') as HTMLElement;
      card.click();

      expect(mockGame.tutorController.applySetupTemplate).toHaveBeenCalledWith('defensive');
    });
  });

  describe('showTutorSuggestions - Setup Overlay', () => {
    it('should show overlay with setups if in setup phase', async () => {
      mockGame.phase = 'SETUP_WHITE_PIECES';

      await TutorUI.showTutorSuggestions(mockGame);

      const overlay = document.getElementById('tutor-overlay')!;
      expect(overlay).not.toBeNull();
      expect(overlay.classList.contains('hidden')).toBe(false);
      expect(overlay.innerHTML).toContain('Defensive Festung');
    });

    it('should handle template click in overlay', async () => {
      mockGame.phase = 'SETUP_WHITE_PIECES';
      await TutorUI.showTutorSuggestions(mockGame);

      const overlay = document.getElementById('tutor-overlay');
      expect(overlay).not.toBeNull();
      expect(overlay!.classList.contains('hidden')).toBe(false);

      const card = document.querySelector('#tutor-hints-body .setup-template-card') as HTMLElement;
      expect(card).not.toBeNull();
      card.click();

      // Kein natives `confirm()` mehr: die App zeigt ihr eigenes Modal.
      const primary = document.querySelector('#modal-actions .btn-primary') as HTMLElement;
      expect(primary).not.toBeNull();
      primary.click();

      expect(mockGame.tutorController.applySetupTemplate).toHaveBeenCalledWith('defensive');
    });

    it('close button hides the setup overlay', async () => {
      mockGame.phase = 'SETUP_WHITE_PIECES';
      await TutorUI.showTutorSuggestions(mockGame);

      const overlay = document.getElementById('tutor-overlay')!;
      expect(overlay.classList.contains('hidden')).toBe(false);

      document.getElementById('close-tutor-btn')!.click();
      expect(overlay.classList.contains('hidden')).toBe(true);
    });

    it('setup overlay and apply modal follow the locale (en)', async () => {
      setLocale('en');
      try {
        mockGame.phase = 'SETUP_WHITE_PIECES';
        await TutorUI.showTutorSuggestions(mockGame);

        const overlay = document.getElementById('tutor-overlay')!;
        expect(overlay.getAttribute('aria-label')).toBe('Setup templates');
        expect(overlay.innerHTML).toContain('🏗️ Setup templates');
        expect(overlay.innerHTML).not.toContain('Aufstellungs-Vorlagen');

        const card = document.querySelector(
          '#tutor-hints-body .setup-template-card'
        ) as HTMLElement;
        card.click();

        expect(document.getElementById('modal-title')!.textContent).toBe(
          'Apply setup "Defensive Festung"?'
        );
        const buttons = [...document.querySelectorAll('#modal-actions button')].map(
          b => b.textContent
        );
        expect(buttons).toContain('Apply');
        expect(buttons).toContain('Cancel');
        expect(buttons).not.toContain('Anwenden');
        expect(buttons).not.toContain('Abbrechen');
      } finally {
        setLocale('de');
      }
    });

    it('renders raw piece letters when no SVG exists for a piece', async () => {
      const prevSvgs = (window as any).PIECE_SVGS;
      (window as any).PIECE_SVGS = { white: { r: '<svg>r</svg>' } };
      try {
        mockGame.phase = 'SETUP_WHITE_PIECES';
        mockGame.tutorController.getSetupTemplates.mockReturnValue([
          {
            id: 'mixed',
            name: 'Gemischt',
            pieces: ['r', 'x'],
            isRecommended: false,
            description: 'Test',
          },
        ]);

        await TutorUI.showTutorSuggestions(mockGame);

        const body = document.getElementById('tutor-hints-body')!;
        expect(body.innerHTML).toContain('template-piece-icon');
        expect(body.textContent).toContain('x');
      } finally {
        (window as any).PIECE_SVGS = prevSvgs;
      }
    });
  });

  describe('showTutorSuggestions - hints path', () => {
    it('renders tactics highlights of a hint', async () => {
      mockGame.phase = 'PLAY';

      await TutorUI.showTutorSuggestions(mockGame, [
        {
          notation: 'Sf3',
          move: { from: { r: 7, c: 6 }, to: { r: 5, c: 5 } },
          analysis: {
            category: 'best',
            qualityLabel: 'Stark',
            tacticalExplanations: [],
            strategicExplanations: [],
          },
          tacticsHighlight: ['Gabel auf f7'],
        } as any,
      ]);

      const body = document.getElementById('tutor-hints-body')!;
      expect(body.textContent).toContain('Gabel auf f7');
      expect(document.getElementById('tutor-overlay')!.classList.contains('hidden')).toBe(false);
    });
  });
});
