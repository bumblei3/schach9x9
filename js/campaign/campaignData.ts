import { Level, Perk } from './types.js';
import { t, type I18nKey } from '../i18n.js';

/**
 * Zuordnung Level-ID → i18n-Schlüssel für Titel und Beschreibung.
 *
 * Die Kampagnen-Daten selbst bleiben unangetastet (sie liegen serialisiert im
 * `localStorage` und werden über `CampaignManager` verglichen); übersetzt
 * wird erst beim Rendern. Die Schlüssel stehen als Literale in dieser Tabelle,
 * damit der i18n-Audit (`tests/i18n.test.ts`) sie als genutzt erkennt.
 */
const LEVEL_I18N_KEYS: Record<string, { title: I18nKey; description: I18nKey }> = {
  peasant_revolt: {
    title: 'campaign.level.peasant_revolt.title',
    description: 'campaign.level.peasant_revolt.description',
  },
  bandit_ambush: {
    title: 'campaign.level.bandit_ambush.title',
    description: 'campaign.level.bandit_ambush.description',
  },
  skirmish_bridge: {
    title: 'campaign.level.skirmish_bridge.title',
    description: 'campaign.level.skirmish_bridge.description',
  },
  boss_1: {
    title: 'campaign.level.boss_1.title',
    description: 'campaign.level.boss_1.description',
  },
  knight_mission: {
    title: 'campaign.level.knight_mission.title',
    description: 'campaign.level.knight_mission.description',
  },
  final_battle: {
    title: 'campaign.level.final_battle.title',
    description: 'campaign.level.final_battle.description',
  },
  endgame_rook: {
    title: 'campaign.level.endgame_rook.title',
    description: 'campaign.level.endgame_rook.description',
  },
  endgame_queen: {
    title: 'campaign.level.endgame_queen.title',
    description: 'campaign.level.endgame_queen.description',
  },
  endgame_pawn: {
    title: 'campaign.level.endgame_pawn.title',
    description: 'campaign.level.endgame_pawn.description',
  },
  endgame_bishops: {
    title: 'campaign.level.endgame_bishops.title',
    description: 'campaign.level.endgame_bishops.description',
  },
  endgame_exchange: {
    title: 'campaign.level.endgame_exchange.title',
    description: 'campaign.level.endgame_exchange.description',
  },
  archbishop_gabel: {
    title: 'campaign.level.archbishop_gabel.title',
    description: 'campaign.level.archbishop_gabel.description',
  },
  chancellor_xray: {
    title: 'campaign.level.chancellor_xray.title',
    description: 'campaign.level.chancellor_xray.description',
  },
  angel_vs_queen: {
    title: 'campaign.level.angel_vs_queen.title',
    description: 'campaign.level.angel_vs_queen.description',
  },
  nightrider_lines: {
    title: 'campaign.level.nightrider_lines.title',
    description: 'campaign.level.nightrider_lines.description',
  },
  fairy_battle: {
    title: 'campaign.level.fairy_battle.title',
    description: 'campaign.level.fairy_battle.description',
  },
  boss_emperor_return: {
    title: 'campaign.level.boss_emperor_return.title',
    description: 'campaign.level.boss_emperor_return.description',
  },
  archbishop_solo: {
    title: 'campaign.level.archbishop_solo.title',
    description: 'campaign.level.archbishop_solo.description',
  },
  chancellor_lines: {
    title: 'campaign.level.chancellor_lines.title',
    description: 'campaign.level.chancellor_lines.description',
  },
  angel_storm: {
    title: 'campaign.level.angel_storm.title',
    description: 'campaign.level.angel_storm.description',
  },
  nightrider_speed: {
    title: 'campaign.level.nightrider_speed.title',
    description: 'campaign.level.nightrider_speed.description',
  },
  fairy_synergy: {
    title: 'campaign.level.fairy_synergy.title',
    description: 'campaign.level.fairy_synergy.description',
  },
  fairy_master: {
    title: 'campaign.level.fairy_master.title',
    description: 'campaign.level.fairy_master.description',
  },
  archbishop_fork: {
    title: 'campaign.level.archbishop_fork.title',
    description: 'campaign.level.archbishop_fork.description',
  },
  chancellor_xray_2: {
    title: 'campaign.level.chancellor_xray_2.title',
    description: 'campaign.level.chancellor_xray_2.description',
  },
  angel_battery: {
    title: 'campaign.level.angel_battery.title',
    description: 'campaign.level.angel_battery.description',
  },
  nightrider_fork: {
    title: 'campaign.level.nightrider_fork.title',
    description: 'campaign.level.nightrider_fork.description',
  },
  archbishop_chancellor_duo: {
    title: 'campaign.level.archbishop_chancellor_duo.title',
    description: 'campaign.level.archbishop_chancellor_duo.description',
  },
  angel_endgame: {
    title: 'campaign.level.angel_endgame.title',
    description: 'campaign.level.angel_endgame.description',
  },
  fairy_sacrifice: {
    title: 'campaign.level.fairy_sacrifice.title',
    description: 'campaign.level.fairy_sacrifice.description',
  },
};

