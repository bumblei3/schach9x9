import { Board } from '../types/core.js';

export interface Perk {
  id: string;
  name: string;
  description: string;
  icon: string;
  cost: number;
}

export interface CampaignGoal {
  type: 'moves' | 'material' | 'promotion';
  value: number;
  /** Nur bei 'promotion': die verlangte Figur. */
  piece?: 'q' | 'e' | 'c' | 'a';
}

export interface Level {
  id: string;
  title: string;
  description: string;
  opponentName: string;
  opponentPersonality: 'balanced' | 'aggressive' | 'defensive' | 'positional' | 'expert';
  /**
   * Nur Anzeige: wie schwer die Mission gegen einen gleich starken Gegner ist. Der Gegner
   * selbst spielt mit der Stufe aus den Einstellungen.
   */
  difficulty: 'beginner' | 'easy' | 'medium' | 'hard' | 'expert';
  playerColor?: 'white' | 'black';

  // Setup Configuration
  setupType: 'fixed' | 'budget';
  playerBudget?: number; // Core budget (normally 15 or 5)
  boardSetup?: Board; // Pre-filled board for fixed scenarios
  fen?: string;
  /** Attacker moves of a short forced mate. Empty for long campaign games. */
  solution?: Array<{ from: { r: number; c: number }; to: { r: number; c: number } }>;

  // Custom Rules
  winCondition: {
    type: 'checkmate';
    drawCountsAsWin?: boolean;
  };

  unlocks: string[];
  goals: {
    [stars: number]: CampaignGoal;
  };

  // Rewards
  reward?: string;
  goldReward: number;
}

export interface UnitXp {
  xp: number;
  level: number;
  captures: number;
}

export interface CampaignState {
  currentLevelId: string;
  unlockedLevels: string[];
  completedLevels: string[];
  unlockedRewards: string[]; // Legacy/Other rewards
  gold: number;
  unlockedPerks: string[];
  levelStars: Record<string, number>; // levelId -> stars (1-3)
  unitXp: Record<string, UnitXp>; // unit type (p, n, b, r, q) -> XP
  unlockedTalentIds: string[];
  championType: string | null; // e.g. 'n' for Knight
}
