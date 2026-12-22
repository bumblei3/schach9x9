/**
 * Zentrale Konfiguration für Schach 9x9
 * Enthält Konstanten für Spielregeln, UI und KI
 */

/**
 * Board Variants
 */
export const BOARD_VARIANTS = {
  SCHACH9X9: '9x9',
  STANDARD_8X8: '8x8',
} as const;

export type BoardVariant = (typeof BOARD_VARIANTS)[keyof typeof BOARD_VARIANTS];

/**
 * Board size for each variant
 */
const BOARD_SIZES: Record<BoardVariant, number> = {
  [BOARD_VARIANTS.SCHACH9X9]: 9,
  [BOARD_VARIANTS.STANDARD_8X8]: 8,
};

/**
 * Current active board variant (default: 9x9)
 */
let currentBoardVariant: BoardVariant = BOARD_VARIANTS.SCHACH9X9;

/**
 * Größe des Schachbretts (dynamisch basierend auf Variante)
 */
export let BOARD_SIZE = 9;

/**
 * Set the active board variant and update BOARD_SIZE
 */
export function setBoardVariant(variant: BoardVariant): void {
  if (BOARD_SIZES[variant]) {
    currentBoardVariant = variant;
    BOARD_SIZE = BOARD_SIZES[variant];
  }
}

/**
 * Get current board size
 */
export function getCurrentBoardSize(): number {
  return BOARD_SIZE;
}

/**
 * Board Shape Types
 */
export const BOARD_SHAPES = {
  STANDARD: 'standard',
  CROSS: 'cross',
} as const;

export type BoardShape = (typeof BOARD_SHAPES)[keyof typeof BOARD_SHAPES];

/**
 * Blocked squares for cross-shaped board (corners)
 * On a 9x9 board, the cross shape blocks the 3x3 corners
 *
 * Visual:
 *   ⬛ ⬛ ⬛ ✅ ✅ ✅ ⬛ ⬛ ⬛   (row 0)
 *   ⬛ ⬛ ⬛ ✅ ✅ ✅ ⬛ ⬛ ⬛   (row 1)
 *   ⬛ ⬛ ⬛ ✅ ✅ ✅ ⬛ ⬛ ⬛   (row 2)
 *   ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅ ✅   (row 3)
 *   ...
 */
const CROSS_BLOCKED_INDICES: number[] = [
  // Top-left corner (rows 0-2, cols 0-2)
  0, 1, 2, 9, 10, 11, 18, 19, 20,
  // Top-right corner (rows 0-2, cols 6-8)
  6, 7, 8, 15, 16, 17, 24, 25, 26,
  // Bottom-left corner (rows 6-8, cols 0-2)
  54, 55, 56, 63, 64, 65, 72, 73, 74,
  // Bottom-right corner (rows 6-8, cols 6-8)
  60, 61, 62, 69, 70, 71, 78, 79, 80,
];

export const CROSS_BLOCKED_SQUARES: Set<number> = new Set(CROSS_BLOCKED_INDICES);

/**
 * Check if a square index is blocked for current board shape
 * @param index - Square index (0-80 for 9x9)
 * @param shape - Board shape
 */
export function isBlockedSquare(index: number, shape: BoardShape = 'standard'): boolean {
  if (shape === BOARD_SHAPES.CROSS) {
    return CROSS_BLOCKED_SQUARES.has(index);
  }
  return false;
}

/**
 * Check if row/col is blocked for current board shape
 */
export function isBlockedCell(r: number, c: number, shape: BoardShape = 'standard'): boolean {
  if (shape === BOARD_SHAPES.CROSS) {
    const index = r * 9 + c;
    return CROSS_BLOCKED_SQUARES.has(index);
  }
  return false;
}

/**
 * Global board shape for AI access
 */
let currentBoardShape: BoardShape = BOARD_SHAPES.STANDARD;

export function getCurrentBoardShape(): BoardShape {
  return currentBoardShape;
}