/**
 * Zuordnung Perk-ID → i18n-Schlüssel. Übersetzt wird erst beim Rendern; die
 * Perk-Daten selbst bleiben unangetastet.
 */
const PERK_I18N_KEYS: Record<string, { name: I18nKey; description: I18nKey }> = {
  stabile_bauern: {
    name: 'campaign.perk.stabile_bauern.name',
    description: 'campaign.perk.stabile_bauern.description',
  },
  elite_garde: {
    name: 'campaign.perk.elite_garde.name',
    description: 'campaign.perk.elite_garde.description',
  },
  taktik_genie: {
    name: 'campaign.perk.taktik_genie.name',
    description: 'campaign.perk.taktik_genie.description',
  },
};

/** Übersetzter Perk-Name (Fallback: deutscher Quelltext). */
export function campaignPerkName(perk: Perk): string {
  const e = PERK_I18N_KEYS[perk.id];
  return e ? t(e.name) : perk.name;
}

/** Übersetzte Perk-Beschreibung (Fallback: deutscher Quelltext). */
export function campaignPerkDescription(perk: Perk): string {
  const e = PERK_I18N_KEYS[perk.id];
  return e ? t(e.description) : perk.description;
}

/** Übersetzter Kampagnen-Titel (Fallback: der deutsche Quelltext). */
export function campaignLevelTitle(level: Level): string {
  const entry = LEVEL_I18N_KEYS[level.id];
  return entry ? t(entry.title) : level.title;
}

/** Übersetzte Kampagnen-Beschreibung (Fallback: der deutsche Quelltext). */
export function campaignLevelDescription(level: Level): string {
  const entry = LEVEL_I18N_KEYS[level.id];
  return entry ? t(entry.description) : level.description;
}

/**
 * Zuordnung Level-ID → Gegnernamen-Schlüssel. Übersetzt wird erst beim
 * Rendern; die Datenfelder bleiben unangetastet.
 */
const OPPONENT_I18N_KEYS: Record<string, I18nKey> = {
  peasant_revolt: 'campaign.opponent.peasant_revolt',
  bandit_ambush: 'campaign.opponent.bandit_ambush',
  skirmish_bridge: 'campaign.opponent.skirmish_bridge',
  boss_1: 'campaign.opponent.boss_1',
  knight_mission: 'campaign.opponent.knight_mission',
  final_battle: 'campaign.opponent.final_battle',
  endgame_rook: 'campaign.opponent.endgame_rook',
  endgame_queen: 'campaign.opponent.endgame_queen',
  endgame_pawn: 'campaign.opponent.endgame_pawn',
  endgame_bishops: 'campaign.opponent.endgame_bishops',
  endgame_exchange: 'campaign.opponent.endgame_exchange',
  archbishop_gabel: 'campaign.opponent.archbishop_gabel',
  chancellor_xray: 'campaign.opponent.chancellor_xray',
  angel_vs_queen: 'campaign.opponent.angel_vs_queen',
  nightrider_lines: 'campaign.opponent.nightrider_lines',
  fairy_battle: 'campaign.opponent.fairy_battle',
  boss_emperor_return: 'campaign.opponent.boss_emperor_return',
  archbishop_solo: 'campaign.opponent.archbishop_solo',
  chancellor_lines: 'campaign.opponent.chancellor_lines',
  angel_storm: 'campaign.opponent.angel_storm',
  nightrider_speed: 'campaign.opponent.nightrider_speed',
  fairy_synergy: 'campaign.opponent.fairy_synergy',
  fairy_master: 'campaign.opponent.fairy_master',
  archbishop_fork: 'campaign.opponent.archbishop_fork',
  chancellor_xray_2: 'campaign.opponent.chancellor_xray_2',
  angel_battery: 'campaign.opponent.angel_battery',
  nightrider_fork: 'campaign.opponent.nightrider_fork',
  archbishop_chancellor_duo: 'campaign.opponent.archbishop_chancellor_duo',
  angel_endgame: 'campaign.opponent.angel_endgame',
  fairy_sacrifice: 'campaign.opponent.fairy_sacrifice',
};

