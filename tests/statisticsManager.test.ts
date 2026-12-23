// @vitest-environment node
import { describe, expect, test, beforeEach } from 'vitest';
import { StatisticsManager } from '../js/statisticsManager.js';

describe('StatisticsManager', () => {
  let manager: StatisticsManager;

  beforeEach(() => {
    localStorage.clear();
    manager = new StatisticsManager();
  });

  describe('Initialization', () => {
    test('should initialize with empty data', () => {
      const stats = manager.getStatistics();
      expect(stats.totalGames).toBe(0);
      expect(stats.wins).toBe(0);
      expect(stats.losses).toBe(0);
      expect(stats.draws).toBe(0);
      expect(stats.winRate).toBe(0);
    });

    test('should load existing data from localStorage', () => {
      const testData = {
        games: [{ id: '1', result: 'win' }],
        stats: { totalGames: 1, wins: 1, losses: 0, draws: 0, winRate: 1 },
      };
      localStorage.setItem('chess9x9-game-history', JSON.stringify(testData));

      const newManager = new StatisticsManager();
      const stats = newManager.getStatistics();
      expect(stats.totalGames).toBe(1);
      expect(stats.wins).toBe(1);
    });
  });

  describe('saveGame', () => {
    test('should save a game and update statistics', () => {
      manager.saveGame({
        result: 'win',
        playerColor: 'white',
        opponent: 'AI-Beginner',
        moveHistory: ['e2-e4', 'e7-e5'],
        duration: 30000,
        finalPosition: 'test-position',
      } as any);

      const stats = manager.getStatistics();
      expect(stats.totalGames).toBe(1);
      expect(stats.wins).toBe(1);
      expect(stats.winRate).toBe(1);

      const history = manager.getGameHistory();
      expect(history.length).toBe(1);
      expect(history[0].result).toBe('win');
      expect(history[0].opponent).toBe('AI-Beginner');
    });

    test('should calculate win rate correctly', () => {
      manager.saveGame({ result: 'win', playerColor: 'white', opponent: 'AI' });
      manager.saveGame({ result: 'loss', playerColor: 'white', opponent: 'AI' });
      manager.saveGame({ result: 'draw', playerColor: 'white', opponent: 'AI' });

      const stats = manager.getStatistics();
      expect(stats.totalGames).toBe(3);
      expect(stats.wins).toBe(1);
      expect(stats.losses).toBe(1);
      expect(stats.draws).toBe(1);
      expect(stats.winRate).toBeCloseTo(1 / 3);
    });

    test('should persist data to localStorage', () => {
      manager.saveGame({ result: 'win', playerColor: 'white', opponent: 'AI' });

      const stored = JSON.parse(localStorage.getItem('chess9x9-game-history')!);
      expect(stored.games.length).toBe(1);
      expect(stored.stats.totalGames).toBe(1);
    });
  });

  describe('getGameHistory', () => {
    beforeEach(() => {
      manager.saveGame({ result: 'win', opponent: 'AI-Easy', playerColor: 'white' } as any);
      manager.saveGame({ result: 'loss', opponent: 'AI-Hard', playerColor: 'white' } as any);
      manager.saveGame({ result: 'draw', opponent: 'AI-Easy', playerColor: 'white' } as any);
      manager.saveGame({ result: 'win', opponent: 'AI-Hard', playerColor: 'white' } as any);
    });

    test('should return all games by default', () => {
      const games = manager.getGameHistory();
      expect(games.length).toBe(4);
    });

    test('should filter by result', () => {
      const wins = manager.getGameHistory({ result: 'win' });
      expect(wins.length).toBe(2);
      expect(wins.every(g => g.result === 'win')).toBe(true);
    });

    test('should filter by opponent', () => {
      const easyGames = manager.getGameHistory({ opponent: 'Easy' });
      expect(easyGames.length).toBe(2);
      expect(easyGames.every(g => g.opponent!.includes('Easy'))).toBe(true);
    });

    test('should limit results', () => {
      const limited = manager.getGameHistory({ limit: 2 });
      expect(limited.length).toBe(2);
    });

    test('should sort by date (newest first)', () => {
      const games = manager.getGameHistory();
      for (let i = 1; i < games.length; i++) {
        expect(new Date(games[i - 1].date).getTime() >= new Date(games[i].date).getTime()).toBe(
          true
        );
      }
    });
  });

  describe('clearHistory', () => {
    test('should not clear without confirmation', () => {
      manager.saveGame({ result: 'win', playerColor: 'white', opponent: 'AI' } as any);
      manager.clearHistory(false);

      const stats = manager.getStatistics();
      expect(stats.totalGames).toBe(1); // Should still have the game
    });

    test('should clear all history with confirmation', () => {
      manager.saveGame({ result: 'win', playerColor: 'white', opponent: 'AI' } as any);
      manager.saveGame({ result: 'loss', playerColor: 'white', opponent: 'AI' } as any);

      manager.clearHistory(true);

      const stats = manager.getStatistics();
      expect(stats.totalGames).toBe(0);
      expect(stats.wins).toBe(0);
      expect(stats.losses).toBe(0);
      expect(stats.draws).toBe(0);

      const games = manager.getGameHistory();
      expect(games.length).toBe(0);
    });
  });
});
