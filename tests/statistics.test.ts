// @vitest-environment node
import { describe, test, expect, beforeEach, vi } from 'vitest';
// Mock logger
vi.mock('../js/logger.js', () => ({
  logger: {
    info: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
    warn: vi.fn(),
  },
}));

const { StatisticsManager } = await import('../js/statisticsManager.js');

describe('StatisticsManager', () => {
  let stats: any;
  let localStorageMock: any;

  beforeEach(() => {
    localStorageMock = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    };
    Object.defineProperty(global, 'localStorage', { value: localStorageMock, writable: true });

    vi.clearAllMocks();
    stats = new StatisticsManager();
  });

  test('should initialize with default structure if storage is empty', () => {
    expect((stats as any).data.games).toEqual([]);
    expect((stats as any).data.stats.totalGames).toBe(0);
  });

  test('should load existing data from storage', () => {
    const mockData = {
      games: [{ id: '1', result: 'win' }],
      stats: { totalGames: 1, wins: 1, losses: 0, draws: 0, winRate: 1 },
    };
    (localStorageMock.getItem as any).mockReturnValue(JSON.stringify(mockData));

    const newStats = new StatisticsManager();
    expect((newStats as any).data.games.length).toBe(1);
    expect((newStats as any).data.stats.wins).toBe(1);
  });

  test('saveGame should append game and update stats', () => {
    const gameData = {
      result: 'win',
      playerColor: 'white',
      opponent: 'AI-Level1',
      moveHistory: [{}, {}, {}],
      duration: 120000,
      finalPosition: 'fen-string',
    };

    stats.saveGame(gameData);

    expect((stats as any).data.games.length).toBe(1);
    expect((stats as any).data.stats.totalGames).toBe(1);
    expect((stats as any).data.stats.wins).toBe(1);
    expect((stats as any).data.stats.winRate).toBe(1);
    expect(localStorageMock.setItem).toHaveBeenCalled();
  });

  test('getStatistics should return a copy of stats', () => {
    const currentStats = stats.getStatistics();
    expect(currentStats).toEqual((stats as any).data.stats);
    expect(currentStats).not.toBe((stats as any).data.stats); // Verify it's a copy
  });

  test('getGameHistory should filter and sort games', () => {
    (stats as any).data.games = [
      { id: '1', result: 'win', opponent: 'AI-Expert', date: '2023-01-01T10:00:00Z' },
      { id: '2', result: 'loss', opponent: 'AI-Beginner', date: '2023-01-02T10:00:00Z' },
    ];

    const winGames = stats.getGameHistory({ result: 'win' });
    expect(winGames.length).toBe(1);
    expect(winGames[0].id).toBe('1');

    const beginnerGames = stats.getGameHistory({ opponent: 'Beginner' });
    expect(beginnerGames.length).toBe(1);
    expect(beginnerGames[0].id).toBe('2');

    const limited = stats.getGameHistory({ limit: 1 });
    expect(limited.length).toBe(1);
    expect(limited[0].id).toBe('2'); // Sorted newest first
  });

  test('clearHistory should reset data', () => {
    stats.saveGame({ result: 'win' });
    stats.clearHistory(true);
    expect((stats as any).data.games.length).toBe(0);
    expect((stats as any).data.stats.totalGames).toBe(0);
  });

  test('clearHistory should require confirmation', () => {
    stats.saveGame({ result: 'win' });
    stats.clearHistory(false);
    expect((stats as any).data.games.length).toBe(1);
  });
});