/** Übersetzter Gegnername (Fallback: deutscher Quelltext). */
export function campaignOpponentName(level: Level): string {
  const key = OPPONENT_I18N_KEYS[level.id];
  return key ? t(key) : (level.opponentName ?? '');
}

const CAMPAIGN_LEVELS_BASE: Level[] = [
  {
    id: 'peasant_revolt',
    title: 'Kapitel 1: Der Aufstand',
    description:
      'Eine Armee von Bauern marschiert auf. Dein König muss sich verteidigen. Lerne die Macht der Bauernstruktur.',
    opponentName: 'Bauernführer Hans',
    opponentPersonality: 'aggressive',
    difficulty: 'easy',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/1ppppppp1/9/9/9/9/9/2PPPP3/3QK4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['bandit_ambush'],
    goals: {
      2: { type: 'moves', value: 20, description: 'Sieg in unter 20 Zügen' },
      3: { type: 'material', value: 5, description: 'Gewinne mit +5 Materialvorteil' },
    },
    goldReward: 20,
  },
  {
    id: 'bandit_ambush',
    title: 'Kapitel 2: Die Kavallerie',
    description:
      'Vier Springer bedrohen das Land. Ihre Unberechenbarkeit ist gefährlich. Nutze deine Läufer weise.',
    opponentName: 'Ritter Kunibert',
    opponentPersonality: 'aggressive',
    difficulty: 'easy',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/ppppppppp/9/1nnnn4/9/9/9/RRBBQBBRR/4K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['skirmish_bridge'],
    goals: {
      2: { type: 'moves', value: 25, description: 'Sieg in unter 25 Zügen' },
      3: { type: 'moves', value: 16, description: 'Sieg in unter 16 Zügen' },
    },
    goldReward: 30,
  },
  {
    id: 'skirmish_bridge',
    title: 'Kapitel 3: Der General',
    description:
      'Ein echter militärischer Test. Eine ausgeglichene Armee erwartet dich. Zeige, dass du bereit für die 9x9 Welt bist.',
    opponentName: 'General Eisenfaust',
    opponentPersonality: 'balanced',
    difficulty: 'easy',
    setupType: 'fixed',
    playerColor: 'white',
    fen: 'rnb1kcbjr/ppppppppp/9/9/9/9/9/PPPPPPPPP/RNBQKEACR w KQkq - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['boss_1'],
    goals: {
      2: { type: 'moves', value: 60, description: 'Sieg in unter 60 Zügen' },
      3: { type: 'material', value: 5, description: 'Gewinne mit +5 Materialvorteil' },
    },
    goldReward: 40,
  },
  {
    id: 'boss_1',
    title: 'Kapitel 4: Die Belagerung des dunklen Turms',
    description:
      'Der Turm des Tyrannen steht vor dir. Durchbrich die Verteidigung und stürze den Lord.',
    opponentName: 'Dunkler Lord',
    opponentPersonality: 'aggressive',
    difficulty: 'hard',
    setupType: 'budget',
    playerBudget: 30,
    playerColor: 'white',
    fen: '9/9/9/3ppp3/3pkp3/3ppp3/9/9/9 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    goals: {
      2: { type: 'moves', value: 50, description: 'Sieg in unter 50 Zügen' },
      3: { type: 'promotion', value: 1, description: 'Befördere einen Bauern zum Engel' },
    },
    unlocks: ['knight_mission'],
    goldReward: 60,
  },
  {
    id: 'knight_mission',
    title: 'Kapitel 5: Der Ritt der Gerechten',
    description:
      'Deine Springer sind der Schlüssel zum Sieg. Nutze ihre Wendigkeit, um die feindliche Kavallerie zu umgehen.',
    opponentName: 'General Eisenherz',
    opponentPersonality: 'balanced',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/9/9/9/2p1n1p2/3pNp3/3n1N3/9/4K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['final_battle'],
    goals: {
      2: { type: 'moves', value: 20, description: 'Sieg in unter 20 Zügen' },
      3: { type: 'material', value: 3, description: 'Gewinne mit +3 Materialvorteil' },
    },
    goldReward: 80,
  },
  {
    id: 'final_battle',
    title: 'Kapitel 6: Der Kampf um den Eisernen Thron',
    description:
      'Der Imperator stellt sich dir im Thronsaal entgegen. Das Schicksal des Reiches liegt in deinen Händen!',
    opponentName: 'Der Imperator',
    opponentPersonality: 'expert',
    difficulty: 'expert',
    setupType: 'budget',
    playerBudget: 50,
    playerColor: 'white',
    fen: 'rnbakcbnr/ppppppppp/9/9/9/9/9/9/9 w KQkq - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['endgame_rook', 'archbishop_gabel'],
    goals: {
      2: { type: 'moves', value: 30, description: 'Sieg in unter 30 Zügen' },
      3: { type: 'promotion', value: 1, description: 'Befördere einen Bauern zum Kanzler' },
    },
    goldReward: 150,
  },
  {
    id: 'endgame_rook',
    title: 'Endspiel 1: Turm-Matt',
    description:
      'Lerne das grundlegende Mattmuster: König und Turm gegen König. Dränge den König an den Rand!',
    opponentName: 'Trainer',
    opponentPersonality: 'defensive',
    difficulty: 'easy',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '9/9/9/9/4k4/9/9/4R4/4K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['endgame_queen'],
    goals: {
      2: { type: 'moves', value: 20, description: 'Matt in unter 20 Zügen' },
      3: { type: 'moves', value: 15, description: 'Matt in unter 15 Zügen' },
    },
    goldReward: 20,
  },
  {
    id: 'endgame_queen',
    title: 'Endspiel 2: Damen-Matt',
    description: 'Die Dame ist mächtig. Nutze sie, um den gegnerischen König schnell mattzusetzen.',
    opponentName: 'Trainer',
    opponentPersonality: 'defensive',
    difficulty: 'easy',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '9/9/9/4k4/9/9/9/4Q4/4K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['endgame_pawn'],
    goals: {
      2: { type: 'moves', value: 12, description: 'Matt in unter 12 Zügen' },
      3: { type: 'moves', value: 8, description: 'Matt in unter 8 Zügen' },
    },
    goldReward: 20,
  },
  {
    id: 'endgame_pawn',
    title: 'Endspiel 3: Bauernumwandlung',
    description:
      'Ein einzelner Bauer kann das Spiel entscheiden. Führe ihn zur Umwandlung und gewinne!',
    opponentName: 'Trainer',
    opponentPersonality: 'defensive',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '9/9/9/9/4k4/9/4P4/9/4K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['endgame_bishops'],
    goals: {
      2: { type: 'moves', value: 25, description: 'Gewinne in unter 25 Zügen' },
      3: { type: 'promotion', value: 1, description: 'Bauer zur Dame umwandeln' },
    },
    goldReward: 30,
  },
  {
    id: 'endgame_bishops',
    title: 'Endspiel 4: Zwei Läufer',
    description: 'Zwei Läufer können den König mattsetzen. Koordiniere sie geschickt!',
    opponentName: 'Trainer',
    opponentPersonality: 'defensive',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '9/9/9/9/4k4/9/9/3B1B3/4K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['endgame_exchange'],
    goals: {
      2: { type: 'moves', value: 30, description: 'Matt in unter 30 Zügen' },
      3: { type: 'moves', value: 20, description: 'Matt in unter 20 Zügen' },
    },
    goldReward: 40,
  },
  {
    id: 'endgame_exchange',
    title: 'Endspiel 5: Turm gegen Läufer',
    description:
      'Du hast einen Turm, der Gegner einen Läufer. Nutze deinen Materialvorteil zum Sieg!',
    opponentName: 'Trainer',
    opponentPersonality: 'defensive',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '9/9/9/4k4/9/4b4/9/4R4/4K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: [],
    goals: {
      2: { type: 'moves', value: 40, description: 'Gewinne in unter 40 Zügen' },
      3: { type: 'material', value: 5, description: 'Gewinne mit +5 Materialvorteil' },
    },
    goldReward: 50,
  },
];

