import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { animateCheck, animateCheckmate } from '../../js/ui.js';
import * as AIEngine from '../../js/aiEngine.js';
import { confettiSystem } from '../../js/effects.js';

vi.mock('../../js/aiEngine.js', () => ({
  findKing: vi.fn(),
}));

vi.mock('../../js/effects.js', () => ({
  confettiSystem: {
    spawn: vi.fn(),
  },
}));

describe('UI Orchestrator - Animation Tests', () => {
  let mockGame: any;
  let elementMock: any;

  beforeEach(() => {
    mockGame = { board: [] };

    // Clear mock calls
    vi.mocked(confettiSystem.spawn).mockClear();

    // Mock DOM elements
    elementMock = {
      classList: {
        add: vi.fn(),
        remove: vi.fn(),
      },
      querySelector: vi.fn(() => null),
    };

    vi.spyOn(document, 'querySelector').mockImplementation(() => elementMock);
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('animateCheck', () => {
    it('should add in-check and flashing class to king cell when check occurs', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue({ r: 4, c: 4 });

      animateCheck(mockGame, 'white');

      expect(AIEngine.findKing).toHaveBeenCalledWith(mockGame.board, 'white');
      expect(document.querySelector).toHaveBeenCalledWith('.cell[data-r="4"][data-c="4"]');
      expect(elementMock.classList.add).toHaveBeenCalledWith('in-check', 'king-check-flash');
    });

    it('should remove flashing class after timeout but keep in-check', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue({ r: 4, c: 4 });

      animateCheck(mockGame, 'white');

      expect(elementMock.classList.remove).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1500);

      expect(elementMock.classList.remove).toHaveBeenCalledWith('king-check-flash');
      // in-check should NOT be removed — renderBoard re-applies it
      expect(elementMock.classList.remove).not.toHaveBeenCalledWith('in-check');
    });

    it('should do nothing if king is not found', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue(null);
      animateCheck(mockGame, 'white');
      expect(document.querySelector).not.toHaveBeenCalled();
    });

    it('should do nothing if cell is not found in DOM', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue({ r: 4, c: 4 });
      vi.mocked(document.querySelector).mockReturnValue(null);

      animateCheck(mockGame, 'white');

      // Should handle null gracefully and not throw
      expect(document.querySelector).toHaveBeenCalled();
    });

    it('marks the piece element and removes the mark after 1600ms', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue({ r: 4, c: 4 });
      const pieceMock = { classList: { add: vi.fn(), remove: vi.fn() } };
      elementMock.querySelector.mockReturnValue(pieceMock);

      animateCheck(mockGame, 'white');

      expect(pieceMock.classList.add).toHaveBeenCalledWith('king-in-check');
      vi.advanceTimersByTime(1600);
      expect(pieceMock.classList.remove).toHaveBeenCalledWith('king-in-check');
    });

    it('shows the check status banner and restores the status after 2200ms', () => {
      document.body.innerHTML = '<div id="status-display">Zug läuft</div>';
      vi.mocked(AIEngine.findKing).mockReturnValue(null);
      mockGame.phase = 'play';
      mockGame.turn = 'black';
      mockGame.moveHistory = [];
      mockGame.getBoardHash = () => '';
      mockGame.isInCheck = () => false;

      animateCheck(mockGame, 'black');

      const statusEl = document.getElementById('status-display')!;
      expect(statusEl.textContent).toContain('SCHACH!');
      expect(statusEl.getAttribute('data-prev-status')).toBe('Zug läuft');
      expect(statusEl.classList.contains('status-check')).toBe(true);

      vi.advanceTimersByTime(2200);

      expect(statusEl.classList.contains('status-check')).toBe(false);
      expect(statusEl.textContent).not.toContain('SCHACH!');
    });

    it('does not restore over a status that changed in the meantime', () => {
      document.body.innerHTML = '<div id="status-display">Zug läuft</div>';
      vi.mocked(AIEngine.findKing).mockReturnValue(null);
      mockGame.phase = 'play';
      mockGame.turn = 'white';
      mockGame.moveHistory = [];
      mockGame.getBoardHash = () => '';

      animateCheck(mockGame, 'white');
      const statusEl = document.getElementById('status-display')!;
      statusEl.textContent = 'Sonstiges';

      vi.advanceTimersByTime(2200);

      expect(statusEl.classList.contains('status-check')).toBe(false);
      expect(statusEl.textContent).toBe('Sonstiges');
    });
  });

  describe('animateCheckmate', () => {
    it('should remove in-check, add mate flash class and trigger confetti', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue({ r: 0, c: 4 });

      animateCheckmate(mockGame, 'black');

      expect(document.querySelector).toHaveBeenCalledWith('.cell[data-r="0"][data-c="4"]');
      expect(elementMock.classList.remove).toHaveBeenCalledWith('in-check');
      expect(elementMock.classList.add).toHaveBeenCalledWith('checkmate', 'king-mate-flash');
      expect(confettiSystem.spawn).toHaveBeenCalled();
    });

    it('should NOT remove mate flash class automatically', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue({ r: 0, c: 4 });

      animateCheckmate(mockGame, 'black');

      vi.advanceTimersByTime(5000);

      // Unlike check, checkmate flash sticks around
      // Only in-check is removed (to replace with checkmate class)
      expect(elementMock.classList.remove).toHaveBeenCalledWith('in-check');
      expect(elementMock.classList.remove).not.toHaveBeenCalledWith('king-mate-flash');
      expect(elementMock.classList.remove).not.toHaveBeenCalledWith('checkmate');
    });

    it('should do nothing if king is not found', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue(null);
      animateCheckmate(mockGame, 'black');
      expect(confettiSystem.spawn).not.toHaveBeenCalled();
    });

    it('marks the piece element as checkmated', () => {
      vi.mocked(AIEngine.findKing).mockReturnValue({ r: 0, c: 4 });
      const pieceMock = { classList: { add: vi.fn(), remove: vi.fn() } };
      elementMock.querySelector.mockReturnValue(pieceMock);

      animateCheckmate(mockGame, 'black');

      expect(pieceMock.classList.add).toHaveBeenCalledWith('king-in-checkmate');
    });
  });
});
