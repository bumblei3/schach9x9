/**
 * Evaluation module for Schach 9x9 AI.
 * Handles static board evaluation including material, positional bonuses,
 * pawn structure, king safety, mobility, and tapered evaluation.
 * Supports personality-based weight adjustments.
 */

import {
  PIECE_NONE,
  PIECE_PAWN,
  PIECE_KNIGHT,
  PIECE_BISHOP,
  PIECE_ROOK,
  PIECE_QUEEN,
  PIECE_KING,
  PIECE_ARCHBISHOP,
  PIECE_CHANCELLOR,
  PIECE_ANGEL,
  PIECE_NIGHTRIDER,
  TYPE_MASK,
  COLOR_MASK,
  COLOR_WHITE,
  COLOR_BLACK,
  indexToRow,
  indexToCol,
} from './ai/BoardDefinitions';
import { getCurrentBoardSize } from './config';

export type IntBoard = Int8Array;

// =====================================================================
// Personality configuration (ported from WASM eval.rs)
// =====================================================================

export type Personality = 'NORMAL' | 'AGGRESSIVE' | 'SOLID' | 'GENTLE';

export interface EvalConfig {
  personality: Personality;
  elo?: number;
}

function getPersonalityWeights(personality: Personality): {
  attackWeight: number;
  pawnStructureWeight: number;
  kingSafetyWeight: number;
  materialWeight: number;
  mobilityWeight: number;
} {
  switch (personality) {
    case 'AGGRESSIVE':
      return {
        attackWeight: 1.4,
        pawnStructureWeight: 0.7,
        kingSafetyWeight: 0.8,
        materialWeight: 1.0,
        mobilityWeight: 1.3,
      };
    case 'SOLID':
      return {
        attackWeight: 0.7,
        pawnStructureWeight: 1.3,
        kingSafetyWeight: 1.4,
        materialWeight: 1.0,
        mobilityWeight: 0.9,
      };
    case 'GENTLE':
      return {
        attackWeight: 0.8,
        pawnStructureWeight: 1.0,
        kingSafetyWeight: 1.1,
        materialWeight: 0.9,
        mobilityWeight: 0.8,
      };
    case 'NORMAL':
    default:
      return {
        attackWeight: 1.0,
        pawnStructureWeight: 1.0,
        kingSafetyWeight: 1.0,
        materialWeight: 1.0,
        mobilityWeight: 1.0,
      };
  }
}

// =====================================================================
// Material values (centipawns)
// =====================================================================

export const EVAL_VALUES: Record<number, number> = {
  [PIECE_PAWN]: 100,
  [PIECE_KNIGHT]: 320,
  [PIECE_BISHOP]: 330,
  [PIECE_ROOK]: 500,
  [PIECE_QUEEN]: 900,
  [PIECE_KING]: 20000,
  [PIECE_ARCHBISHOP]: 650,
  [PIECE_CHANCELLOR]: 850,
  [PIECE_ANGEL]: 1220,
  [PIECE_NIGHTRIDER]: 600,
};

// =====================================================================
// Piece-Square Tables (9x9 board, from white's perspective)
// Row 0 = top of board (white pawn promotion rank)
// Row 8 = bottom of board (black pawn promotion rank)
// Black pieces use mirrored lookup, see `tableIndex` in `evaluate`
//
// NOTE (2026-07-31): H-P1 geometric center-PSTs (buildCenteredPST) were
// measured weaker than these hand-tuned tables on tactical FEN matchRefs
// (main 5:8 vs pre-H-P1; main 5:10 vs v1.5.0). Hand-tuned tables restored.
// buildCenteredPST remains exported for experiments / unit tests only.
// =====================================================================

/** Exact geometric center of the 9x9 board (exported for tests / experiments). */
export const PSQT_CENTER = { r: 4, c: 4 } as const;

/**
 * Build an 81-entry PSQT peaking at (4,4). Experimental helper — NOT wired
 * into production tables after the 2026-07-31 matchRefs regression gate.
 */
export function buildCenteredPST(maxBonus: number, edgeBonus: number, exponent = 1): number[] {
  const t: number[] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const d = Math.max(Math.abs(r - PSQT_CENTER.r), Math.abs(c - PSQT_CENTER.c)); // 0..4
      const f = Math.pow(1 - d / 4, exponent);
      t.push(Math.round(edgeBonus + (maxBonus - edgeBonus) * f));
    }
  }
  return t;
}