// ============================================================================
// Akt II — Feenfiguren-Kampagne (M2.1): jede Mission stellt eine Feenfigur
// ins Zentrum. Zweig startet nach final_battle, parallel zu den Endspielen.
// ============================================================================

const CAMPAIGN_LEVELS_AKT2: Level[] = [
  {
    id: 'archbishop_gabel',
    title: 'Kapitel 7: Die Gabel des Erzbischofs',
    description:
      'Der Erzbischof vereint Läufer und Springer in einer Figur. Nutze seine Reichweite, um zwei Ziele gleichzeitig anzugreifen!',
    opponentName: 'Erzbischof Wolfram',
    opponentPersonality: 'balanced',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/pp2pppp1/9/9/9/9/9/PPPPPPPPP/3A1K3 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['chancellor_xray'],
    goals: {
      2: { type: 'moves', value: 30, description: 'Sieg in unter 30 Zügen' },
      3: { type: 'material', value: 4, description: 'Gewinne mit +4 Materialvorteil' },
    },
    goldReward: 60,
  },
  {
    id: 'chancellor_xray',
    title: 'Kapitel 8: Der Stachel der Kanzlerin',
    description:
      'Die Kanzlerin kombiniert Turm und Springer. Ihre Linien sehen durch — Spieße und X-Ray-Angriffe sind ihre Waffe.',
    opponentName: 'Kanzlerin Adelheid',
    opponentPersonality: 'positional',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/9/ppppppppp/9/9/9/9/PPPPPPPPP/3C1K3 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['angel_vs_queen'],
    goals: {
      2: { type: 'moves', value: 30, description: 'Sieg in unter 30 Zügen' },
      3: { type: 'material', value: 4, description: 'Gewinne mit +4 Materialvorteil' },
    },
    goldReward: 70,
  },
  {
    id: 'angel_vs_queen',
    title: 'Kapitel 9: Der Engel und die Königin',
    description:
      'Dein Engel ist der Königin ebenbürtig — mit einem extra Springersprung. Zeige, dass die Feenfigur die klassische Dame schlägt!',
    opponentName: 'Königin Isolde',
    opponentPersonality: 'expert',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '3q1k3/ppppppppp/9/9/9/9/9/PPPPPPPPP/3E1K3 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['nightrider_lines'],
    goals: {
      2: { type: 'moves', value: 35, description: 'Sieg in unter 35 Zügen' },
      3: { type: 'material', value: 3, description: 'Gewinne mit +3 Materialvorteil' },
    },
    goldReward: 90,
  },
  {
    id: 'nightrider_lines',
    title: 'Kapitel 10: Der Nachtreiter-Sturm',
    description:
      'Nachtreiter reiten in Springer-Sprüngen über das ganze Brett. Kontrolliere die Linien, bevor sie dich erreichen!',
    opponentName: 'Reitermeister Falk',
    opponentPersonality: 'aggressive',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/9/pjppp2pp/9/9/9/9/PPPPPPPPP/2J1K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['fairy_battle'],
    goals: {
      2: { type: 'moves', value: 30, description: 'Sieg in unter 30 Zügen' },
      3: { type: 'material', value: 4, description: 'Gewinne mit +4 Materialvorteil' },
    },
    goldReward: 80,
  },
  {
    id: 'fairy_battle',
    title: 'Kapitel 11: Der Rat der Feen',
    description:
      'Alle vier Feenfiguren auf einmal! Koordiniere Erzbischof, Kanzlerin, Engel und Nachtreiter gegen die Elite des Imperators.',
    opponentName: 'Feenrat Vex',
    opponentPersonality: 'balanced',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: 'rnbkcbnrj/ppppppppp/9/9/9/9/9/PPPPPPPPP/RNBKCEARJ w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['boss_emperor_return'],
    goals: {
      2: { type: 'moves', value: 40, description: 'Sieg in unter 40 Zügen' },
      3: { type: 'material', value: 5, description: 'Gewinne mit +5 Materialvorteil' },
    },
    goldReward: 120,
  },
  {
    id: 'boss_emperor_return',
    title: 'Kapitel 12: Die Rückkehr des Imperators',
    description:
      'Der Imperator ist zurück — mit einer Feenarmee. Der finale Kampf um das Schicksal des 9x9-Reiches!',
    opponentName: 'Imperator Maximus',
    opponentPersonality: 'expert',
    difficulty: 'expert',
    setupType: 'budget',
    playerBudget: 60,
    playerColor: 'white',
    fen: 'rnbakcber/ppppppppp/9/9/9/9/9/9/9 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: [],
    goals: {
      2: { type: 'moves', value: 35, description: 'Sieg in unter 35 Zügen' },
      3: { type: 'promotion', value: 1, description: 'Befördere einen Bauern zum Erzbischof' },
    },
    goldReward: 200,
  },
];

