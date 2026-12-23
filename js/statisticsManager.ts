/**
 * Statistics Manager for Schach 9x9
 * Manages game history, statistics, and exports/imports
 */

import { logger } from './logger.js';
import { safeJSONParse } from './utils.js';
import type { Move, Player } from './types/core.js';

const STORAGE_KEY = 'chess9x9-game-history';

export interface GameRecord {
  id: string;
  date: string;
  result: 'win' | 'loss' | 'draw';
  playerColor: Player;
  opponent: string;
  moves: number;
  duration: number;
  moveHistory: Move[];
  finalPosition: string;
}

export interface StatsSummary {
  totalGames: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface StatisticsData {
  games: GameRecord[];
  stats: StatsSummary;
}

export interface GameDataInput {
  result: 'win' | 'loss' | 'draw';
  playerColor: Player;
  opponent: string;
  moveHistory?: Move[];
  duration?: number;
  finalPosition?: string;
}

/**
 * Generates a unique ID for games
 * @returns UUID-like string
 */
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

/**
 * Manages persistent game statistics and history
 */
export class StatisticsManager {
  private data: StatisticsData;

  constructor() {
    this.data = this.loadData();
    logger.info('StatisticsManager initialized');
  }

  /**
   * Loads data from localStorage
   * @returns Game history data
   */
  private loadData(): StatisticsData {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = safeJSONParse(stored, null) as StatisticsData | null;
        if (parsed && parsed.games) {
          logger.info(`Loaded ${parsed.games.length} games from storage`);
          return parsed;
        }
      }
    } catch (err) {
      logger.error('Error loading game history:', err);
    }

    // Return default structure
    return {
      games: [],
      stats: {
        totalGames: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        winRate: 0,
      },
    };
  }

  /**
   * Saves data to localStorage
   */
  private saveData(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      logger.debug('Game history saved to storage');
    } catch (err) {
      logger.error('Error saving game history:', err);
    }
  }

  /**
   * Saves a completed game to history
   * @param gameData Game data object
   */
  public saveGame(gameData: GameDataInput): void {
    const game: GameRecord = {
      id: generateId(),
      date: new Date().toISOString(),
      result: gameData.result || 'draw',
      playerColor: gameData.playerColor || 'white',
      opponent: gameData.opponent || 'Unknown',
      moves: gameData.moveHistory?.length || 0,
      duration: gameData.duration || 0,
      moveHistory: gameData.moveHistory || [],
      finalPosition: gameData.finalPosition || '',
    };

    this.data.games.push(game);

    // Update statistics
    this.data.stats.totalGames++;
    if (game.result === 'win') {
      this.data.stats.wins++;
    } else if (game.result === 'loss') {
      this.data.stats.losses++;
    } else {
      this.data.stats.draws++;
    }

    // Calculate win rate
    this.data.stats.winRate =
      this.data.stats.totalGames > 0 ? this.data.stats.wins / this.data.stats.totalGames : 0;

    this.saveData();
    logger.info(`Game saved: ${game.result} vs ${game.opponent} (${game.moves} moves)`);
  }

  /**
   * Gets aggregate statistics
   * @returns Statistics object
   */
  public getStatistics(): StatsSummary {
    return { ...this.data.stats };
  }

  /**
   * Gets game history with optional filters
   * @param filters Filter options
   * @returns Filtered game history
   */
  public getGameHistory(
    filters: { result?: string; opponent?: string; limit?: number } = {}
  ): GameRecord[] {
    let games = [...this.data.games];

    // Filter by result
    if (filters.result) {
      games = games.filter(g => g.result === filters.result);
    }

    // Filter by opponent
    if (filters.opponent) {
      games = games.filter(g => g.opponent.includes(filters.opponent!));
    }

    // Sort by date (newest first)
    games.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Limit results
    if (filters.limit && filters.limit > 0) {
      games = games.slice(0, filters.limit);
    }

    return games;
  }

  /**
   * Clears all game history
   * @param confirm Confirmation flag
   */
  public clearHistory(confirm: boolean = false): void {
    if (!confirm) {
      logger.warn('clearHistory called without confirmation');
      return;
    }

    this.data = {
      games: [],
      stats: {
        totalGames: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        winRate: 0,
      },
    };

    this.saveData();
    logger.info('Game history cleared');
  }
}

export const statisticsManager = new StatisticsManager();