// Hand-tuned tables (restored after H-P1 match-gate failure)
const PAWN_TABLE = [
  60,
  60,
  60,
  60,
  60,
  60,
  60,
  60,
  60, // row 0 (promotion)
  45,
  45,
  45,
  50,
  50,
  50,
  45,
  45,
  45, // row 1
  30,
  30,
  30,
  35,
  35,
  35,
  30,
  30,
  30, // row 2
  20,
  20,
  20,
  25,
  25,
  25,
  20,
  20,
  20, // row 3
  15,
  15,
  15,
  18,
  18,
  18,
  15,
  15,
  15, // row 4
  10,
  10,
  10,
  12,
  12,
  12,
  10,
  10,
  10, // row 5
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5, // row 6
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5,
  5, // row 7 (starting rank)
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0,
  0, // row 8
];

const KNIGHT_TABLE = [
  -10, -5, -5, -5, -5, -5, -5, -5, -10, -5, 0, 5, 5, 5, 5, 5, 0, -5, 5, 5, 15, 15, 15, 15, 15, 5, 5,
  5, 10, 15, 20, 20, 20, 15, 10, 5, 5, 10, 15, 20, 25, 20, 15, 10, 5, 5, 10, 15, 20, 20, 20, 15, 10,
  5, 5, 5, 15, 15, 15, 15, 15, 5, 5, -5, 0, 5, 5, 5, 5, 5, 0, -5, -10, -5, -5, -5, -5, -5, -5, -5,
  -10,
];

const BISHOP_TABLE = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 5, 10, 10, 10, 10, 10, 5, 0, 0, 5, 10,
  15, 15, 15, 10, 5, 0, 0, 5, 10, 15, 20, 15, 10, 5, 0, 0, 5, 10, 15, 15, 15, 10, 5, 0, 0, 5, 10,
  10, 10, 10, 10, 5, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
];

const ROOK_TABLE = [
  10, 10, 10, 10, 10, 10, 10, 10, 10, 5, 5, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  5, 10, 10, 10, 10, 10, 10, 10, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5,
];

const QUEEN_TABLE = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 5, 10, 10, 10, 10, 10, 5, 0, 0, 5, 10,
  15, 15, 15, 10, 5, 0, 0, 5, 10, 15, 15, 15, 10, 5, 0, 0, 5, 10, 15, 15, 15, 10, 5, 0, 0, 5, 10,
  10, 10, 10, 10, 5, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
];

const ARCHBISHOP_TABLE = [
  -5, 0, 0, 0, 0, 0, 0, 0, -5, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 5, 10, 12, 12, 12, 10, 5, 0, 0, 5, 12,
  18, 18, 18, 12, 5, 0, 0, 5, 12, 18, 22, 18, 12, 5, 0, 0, 5, 12, 18, 18, 18, 12, 5, 0, 0, 5, 10,
  12, 12, 12, 10, 5, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, -5, 0, 0, 0, 0, 0, 0, 0, -5,
];

const CHANCELLOR_TABLE = [
  0, 0, 5, 5, 5, 5, 5, 0, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 5, 5, 10, 10, 10, 10, 10, 5, 5, 5, 5, 10,
  15, 15, 15, 10, 5, 5, 5, 5, 10, 15, 15, 15, 10, 5, 5, 5, 5, 10, 15, 15, 15, 10, 5, 5, 5, 5, 10,
  10, 10, 10, 10, 5, 5, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 5, 5, 5, 5, 5, 0, 0,
];

const ANGEL_TABLE = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 5, 10, 10, 10, 10, 10, 5, 0, 0, 5, 10,
  15, 15, 15, 10, 5, 0, 0, 5, 10, 15, 15, 15, 10, 5, 0, 0, 5, 10, 15, 15, 15, 10, 5, 0, 0, 5, 10,
  10, 10, 10, 10, 5, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
];

const KING_MIDGAME_TABLE = [
  20, 30, 10, 0, 0, 0, 10, 30, 20, 20, 20, 0, 0, 0, 0, 0, 20, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 20, 20, 0, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 0, 10, 30, 20,
];

const KING_ENDGAME_TABLE = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 5, 10, 10, 10, 10, 10, 5, 0, 0, 5, 10,
  15, 15, 15, 10, 5, 0, 0, 5, 10, 15, 15, 15, 10, 5, 0, 0, 5, 10, 15, 15, 15, 10, 5, 0, 0, 5, 10,
  10, 10, 10, 10, 5, 0, 0, 5, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
];

