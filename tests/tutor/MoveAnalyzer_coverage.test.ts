import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as MoveAnalyzer from '../../js/tutor/MoveAnalyzer.js';
import * as aiEngine from '../../js/aiEngine.js';
import { de } from '../../js/i18n.js';
import { detectFairyPatterns } from '../../js/tutor/TacticsDetector.js';
import { PHASES } from '../../js/gameEngine.js';

// Mock dependencies
vi.mock('../../js/tutor/TacticsDetector.js', () => ({
  detectThreatsAfterMove: vi.fn().mockReturnValue([]),
  isTactical: vi.fn().mockReturnValue(false),
  detectTacticalPatterns: vi.fn().mockReturnValue([]),
  detectFairyPatterns: vi.fn().mockReturnValue([]),
}));

vi.mock('../../js/aiEngine.js', () => ({
  evaluatePosition: vi.fn(),
  getTopMoves: vi.fn().mockResolvedValue([]),
  // The pre-move penalty now runs a static exchange evaluation on the simulated
  // position instead of summing the raw value of every attacked piece.
  getAllThreats: vi.fn().mockReturnValue([]),
  see: vi.fn().mockReturnValue(0),
  convertBoardToInt: vi.fn().mockReturnValue(new Int8Array(81)),
  COLOR_WHITE: 16,
  COLOR_BLACK: 32,
}));