// ============================================================================
// Akt III — Feen-Tiefe (M2.1 Fortsetzung): jede Mission kombiniert zwei
// Feenfiguren oder stellt eine einzelne in den Fokus.
// ============================================================================

const CAMPAIGN_LEVELS_AKT3: Level[] = [
  {
    id: 'archbishop_solo',
    title: 'Kapitel 13: Der Erzbischof-Solitär',
    description:
      'Ein einzelner Erzbischof gegen eine ganze Armee. Seine Gabelkraft aus Läufer und Springer reicht aus — wenn du ihn richtig führst.',
    opponentName: 'Erzbischof-Wettstreiter',
    opponentPersonality: 'aggressive',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/ppppppppp/9/9/9/9/9/PPPPPPPPP/4K2A w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['chancellor_lines'],
    goals: {
      2: { type: 'moves', value: 35, description: 'Sieg in unter 35 Zügen' },
      3: { type: 'material', value: 6, description: 'Gewinne mit +6 Materialvorteil' },
    },
    goldReward: 70,
  },
  {
    id: 'chancellor_lines',
    title: 'Kapitel 14: Die Linien der Kanzlerin',
    description:
      'Die Kanzlerin beherrscht Linien und Reihen. Nutze ihre Turm-Schärfe, um den Gegner in die Enge zu treiben.',
    opponentName: 'Kanzlerin Lutgard',
    opponentPersonality: 'positional',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/9/9/9/ppppppppp/9/9/PPPPPPPPP/3K2C1 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['angel_storm'],
    goals: {
      2: { type: 'moves', value: 35, description: 'Sieg in unter 35 Zügen' },
      3: { type: 'material', value: 5, description: 'Gewinne mit +5 Materialvorteil' },
    },
    goldReward: 75,
  },
  {
    id: 'angel_storm',
    title: 'Kapitel 15: Der Engel-Sturm',
    description:
      'Der Engel ist die stärkste Feenfigur. Führe ihn an die Front und zerreiße die feindlichen Linien!',
    opponentName: 'Engel-Fürst',
    opponentPersonality: 'aggressive',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/ppppppppp/9/9/9/9/9/PPPPPPPPP/3E1K3 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['nightrider_speed'],
    goals: {
      2: { type: 'moves', value: 30, description: 'Sieg in unter 30 Zügen' },
      3: { type: 'material', value: 4, description: 'Gewinne mit +4 Materialvorteil' },
    },
    goldReward: 85,
  },
  {
    id: 'nightrider_speed',
    title: 'Kapitel 16: Der Nachtreiter-Sprint',
    description:
      'Der Nachtreiter überrascht durch seine Geschwindigkeit. Nutze seine Springer-Sprünge, um den Gegner zu überrumpeln.',
    opponentName: 'Reitermeister Blitz',
    opponentPersonality: 'aggressive',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/9/pjppp2pp/9/9/9/9/PPPPPPPPP/2J1K4 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['fairy_synergy'],
    goals: {
      2: { type: 'moves', value: 30, description: 'Sieg in unter 30 Zügen' },
      3: { type: 'material', value: 5, description: 'Gewinne mit +5 Materialvorteil' },
    },
    goldReward: 80,
  },
  {
    id: 'fairy_synergy',
    title: 'Kapitel 17: Feen-Synergie',
    description:
      'Erzbischof und Kanzlerin arbeiten zusammen. Läufer + Springer + Turm = unaufhaltbare Gabeln!',
    opponentName: 'Feen-Duo',
    opponentPersonality: 'balanced',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '4k4/ppppppppp/9/9/9/9/9/PPPPPPPPP/3AC1K3 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['fairy_master'],
    goals: {
      2: { type: 'moves', value: 35, description: 'Sieg in unter 35 Zügen' },
      3: { type: 'material', value: 5, description: 'Gewinne mit +5 Materialvorteil' },
    },
    goldReward: 100,
  },
  {
    id: 'fairy_master',
    title: 'Kapitel 18: Der Feen-Meister',
    description:
      'Alle vier Feenfiguren auf einmal gegen eine Elite-Armee. Der ultimative Test deiner 9x9-Kunst!',
    opponentName: 'Feen-Meister Thorin',
    opponentPersonality: 'expert',
    difficulty: 'expert',
    setupType: 'budget',
    playerBudget: 55,
    playerColor: 'white',
    fen: 'rnbkcbnrj/ppppppppp/9/9/9/9/9/9/9 w - - 0 1',
    winCondition: {
      type: 'checkmate',
      drawCountsAsWin: true,
    },
    unlocks: ['archbishop_fork'],
    goals: {
      2: { type: 'moves', value: 40, description: 'Sieg in unter 40 Zügen' },
      3: { type: 'material', value: 6, description: 'Gewinne mit +6 Materialvorteil' },
    },
    goldReward: 150,
  },
];