export function setCurrentBoardShape(shape: BoardShape): void {
  currentBoardShape = shape;
}

/**
 * Get current board variant
 */
export function getCurrentBoardVariant(): BoardVariant {
  return currentBoardVariant;
}

/**
 * Spielphasen
 */
export const PHASES = {
  SETUP_WHITE_KING: 'SETUP_WHITE_KING',
  SETUP_BLACK_KING: 'SETUP_BLACK_KING',
  SETUP_WHITE_PIECES: 'SETUP_WHITE_PIECES',
  SETUP_BLACK_PIECES: 'SETUP_BLACK_PIECES',
  SETUP_WHITE_UPGRADES: 'SETUP_WHITE_UPGRADES',
  SETUP_BLACK_UPGRADES: 'SETUP_BLACK_UPGRADES',
  PLAY: 'PLAY',
  ANALYSIS: 'ANALYSIS',
  GAME_OVER: 'GAME_OVER',
} as const;

export type Phase = (typeof PHASES)[keyof typeof PHASES];

/**
 * Spielmodi
 */
export const GAME_MODES = {
  SETUP: 'setup', // Original mode with points and shop (9x9)
  CLASSIC: 'classic', // Fixed 9x9 setup
  STANDARD_8X8: 'standard8x8', // Standard 8x8 chess
  CAMPAIGN: 'campaign', // Story Mode
  UPGRADE: 'upgrade', // Troop Upgrade Mode
  UPGRADE_8X8: 'upgrade8x8', // 8x8 Upgrade Mode
  OPENING_TRAINER: 'opening-trainer', // Opening trainer drill mode
  DAILY_PUZZLE: 'daily-puzzle', // Daily rotating puzzle mode
} as const;

export type { GameMode } from './types/gameMode.js';

/**
 * Materialwerte für die KI-Bewertung
 */
export const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  j: 4, // Nightrider (Sliding Knight), gemessen 4,1
  a: 7, // Archbishop (Bishop + Knight)
  c: 8, // Chancellor (Rook + Knight) - Fixed from 9 to 8
  q: 9,
  e: 14, // Angel (Queen + Knight), gemessen 14,1
  k: 0, // King has no value for material count
};

/**
 * Materialwerte für die KI (skaliert für Integer-Arithmetik)
 */
export const AI_PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  j: 600, // Nightrider (Sliding Knight)
  q: 900,
  k: 20000,
  a: 650, // Archbishop (Bishop + Knight)
  c: 850, // Chancellor (Rook + Knight)
  e: 1220, // Angel (Queen + Knight)
};

/**
 * Shop piece configuration
 */
export interface ShopPieceConfig {
  points: number;
  symbol: string;
  name: string;
}

/**
 * Konfiguration für den Shop (Punkte, Symbole, Namen)
 */
export const SHOP_PIECES: Record<string, ShopPieceConfig> = {
  PAWN: { points: 1, symbol: 'p', name: 'Bauer' },
  KNIGHT: { points: 3, symbol: 'n', name: 'Springer' },
  BISHOP: { points: 3, symbol: 'b', name: 'Läufer' },
  ROOK: { points: 5, symbol: 'r', name: 'Turm' },
  ARCHBISHOP: { points: 7, symbol: 'a', name: 'Erzbischof' },
  QUEEN: { points: 9, symbol: 'q', name: 'Dame' },
  CHANCELLOR: { points: 8, symbol: 'c', name: 'Kanzler' },
  ANGEL: { points: 14, symbol: 'e', name: 'Engel' },
  NIGHTRIDER: { points: 4, symbol: 'j', name: 'Nachtreiter' },
};

/**
 * Time control configuration
 */
export interface TimeControl {
  base: number;
  increment: number;
}

/**
 * Standard-Zeitkontrolle (in Sekunden)
 */
export const DEFAULT_TIME_CONTROL: TimeControl = {
  base: 300, // 5 Minuten
  increment: 3, // 3 Sekunden Inkrement
};

