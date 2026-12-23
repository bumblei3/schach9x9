/**
 * Storage Manager for Schach 9x9
 * Handles saving and loading of game state
 * @module storage
 */

import { logger } from './logger.js';
import type { Player, Piece, Square } from './types/core.js';
import type { Phase, AIDifficulty, BoardShape } from './config.js';
import { setCurrentBoardShape } from './config.js';

/** Kam mit v2.8.1 dazu, fehlt in älteren Ständen. */
interface SavedExtras {
  /** Für Remis durch Stellungswiederholung und die 50-Züge-Regel. */
  positionHistory?: string[];
  halfMoveClock?: number;
  winner?: string | null;
  timeControl?: { base: number; increment: number };
  /** Zugzahl, sie entscheidet in der Kampagne über die Sterne. */
  stats?: unknown;
  /** Ausgangsstellung der Partie für die Auswertung. */
  initialBoard?: (Piece | null)[][] | null;
  campaignMode?: boolean;
  currentLevelId?: string | null;
}
const EXTRA_KEYS = [
  'positionHistory',
  'halfMoveClock',
  'winner',
  'timeControl',
  'stats',
  'initialBoard',
  'campaignMode',
  'currentLevelId',
] as const satisfies readonly (keyof SavedExtras)[];

export interface SavedGameState extends SavedExtras {
  timestamp: number;
  mode: string;
  boardShape?: BoardShape;
  difficulty: AIDifficulty;
  isAI: boolean;
  /** Fehlt in Ständen vor v2.5.0, dann Weiß. */
  playerColor?: Player;
  savedAt: string;
  board: (Piece | null)[][];
  turn: Player;
  phase: Phase;
  points: number;
  /** Fehlt in Ständen vor v2.8.1. */
  initialPoints?: number;
  moveHistory: unknown[];
  capturedPieces: { white: Piece[]; black: Piece[] };
  whiteTime: number;
  blackTime: number;
  clockEnabled: boolean;
  lastMove: { from: Square; to: Square; piece: Piece } | null;
}

export interface GameLike extends SavedExtras {
  mode: string;
  boardShape?: BoardShape;
  difficulty: AIDifficulty;
  isAI: boolean;
  playerColor?: Player;
  board: (Piece | null)[][];
  turn: Player;
  phase: Phase;
  points: number;
  initialPoints?: number;
  whiteCorridor?: number | null;
  blackCorridor?: number | null;
  moveHistory: unknown[];
  capturedPieces: { white: Piece[]; black: Piece[] };
  whiteTime: number;
  blackTime: number;
  clockEnabled: boolean;
  lastMove: { from: Square; to: Square; piece: Piece } | null;
  selectedSquare: Square | null;
  validMoves: Square[] | null;
}

/** Erste Spalte des 3×3-Bereichs, in dem der König dieser Farbe steht. */
function corridorOf(board: (Piece | null)[][], color: Player): number | null {
  for (const row of board) {
    const c = row.findIndex(p => p?.type === 'k' && p.color === color);
    if (c >= 0) return Math.floor(c / 3) * 3;
  }
  return null;
}

export class StorageManager {
  private readonly storageKey: string = 'schach9x9_save_';

  /**
   * Save the game state
   */
  saveGame(game: GameLike, slotName: string = 'autosave'): boolean {
    try {
      const gameState: SavedGameState = {
        timestamp: Date.now(),
        mode: game.mode,
        boardShape: game.boardShape,
        difficulty: game.difficulty,
        isAI: game.isAI,
        playerColor: game.playerColor,
        savedAt: new Date().toISOString(),
        board: game.board,
        turn: game.turn,
        phase: game.phase,
        points: game.points,
        initialPoints: game.initialPoints,
        moveHistory: game.moveHistory,
        capturedPieces: game.capturedPieces,
        whiteTime: game.whiteTime,
        blackTime: game.blackTime,
        clockEnabled: game.clockEnabled,
        lastMove: game.lastMove,
        ...Object.fromEntries(EXTRA_KEYS.map(key => [key, game[key]])),
      };

      const key = this.storageKey + slotName;
      const json = JSON.stringify(gameState);
      localStorage.setItem(key, json);
      logger.info(`[Storage] Game saved to ${key} (${json.length} bytes)`);
      return true;
    } catch (error) {
      logger.error('[Storage] Failed to save game:', error);
      return false;
    }
  }

  /**
   * Load a game state
   */
  loadGame(slotName: string = 'autosave'): SavedGameState | null {
    const key = this.storageKey + slotName;
    const json = localStorage.getItem(key);

    if (!json) {
      logger.warn(`[Storage] No save found for ${key}`);
      return null;
    }

    try {
      const state = JSON.parse(json) as SavedGameState;
      logger.info(`[Storage] Game loaded from ${key}`);
      return state;
    } catch (error) {
      logger.error('[Storage] Failed to parse save game:', error);
      throw new Error('CORRUPT_SAVE');
    }
  }

  /**
   * Check if a save exists
   */
  hasSave(slotName: string = 'autosave'): boolean {
    return localStorage.getItem(this.storageKey + slotName) !== null;
  }

  /**
   * Apply a saved state to a game instance
   */
  loadStateIntoGame(game: GameLike, state: SavedGameState | null): boolean {
    if (!state) return false;

    // Restore basic types
    game.mode = state.mode;
    game.boardShape = state.boardShape || 'standard';
    setCurrentBoardShape(game.boardShape);

    game.difficulty = state.difficulty;
    game.isAI = state.isAI;
    game.playerColor = state.playerColor ?? 'white';
    game.turn = state.turn;
    game.phase = state.phase;
    game.points = state.points || 0;

    // Restore deep structures
    game.board = state.board;
    // Der Aufbaubereich steht nicht im Stand, der König steht aber immer darin.
    game.whiteCorridor = corridorOf(state.board, 'white');
    game.blackCorridor = corridorOf(state.board, 'black');
    if (state.initialPoints !== undefined) game.initialPoints = state.initialPoints;
    game.moveHistory = state.moveHistory || [];
    game.capturedPieces = state.capturedPieces || { white: [], black: [] };

    // Restore Clock
    game.whiteTime = state.whiteTime;
    game.blackTime = state.blackTime;
    game.clockEnabled = state.clockEnabled;

    game.lastMove = state.lastMove || null;

    // Ohne Angabe von vorn zählen, nicht mit den Werten der vorigen Partie.
    game.positionHistory = [];
    game.halfMoveClock = 0;
    game.winner = null;
    for (const key of EXTRA_KEYS) {
      if (state[key] !== undefined) Object.assign(game, { [key]: state[key] });
    }

    // Reset specialized state
    game.selectedSquare = null;
    game.validMoves = null;

    return true;
  }
}

export const storageManager = new StorageManager();