const mateGoals = {
  2: { type: 'moves' as const, value: 3, description: 'Matt in höchstens 3 Zügen' },
  3: { type: 'moves' as const, value: 1, description: 'Matt im Schlüsselzug' },
};

// Akt IV — kurze Mattaufgaben. Jede FEN ist ein eigenes Motiv, geprüft in
// tests/campaign/akt4Positions.test.ts. Kapitel 26 (Klon von Kapitel 18) ist raus.
const CAMPAIGN_LEVELS_AKT4: Level[] = [
  {
    id: 'archbishop_fork',
    title: 'Kapitel 19: Der Doppelangriff des Erzbischofs',
    description:
      'Der Erzbischof auf e6 springt nach c7. Von dort gabelt er den König auf a9 und die Dame auf d9 — das ist Matt.',
    opponentName: 'Erzbischof-Meister Konrad',
    opponentPersonality: 'balanced',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: 'k2q5/9/9/4A4/9/9/9/9/8K w - - 0 1',
    solution: [{ from: { r: 3, c: 4 }, to: { r: 2, c: 2 } }],
    winCondition: { type: 'checkmate', drawCountsAsWin: false },
    unlocks: ['chancellor_xray_2'],
    goals: mateGoals,
    goldReward: 80,
  },
  {
    id: 'chancellor_xray_2',
    title: 'Kapitel 20: Der Kanzler-Spieß',
    description:
      'Die Kanzlerin zieht von h9 nach e9. Der König auf e8 steht im Spieß, dahinter der Springer. Die Dame hält die Fluchtfelder.',
    opponentName: 'Kanzlerin Adelheid II',
    opponentPersonality: 'positional',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: '7C1/4k4/6K2/1Q7/4n4/9/9/9/9 w - - 0 1',
    solution: [{ from: { r: 0, c: 7 }, to: { r: 0, c: 4 } }],
    winCondition: { type: 'checkmate', drawCountsAsWin: false },
    unlocks: ['angel_battery'],
    goals: mateGoals,
    goldReward: 80,
  },
  {
    id: 'angel_battery',
    title: 'Kapitel 21: Engelsbatterie',
    description:
      'Der Engel springt von b5 nach c7, in die Linie des Turmes auf c3. Die Bauern schließen die Ecke. Nur dieser Sprung setzt matt.',
    opponentName: 'Engel-Wächter Uriel',
    opponentPersonality: 'balanced',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: 'k1P6/9/PP7/9/1E7/9/2R6/9/8K w - - 0 1',
    solution: [{ from: { r: 4, c: 1 }, to: { r: 2, c: 2 } }],
    winCondition: { type: 'checkmate', drawCountsAsWin: false },
    unlocks: ['nightrider_fork'],
    goals: mateGoals,
    goldReward: 80,
  },
  {
    id: 'nightrider_fork',
    title: 'Kapitel 22: Nachtreiter-Gabel',
    description:
      'Der Nachtreiter springt von a5 nach b7 und gabelt den König auf a9 und die Dame auf c5. Die Dame auf c8 hält die Fluchtfelder.',
    opponentName: 'Nachtreiter-Reiter Jakob',
    opponentPersonality: 'aggressive',
    difficulty: 'medium',
    setupType: 'fixed',
    playerColor: 'white',
    fen: 'k8/2Q6/9/9/J1q6/9/9/9/8K w - - 0 1',
    solution: [{ from: { r: 4, c: 0 }, to: { r: 2, c: 1 } }],
    winCondition: { type: 'checkmate', drawCountsAsWin: false },
    unlocks: ['archbishop_chancellor_duo'],
    goals: mateGoals,
    goldReward: 80,
  },
  {
    id: 'archbishop_chancellor_duo',
    title: 'Kapitel 23: Erzbischof + Kanzler: Doppelwirkung',
    description:
      'Der Erzbischof springt von c9 nach b7 und öffnet die Reihe der Kanzlerin. Beide geben Schach. Ohne eine der beiden Figuren gibt es kein Matt.',
    opponentName: 'Feen-Duo Konrad & Adelheid',
    opponentPersonality: 'balanced',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: 'k1AC5/9/9/9/9/9/9/9/8K w - - 0 1',
    solution: [{ from: { r: 0, c: 2 }, to: { r: 2, c: 1 } }],
    winCondition: { type: 'checkmate', drawCountsAsWin: false },
    unlocks: ['angel_endgame'],
    goals: mateGoals,
    goldReward: 100,
  },
  {
    id: 'angel_endgame',
    title: 'Kapitel 24: Der Engel im Endspiel',
    description:
      'Schwarz hat nur König und Springer. Der Engel auf b5 springt nach a7: Schach auf der a-Linie und Gabel auf den Springer auf f7.',
    opponentName: 'Engel-Wächter Uriel II',
    opponentPersonality: 'defensive',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: 'k8/9/5n3/9/1E7/9/9/9/8K w - - 0 1',
    solution: [{ from: { r: 4, c: 1 }, to: { r: 2, c: 0 } }],
    winCondition: { type: 'checkmate', drawCountsAsWin: false },
    unlocks: ['fairy_sacrifice'],
    goals: mateGoals,
    goldReward: 100,
  },
  {
    id: 'fairy_sacrifice',
    title: 'Kapitel 25: Sprung und Dame',
    description:
      'Noch kein Matt. Der Erzbischof springt von d6 nach c8 und gibt Schach. Im nächsten Zug setzt die Dame matt.',
    opponentName: 'Feen-Netz Theobald',
    opponentPersonality: 'aggressive',
    difficulty: 'hard',
    setupType: 'fixed',
    playerColor: 'white',
    fen: 'k8/1n7/9/3A5/9/9/1Q7/9/8K w - - 0 1',
    solution: [
      { from: { r: 3, c: 3 }, to: { r: 1, c: 2 } },
      { from: { r: 6, c: 1 }, to: { r: 2, c: 1 } },
    ],
    winCondition: { type: 'checkmate', drawCountsAsWin: false },
    unlocks: [],
    goals: {
      2: { type: 'moves', value: 4, description: 'Matt in höchstens 4 Zügen' },
      3: { type: 'moves', value: 2, description: 'Matt in 2 Zügen' },
    },
    goldReward: 100,
  },
];

export const CAMPAIGN_LEVELS: Level[] = [
  ...CAMPAIGN_LEVELS_BASE,
  ...CAMPAIGN_LEVELS_AKT2,
  ...CAMPAIGN_LEVELS_AKT3,
  ...CAMPAIGN_LEVELS_AKT4,
];

export const CAMPAIGN_PERKS: Perk[] = [
  {
    id: 'stabile_bauern',
    name: 'Stabile Bauern',
    description: 'Deine Bauern zählen doppelt für den Materialvorteil.',
    icon: '🛡️',
    cost: 150,
  },
  {
    id: 'elite_garde',
    name: 'Elite-Garde',
    description: 'Auf den Anwerbe-Kapiteln 4, 6, 12 und 18 startest du mit +10 Budget.',
    icon: '🎖️',
    cost: 250,
  },
  {
    id: 'taktik_genie',
    name: 'Taktik-Genie',
    description: 'Zeigt zu Beginn der Mission einmal den besten Zug.',
    icon: '🧠',
    cost: 200,
  },
];