// =====================================================================
// Pawn structure tables
// =====================================================================

const PASSED_PAWN_BONUS = [0, 150, 100, 60, 35, 20, 10, 5, 0];

const DOUBLED_PAWN_PENALTY = -15;
const ISOLATED_PAWN_PENALTY = -20;

// =====================================================================
// Main evaluation function
// =====================================================================

export function evaluate(
  b: IntBoard,
  c: number,
  evalConfig: EvalConfig = { personality: 'NORMAL' }
): number {
  // Alles aus Sicht von Weiß, erst am Ende wird für Schwarz das Vorzeichen getauscht.
  // Nur so bewertet die Suche beide Farben gleich (`evaluate.symmetry.test.ts`).
  const side = c === COLOR_WHITE ? 1 : -1;
  const winning = evaluateWonEndgame(b);
  if (winning !== null) return side * winning;

  // Die Tabellen haben 9 Reihen und Spalten. Auf 8×8 fällt für jede Farbe die hinterste
  // Reihe vor der Umwandlung weg und die mittlere Spalte.
  const size = getCurrentBoardSize();
  const tableIndex = (row: number, col: number, white: boolean): number =>
    (white ? row + 9 - size : 8 - row) * 9 + (size === 8 && col >= 4 ? col + 1 : col);

  let mgScore = 0;
  let egScore = 0;
  let phase = 0;

  let whiteKingSq = -1;
  let blackKingSq = -1;

  const whitePawnFiles = new Set<number>();
  const blackPawnFiles = new Set<number>();
  const whitePawnsPerFile: number[] = new Array(9).fill(0);
  const blackPawnsPerFile: number[] = new Array(9).fill(0);
  let whiteBishops = 0;
  let blackBishops = 0;

  const bishopDirs = [-size - 1, -size + 1, size - 1, size + 1];
  const rookDirs = [-size, size, -1, 1];
  const queenDirs = [...bishopDirs, ...rookDirs];

  // Personality weights
  const weights = getPersonalityWeights(evalConfig.personality);

  // --- Pass 1: Material + Positional + Phase + Mobility ---
  for (let i = 0; i < b.length; i++) {
    const p = b[i];
    if (p === PIECE_NONE) continue;

    const type = p & TYPE_MASK;
    const pColor = p & COLOR_MASK;
    const val = EVAL_VALUES[type] || 0;
    const row = indexToRow(i);
    const col = indexToCol(i);
    const isWhitePiece = pColor === COLOR_WHITE;
    const sign = isWhitePiece ? 1 : -1;
    const sqIdx = tableIndex(row, col, isWhitePiece);

    const phaseValue: Record<number, number> = {
      [PIECE_PAWN]: 0,
      [PIECE_KNIGHT]: 1,
      [PIECE_BISHOP]: 1,
      [PIECE_ROOK]: 2,
      [PIECE_QUEEN]: 4,
      [PIECE_KING]: 0,
      [PIECE_ARCHBISHOP]: 2,
      [PIECE_CHANCELLOR]: 3,
      [PIECE_ANGEL]: 4,
    };
    phase += phaseValue[type] || 0;

    mgScore += sign * val;
    egScore += sign * val;

    let mgPos = 0;
    let egPos = 0;

    switch (type) {
      case PIECE_PAWN:
        mgPos = PAWN_TABLE[sqIdx];
        egPos = PAWN_TABLE[sqIdx] * 1.2;
        if (isWhitePiece) {
          whitePawnFiles.add(col);
          whitePawnsPerFile[col]++;
        } else {
          blackPawnFiles.add(col);
          blackPawnsPerFile[col]++;
        }
        break;
      case PIECE_KNIGHT:
        mgPos = KNIGHT_TABLE[sqIdx];
        egPos = KNIGHT_TABLE[sqIdx] * 0.8;
        break;
      case PIECE_BISHOP:
        mgPos = BISHOP_TABLE[sqIdx];
        egPos = BISHOP_TABLE[sqIdx] * 1.1;
        if (isWhitePiece) whiteBishops++;
        else blackBishops++;
        break;
      case PIECE_ROOK:
        mgPos = ROOK_TABLE[sqIdx];
        egPos = ROOK_TABLE[sqIdx] * 1.0;
        break;
      case PIECE_QUEEN:
        mgPos = QUEEN_TABLE[sqIdx];
        egPos = QUEEN_TABLE[sqIdx] * 0.9;
        break;
      case PIECE_KING:
        if (isWhitePiece) whiteKingSq = i;
        else blackKingSq = i;
        break;
      case PIECE_ARCHBISHOP:
        mgPos = ARCHBISHOP_TABLE[sqIdx];
        egPos = ARCHBISHOP_TABLE[sqIdx] * 0.9;
        break;
      case PIECE_CHANCELLOR:
        mgPos = CHANCELLOR_TABLE[sqIdx];
        egPos = CHANCELLOR_TABLE[sqIdx] * 0.95;
        break;
      case PIECE_ANGEL:
        mgPos = ANGEL_TABLE[sqIdx];
        egPos = ANGEL_TABLE[sqIdx] * 0.95;
        break;
      case PIECE_NIGHTRIDER:
        mgPos = KNIGHT_TABLE[sqIdx]; // Re-use knight table
        egPos = KNIGHT_TABLE[sqIdx] * 0.8;
        break;
    }

    mgScore += sign * mgPos;
    egScore += sign * egPos;

    // --- Mobility (non-pawn, non-king pieces) ---
    if (type !== PIECE_PAWN && type !== PIECE_KING) {
      let mobility = 0;
      const directions =
        type === PIECE_BISHOP || type === PIECE_ARCHBISHOP
          ? bishopDirs
          : type === PIECE_ROOK || type === PIECE_CHANCELLOR
            ? rookDirs
            : type === PIECE_QUEEN || type === PIECE_ANGEL
              ? queenDirs
              : type === PIECE_KNIGHT || type === PIECE_NIGHTRIDER
                ? [] // Knight mobility handled separately if needed
                : [];

      if (directions.length > 0) {
        mobility = countMobility(b, i, directions, pColor);
      }
      // Knight mobility: count legal knight moves
      if (type === PIECE_KNIGHT || type === PIECE_NIGHTRIDER) {
        mobility = countKnightMobility(b, i, pColor);
      }

      if (type === PIECE_ARCHBISHOP) {
        // Archbiship = Bishop + Knight
        mobility += countKnightMobility(b, i, pColor);
      }
      if (type === PIECE_CHANCELLOR) {
        // Chancellor = Rook + Knight
        mobility += countKnightMobility(b, i, pColor);
      }
      if (type === PIECE_ANGEL) {
        // Angel = Queen + Knight
        mobility += countKnightMobility(b, i, pColor);
      }

      // Weight: ~3-5 cp per square in MG, ~5-8 in EG
      const mgMobWeight = 3 * weights.mobilityWeight;
      const egMobWeight = 5 * weights.mobilityWeight;

      mgScore += sign * mobility * mgMobWeight;
      egScore += sign * mobility * egMobWeight;
    }
  }

  // --- Bishop pair bonus ---
  const BISHOP_PAIR_BONUS = 30;
  if (whiteBishops >= 2) {
    mgScore += BISHOP_PAIR_BONUS;
    egScore += BISHOP_PAIR_BONUS;
  }
  if (blackBishops >= 2) {
    mgScore -= BISHOP_PAIR_BONUS;
    egScore -= BISHOP_PAIR_BONUS;
  }

  // --- King positional (tapered) ---
  if (whiteKingSq >= 0) {
    const idx = tableIndex(indexToRow(whiteKingSq), indexToCol(whiteKingSq), true);
    mgScore += KING_MIDGAME_TABLE[idx];
    egScore += KING_ENDGAME_TABLE[idx];
  }
  if (blackKingSq >= 0) {
    const idx = tableIndex(indexToRow(blackKingSq), indexToCol(blackKingSq), false);
    mgScore -= KING_MIDGAME_TABLE[idx];
    egScore -= KING_ENDGAME_TABLE[idx];
  }

  // --- Pass 2: Pawn structure ---
  for (let f = 0; f < 9; f++) {
    if (whitePawnsPerFile[f] > 1) mgScore += DOUBLED_PAWN_PENALTY * (whitePawnsPerFile[f] - 1);
    if (blackPawnsPerFile[f] > 1) mgScore -= DOUBLED_PAWN_PENALTY * (blackPawnsPerFile[f] - 1);
  }
  for (const f of whitePawnFiles) {
    if (!(f > 0 && whitePawnFiles.has(f - 1)) && !(f < 8 && whitePawnFiles.has(f + 1)))
      mgScore += ISOLATED_PAWN_PENALTY;
  }
  for (const f of blackPawnFiles) {
    if (!(f > 0 && blackPawnFiles.has(f - 1)) && !(f < 8 && blackPawnFiles.has(f + 1)))
      mgScore -= ISOLATED_PAWN_PENALTY;
  }
  // Passed pawns
  const isPassed = (row: number, col: number, white: boolean): boolean => {
    const step = white ? -1 : 1;
    const enemyPawn = PIECE_PAWN | (white ? COLOR_BLACK : COLOR_WHITE);
    for (let r = row + step; r >= 0 && r < size; r += step) {
      for (let f = Math.max(0, col - 1); f <= Math.min(size - 1, col + 1); f++) {
        if (b[r * size + f] === enemyPawn) return false;
      }
    }
    return true;
  };
  for (let i = 0; i < b.length; i++) {
    if ((b[i] & TYPE_MASK) !== PIECE_PAWN) continue;
    const white = (b[i] & COLOR_MASK) === COLOR_WHITE;
    const row = indexToRow(i);
    if (!isPassed(row, indexToCol(i), white)) continue;
    const bonus =
      (white ? 1 : -1) *
      PASSED_PAWN_BONUS[white ? row : size - 1 - row] *
      weights.pawnStructureWeight;
    mgScore += bonus * 0.8;
    egScore += bonus * 2.0;
  }

  // --- Pass 3: King safety (pawn shield) ---
  const shieldPenalty = 15 * weights.kingSafetyWeight;
  if (whiteKingSq >= 0 && whitePawnsPerFile[indexToCol(whiteKingSq)] === 0) {
    mgScore -= shieldPenalty;
    egScore -= shieldPenalty * 0.5;
  }
  if (blackKingSq >= 0 && blackPawnsPerFile[indexToCol(blackKingSq)] === 0) {
    mgScore += shieldPenalty;
    egScore += shieldPenalty * 0.5;
  }

  // --- Rook on the opponent's second rank, more on an open file ---
  const ROOK_7TH_BONUS = 50;
  for (let f = 0; f < size; f++) {
    const open = whitePawnsPerFile[f] === 0 && blackPawnsPerFile[f] === 0;
    const bonus = open ? ROOK_7TH_BONUS + 40 : ROOK_7TH_BONUS;
    if (b[size + f] === (PIECE_ROOK | COLOR_WHITE)) {
      mgScore += bonus;
      egScore += bonus * 2;
    }
    if (b[(size - 2) * size + f] === (PIECE_ROOK | COLOR_BLACK)) {
      mgScore -= bonus;
      egScore -= bonus * 2;
    }
  }

  // --- Tapered evaluation ---
  const maxPhase = 24;
  phase = Math.min(phase, maxPhase);

  // Tempo bonus: small advantage for side to move
  const TEMPO_BONUS = 10;
  const score = (mgScore * phase + egScore * (maxPhase - phase)) / maxPhase;
  // `trunc` statt `round`: rundet für beide Farben gleich.
  return side * Math.trunc(score) + TEMPO_BONUS;
}