/**
 * KI-Schwierigkeitsgrade
 */
export const AI_DIFFICULTIES = {
  BEGINNER: 'beginner',
  EASY: 'easy',
  MEDIUM: 'medium',
  HARD: 'hard',
  EXPERT: 'expert',
} as const;

export type AIDifficulty = (typeof AI_DIFFICULTIES)[keyof typeof AI_DIFFICULTIES];

export const DEFAULT_DIFFICULTY: AIDifficulty = AI_DIFFICULTIES.BEGINNER;

/**
 * Global search depth configuration for AI and Tutor
 */
export const AI_DEPTH_CONFIG = {
  [AI_DIFFICULTIES.BEGINNER]: 2,
  [AI_DIFFICULTIES.EASY]: 3,
  [AI_DIFFICULTIES.MEDIUM]: 4,
  [AI_DIFFICULTIES.HARD]: 5,
  [AI_DIFFICULTIES.EXPERT]: 6,
  // Note: Tutor depth is derived via getTutorDepth() below (always > opponent).
} as const;

/** Ein absichtlicher Fehler: wie oft, und wie viel er höchstens kosten darf. */
export interface AIMistake {
  /** Anteil der Züge, 0 bis 1. */
  chance: number;
  /** Höchster Verlust gegenüber dem besten Zug, in Hundertstel Bauern. */
  maxLoss: number;
}

/**
 * Absichtliche Fehler der unteren Stufen. `hard` und `expert` machen keine.
 * Die Werte sind per Selbstspiel gemessen, siehe docs/HISTORY.md.
 */
export const AI_MISTAKES: Partial<Record<AIDifficulty, AIMistake>> = {
  beginner: { chance: 0.35, maxLoss: 500 },
  easy: { chance: 0.26, maxLoss: 350 },
  medium: { chance: 0.09, maxLoss: 200 },
};

/**
 * How many extra plies the tutor searches beyond the opponent AI at the same
 * difficulty. The tutor must always be strictly stronger than the opponent so
 * its hints reliably beat the AI the player is fighting.
 */
export const TUTOR_DEPTH_BONUS = 2;

/** Minimum tutor search depth (keeps hints useful even at low difficulties). */
export const TUTOR_MIN_DEPTH = 6;

/**
 * Opponent-AI search depth for a difficulty (fallback 3 for unknown values).
 */
export function getOpponentDepth(difficulty: string): number {
  return (AI_DEPTH_CONFIG[difficulty as keyof typeof AI_DEPTH_CONFIG] as number) || 3;
}

/**
 * Tutor search depth for a difficulty. GUARANTEED to be strictly greater than
 * getOpponentDepth(difficulty) so the tutor is always "smarter" than the
 * opponent AI it is advising against.
 */
export function getTutorDepth(difficulty: string): number {
  const opponent = getOpponentDepth(difficulty);
  return Math.max(TUTOR_MIN_DEPTH, opponent + TUTOR_DEPTH_BONUS);
}

/**
 * Timing constants for game flow
 */
export const AI_DELAY_MS = 1000; // Delay before AI makes a move
export const AI_TIMEOUT_MS = 5000;
export const AI_CLASSIC_TIMEOUT_MS = 8000;
export const AI_DIFFICULTY_TIMEOUT_MS: Record<string, number> = {
  beginner: 2000,
  easy: 3000,
  medium: 4000,
  hard: 5000,
  expert: 8000,
};

/**
 * Mentor level configuration
 */
export interface MentorLevelConfig {
  id: string;
  threshold: number;
  name: string;
}

/**
 * KI-Mentor Settings
 */
export const MENTOR_LEVELS: Record<string, MentorLevelConfig> = {
  STRICT: { id: 'STRICT', threshold: 50, name: 'Streng (Fehler & Patzer)' },
  STANDARD: { id: 'STANDARD', threshold: 200, name: 'Standard (Nur Patzer)' },
  OFF: { id: 'OFF', threshold: Infinity, name: 'Aus' },
};