describe('MoveAnalyzer Coverage', () => {
  let mockGame: any;

  beforeEach(() => {
    mockGame = {
      kiMentorEnabled: true,
      phase: PHASES.PLAY,
      board: Array(9)
        .fill(null)
        .map(() => Array(9).fill(null)),
      mentorLevel: 'STANDARD',
      stats: { accuracies: [] },
      moveController: { undoMove: vi.fn() },
      turn: 'white',
    };

    vi.clearAllMocks();
  });

  describe('analyzePlayerMovePreExecution', () => {
    it('should return null if mentor is disabled', async () => {
      mockGame.kiMentorEnabled = false;
      const result = await MoveAnalyzer.analyzePlayerMovePreExecution(mockGame, {
        from: { r: 0, c: 0 },
        to: { r: 1, c: 1 },
      });
      expect(result).toBeNull();
    });

    it('should return analysis if move creates significant drop', async () => {
      // Setup piece
      mockGame.board[0][0] = { type: 'p', color: 'white' };
      const move = { from: { r: 0, c: 0 }, to: { r: 1, c: 0 } };

      // Mock evaluations: Current = 100, New = -500 (Drop of 600)
      vi.mocked(aiEngine.evaluatePosition)
        .mockResolvedValueOnce(100) // Current
        .mockResolvedValueOnce(-500); // New

      const result = await MoveAnalyzer.analyzePlayerMovePreExecution(mockGame, move);

      expect(result).not.toBeNull();
      expect((result as any).scoreDiff).toBeLessThan(-100);
      expect((result as any).warnings.length).toBeGreaterThan(0);
    });

    it('should not return analysis for good moves', async () => {
      mockGame.board[0][0] = { type: 'p', color: 'white' };
      const move = { from: { r: 0, c: 0 }, to: { r: 1, c: 0 } };

      // Stable evaluation
      vi.mocked(aiEngine.evaluatePosition).mockResolvedValueOnce(100).mockResolvedValueOnce(100);

      const result = await MoveAnalyzer.analyzePlayerMovePreExecution(mockGame, move);
      expect(result).toBeNull();
    });
  });

  describe('analyzeStrategicValue', () => {
    it('should detect center control', () => {
      mockGame.board[1][4] = { type: 'p', color: 'white' };
      const move = { from: { r: 1, c: 4 }, to: { r: 4, c: 4 } }; // Move to center (4,4)

      const analytics = MoveAnalyzer.analyzeStrategicValue(mockGame, move);
      expect(analytics).toEqual(
        expect.arrayContaining([expect.objectContaining({ type: 'center_control' })])
      );
    });

    it('should detect piece development', () => {
      // Knight from home row (8) to f6-ish
      mockGame.board[8][1] = { type: 'n', color: 'white' };
      const move = { from: { r: 8, c: 1 }, to: { r: 6, c: 2 } };

      const analytics = MoveAnalyzer.analyzeStrategicValue(mockGame, move);
      expect(analytics).toEqual(
        expect.arrayContaining([expect.objectContaining({ type: 'development' })])
      );
    });
  });

  describe('checkBlunder', () => {
    it('should add accuracy stats', async () => {
      const tutorController = { showBlunderWarning: vi.fn() };
      const moveRecord = {
        from: { r: 0, c: 0 },
        to: { r: 1, c: 1 },
        evalScore: 100,
        piece: { color: 'white', type: 'p' },
      } as any;
      mockGame.lastEval = 100;

      await MoveAnalyzer.checkBlunder(mockGame, tutorController, moveRecord);

      expect(mockGame.stats.accuracies.length).toBe(1);
    });

    it('should trigger blunder warning on large drop', async () => {
      const tutorController = { showBlunderWarning: vi.fn() };
      const moveRecord = {
        from: { r: 0, c: 0 },
        to: { r: 1, c: 1 },
        evalScore: -400, // Current eval (bad)
        piece: { color: 'white', type: 'p' },
      } as any;
      mockGame.lastEval = 100; // Previous eval (good) -> Drop of 500

      await MoveAnalyzer.checkBlunder(mockGame, tutorController, moveRecord);

      expect(tutorController.showBlunderWarning).toHaveBeenCalled();
    });

    it('draws the better-move arrow on a blunder', async () => {
      const tutorController = { showBlunderWarning: vi.fn() };
      mockGame.board[1][1] = { type: 'p', color: 'white', hasMoved: true };
      mockGame.board[0][1] = { type: 'p', color: 'white', hasMoved: false };
      mockGame.arrowRenderer = {
        drawArrow: vi.fn(),
        clearArrows: vi.fn(),
        updateCellSize: vi.fn(),
      };
      vi.mocked(aiEngine.getTopMoves).mockResolvedValue([
        { move: { from: { r: 0, c: 1 }, to: { r: 2, c: 1 } }, score: 80 },
      ] as never);
      const moveRecord = {
        from: { r: 0, c: 0 },
        to: { r: 1, c: 1 },
        evalScore: -400,
        piece: { color: 'white', type: 'p' },
      } as any;
      mockGame.lastEval = 100;

      await MoveAnalyzer.checkBlunder(mockGame, tutorController, moveRecord);

      expect(mockGame.arrowRenderer.updateCellSize).toHaveBeenCalled();
      expect(mockGame.arrowRenderer.clearArrows).toHaveBeenCalled();
      expect(mockGame.arrowRenderer.drawArrow).toHaveBeenCalledWith(0, 1, 2, 1, 'green');
    });

    it('auto-hint toast fires on blunder when enabled', async () => {
      localStorage.setItem('auto_hint_blunder', 'true');
      try {
        const tutorController = { showBlunderWarning: vi.fn() };
        mockGame.board[1][1] = { type: 'p', color: 'white', hasMoved: true };
        mockGame.board[0][1] = { type: 'p', color: 'white', hasMoved: false };
        vi.mocked(aiEngine.getTopMoves).mockResolvedValue([
          { move: { from: { r: 0, c: 1 }, to: { r: 2, c: 1 } }, score: 80 },
        ] as never);
        const moveRecord = {
          from: { r: 0, c: 0 },
          to: { r: 1, c: 1 },
          evalScore: -400,
          piece: { color: 'white', type: 'p' },
        } as any;
        mockGame.lastEval = 100;

        await MoveAnalyzer.checkBlunder(mockGame, tutorController, moveRecord);

        expect(document.body.textContent).toContain('Auto-Hinweis');
        expect(document.body.textContent).toContain('Besser wäre');
      } finally {
        localStorage.removeItem('auto_hint_blunder');
      }
    });
  });

  describe('buildTutorSummary fallbacks', () => {
    it('skips empty and duplicate reasons and caps at two', () => {
      const summary = MoveAnalyzer.buildTutorSummary({
        tacticalExplanations: [undefined, '  ', ' Erster  Zug ', 'Erster Zug', 'Zweiter'],
        warnings: ['Dritte Warnung'],
        strategicExplanations: [],
      } as any);
      expect(summary).toBe('Erster Zug · Zweiter');
    });

    it.each([
      ['brilliant', 'tutor.quality.tacticalIdee'],
      ['best', 'tutor.quality.bestMove'],
      ['excellent', 'tutor.quality.excellent'],
      ['good', 'tutor.quality.good'],
      ['inaccuracy', 'tutor.quality.inaccuracy'],
      ['mistake', 'tutor.quality.mistake'],
      ['blunder', 'tutor.quality.blunder'],
      ['something-else', 'tutor.quality.normal'],
    ])('category %s falls back to %s', (category, key) => {
      expect(MoveAnalyzer.buildTutorSummary({ category } as any)).toBe(de[key as keyof typeof de]);
    });
  });

  describe('fairy headline, king-in-check warning and panel fade', () => {
    it('puts the fairy explanation first and asks to use the piece', () => {
      vi.mocked(detectFairyPatterns).mockReturnValueOnce([
        {
          type: 'archbishop_fork',
          pieceType: 'a',
          pieceName: 'Erzbischof',
          explanation: 'FAIRY-EXPL',
          targets: [{ r: 1, c: 1 }],
        },
      ] as never);
      mockGame.board[5][4] = { type: 'p', color: 'white', hasMoved: true };

      const result = MoveAnalyzer.analyzeMoveWithExplanation(
        mockGame,
        { from: { r: 6, c: 4 }, to: { r: 5, c: 4 } },
        0,
        0
      );

      expect(result.tacticalExplanations[0]).toBe('FAIRY-EXPL');
      expect(result.questions).toContain(
        (de['tutor.questionUsePiece'] as string).replace('{piece}', 'Erzbischof')
      );
    });

    it('warns when the own king is in check after the move', () => {
      mockGame.board[5][4] = { type: 'p', color: 'white', hasMoved: true };
      mockGame.isInCheck = vi.fn().mockReturnValue(true);

      const result = MoveAnalyzer.analyzeMoveWithExplanation(
        mockGame,
        { from: { r: 6, c: 4 }, to: { r: 5, c: 4 } },
        0,
        0
      );

      expect(result.warnings).toContain(de['tutor.warnKingInCheck']);
    });

    it('feedback panel fades after the keep time and clears highlights', async () => {
      vi.useFakeTimers();
      try {
        document.body.innerHTML = '<div class="cell better-move-from"></div>';
        const analysis: any = {
          category: 'normal',
          qualityLabel: 'Zug!',
          summary: 'Ok',
          betterMove: { from: { r: 6, c: 4 }, to: { r: 4, c: 4 }, notation: 'e3e5' },
        };

        MoveAnalyzer.showTutorMoveFeedback(analysis);
        const panel = document.getElementById('tutor-feedback')!;
        expect(panel).toBeTruthy();

        await vi.advanceTimersByTimeAsync(12400);

        expect(panel.hidden).toBe(true);
        expect(document.querySelector('.cell')!.classList.contains('better-move-from')).toBe(false);
      } finally {
        vi.useRealTimers();
        document.body.innerHTML = '';
      }
    });
  });
});