// =====================================================================
// Gewonnenes Endspiel
// =====================================================================

/** Vorsprung in Hundertstel Bauern, ab dem eine Seite auf Matt spielt. */
const WON_LEAD = 400;
/** So viel Figurenwert (ohne Bauern) darf der Gegner dabei noch haben. */
const WON_MAX_DEFENDERS = 650;
const WON_BONUS = 150;
const EDGE_WEIGHT = 25;
const KINGS_WEIGHT = 12;
const BISHOP_WEIGHT = 6;
const PAWN_STEP = 12;

/**
 * Klar gewonnen, und der Gegner hat kaum noch Figuren: Dann zählt nur noch das Matt.
 * Der verlierende König soll an den Rand, der gewinnende zu ihm, Bauern nach vorn.
 * Läufer bleiben beim eigenen König: Nur zusammen sperren sie den anderen ein.
 * Die übrigen Terme (Beweglichkeit, Turm auf der vorletzten Reihe) halten die Figuren
 * sonst dort fest, wo sie schön stehen. Aus Sicht von Weiß, sonst `null`.
 */
function evaluateWonEndgame(b: IntBoard): number | null {
  let lead = 0;
  let whitePieces = 0;
  let blackPieces = 0;
  let whiteSteps = 0;
  let blackSteps = 0;
  let whiteKing = -1;
  let blackKing = -1;
  const last = Math.sqrt(b.length) - 1;
  for (let sq = 0; sq < b.length; sq++) {
    if (b[sq] === PIECE_NONE) continue;
    const type = b[sq] & TYPE_MASK;
    const isWhite = (b[sq] & COLOR_MASK) === COLOR_WHITE;
    if (type === PIECE_KING) {
      if (isWhite) whiteKing = sq;
      else blackKing = sq;
      continue;
    }
    const value = EVAL_VALUES[type] || 0;
    lead += isWhite ? value : -value;
    if (type === PIECE_PAWN) {
      if (isWhite) whiteSteps += last - indexToRow(sq);
      else blackSteps += indexToRow(sq);
    } else if (isWhite) whitePieces += value;
    else blackPieces += value;
  }
  if (Math.abs(lead) < WON_LEAD || whiteKing < 0 || blackKing < 0) return null;
  const whiteWins = lead > 0;
  if ((whiteWins ? blackPieces : whitePieces) > WON_MAX_DEFENDERS) return null;

  const loser = whiteWins ? blackKing : whiteKing;
  const toEdge = Math.abs(indexToRow(loser) - last / 2) + Math.abs(indexToCol(loser) - last / 2);
  const apart =
    Math.abs(indexToRow(whiteKing) - indexToRow(blackKing)) +
    Math.abs(indexToCol(whiteKing) - indexToCol(blackKing));
  const winner = whiteWins ? whiteKing : blackKing;
  const bishop = (whiteWins ? COLOR_WHITE : COLOR_BLACK) | PIECE_BISHOP;
  let bishopsAway = 0;
  for (let sq = 0; sq < b.length; sq++) {
    if (b[sq] !== bishop) continue;
    bishopsAway += Math.max(
      Math.abs(indexToRow(sq) - indexToRow(winner)),
      Math.abs(indexToCol(sq) - indexToCol(winner))
    );
  }
  const bonus =
    WON_BONUS + toEdge * EDGE_WEIGHT - apart * KINGS_WEIGHT - bishopsAway * BISHOP_WEIGHT;
  return Math.round(lead + (whiteSteps - blackSteps) * PAWN_STEP + (whiteWins ? bonus : -bonus));
}

// =====================================================================
// Mobility helper functions
// =====================================================================

function countMobility(board: IntBoard, square: number, offsets: number[], color: number): number {
  let count = 0;
  const r = indexToRow(square) as number;
  const c = indexToCol(square) as number;

  for (const offset of offsets) {
    let curr = square;
    while (true) {
      curr += offset;
      if (!isValidSquare(curr, board)) break;

      const cr = indexToRow(curr);
      const cc = indexToCol(curr);

      // Diagonal wrap check
      if (offset === 1 || offset === -1) {
        if (cr !== r) break;
      } else if (Math.abs(offset) === getCurrentBoardSize()) {
        if (cc !== c) break;
      } else {
        const prev = curr - offset;
        const pr = indexToRow(prev);
        const pc = indexToCol(prev);
        if (Math.abs(cr - pr) !== 1 || Math.abs(cc - pc) !== 1) break;
      }

      const p = board[curr];
      if (p === PIECE_NONE) {
        count += 1;
      } else {
        if ((p & COLOR_MASK) !== color) count += 1;
        break;
      }
    }
  }
  return count;
}

function countKnightMobility(board: IntBoard, square: number, color: number): number {
  let count = 0;
  const n = getCurrentBoardSize();
  const KNIGHT_OFFSETS = [
    -2 * n - 1,
    -2 * n + 1,
    -n - 2,
    -n + 2,
    n - 2,
    n + 2,
    2 * n - 1,
    2 * n + 1,
  ];
  const r = indexToRow(square);
  const c = indexToCol(square);

  for (const offset of KNIGHT_OFFSETS) {
    const target = square + offset;
    if (!isValidSquare(target, board)) continue;

    const tr = indexToRow(target);
    const tc = indexToCol(target);

    // Verify knight move is L-shaped
    const dr = Math.abs(tr - r);
    const dc = Math.abs(tc - c);
    if (!((dr === 2 && dc === 1) || (dr === 1 && dc === 2))) continue;

    const p = board[target];
    if (p === PIECE_NONE || (p & COLOR_MASK) !== color) {
      count += 1;
    }
  }
  return count;
}

function isValidSquare(square: number, board: IntBoard): boolean {
  return square >= 0 && square < board.length;
}
