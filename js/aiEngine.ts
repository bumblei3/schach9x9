/**
 * AI Bridge Layer for Schach 9x9.
 * Thin wrapper that delegates to search.ts and evaluate.ts.
 * Handles WASM worker communication, board conversion, and public API.
 */

import { logger } from './logger';
import { AI_PERSONALITIES } from './ai/personalities';
import { getCurrentBoardSize } from './config';
import {
  calculateTimeAllocation,
  detectTacticalComplexity,
  type TimeAllocationParams,
} from './ai/timeManagement';
import { setOpeningBook, queryOpeningBook } from './ai/OpeningBook';
import {
  getAllLegalMoves as genLegalInt,
  makeMove as makeMoveInt,
  undoMove as undoMoveInt,
  isInCheck as checkInt,
  isSquareAttacked as isSquareAttackedInt,
  findKing as findKingInt,
  see as seeInt,
  getAllThreats,
  getRules,
  setRules,
  type RuleState,
  type Move,
  // Note: Piece constants (PIECE_*, COLOR_*) are re-exported from BoardDefinitions below
} from './ai/MoveGenerator';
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
  COLOR_WHITE,
  COLOR_BLACK,
  TYPE_MASK,
  COLOR_MASK,
} from './ai/BoardDefinitions';
import type { Player, Square, Piece, PieceType } from './types/core.js';
import { computeZobristHash } from './ai/transpositionTable';

// Re-export evaluate module
export { evaluate, type IntBoard } from './evaluate';
import { evaluate, EVAL_VALUES, type EvalConfig } from './evaluate';

// Re-export search module
import { createJsSearch } from './search';

export { computeZobristHash };

import { thirdRankPawns } from './ai/ruleState.js';
export { rulesFromPosition } from './ai/ruleState.js';
export type { RuleState } from './ai/ruleState.js';

// --- Types ---

export interface EloParams {
  maxDepth: number;
  elo: number;
  personality?: string;
}

export interface TimeParams {
  elo?: number;
  personality?: string;
  maxDepth?: number;
  // Adaptive time management
  whiteTime?: number;
  blackTime?: number;
  whiteIncrement?: number;
  blackIncrement?: number;
  maxTimeMs?: number;
  // Search behavior (populated by adaptive time management)
  searchParams?: {
    aspirationMultiplier?: number;
    probCutEnabled?: boolean;
    lmrAggressiveness?: number;
    singularExtensionsEnabled?: boolean;
  };
  timeLimitMs?: number;
}

export interface MoveResult {
  from: Square;
  to: Square;
  promotion?: string | PieceType;
  capture?: boolean;
  score?: number;
  piece?: PieceType;
}

export interface SearchResult {
  move: MoveResult | null;
  score: number;
  depth: number;
  nodes: number;
  pv?: string; // Principal variation as UCI move string
}

export interface UndoInfo {
  move: MoveResult;
  captured: Piece | null;
  oldHasMoved: boolean;
}

export type UiBoard = (Piece | null)[][];
type IntBoard = Int8Array;

// --- Board conversion ---

const TYPE_MAP_TO_INT: Record<string, number> = {
  p: PIECE_PAWN,
  n: PIECE_KNIGHT,
  b: PIECE_BISHOP,
  r: PIECE_ROOK,
  q: PIECE_QUEEN,
  k: PIECE_KING,
  a: PIECE_ARCHBISHOP,
  c: PIECE_CHANCELLOR,
  e: PIECE_ANGEL,
  j: PIECE_NIGHTRIDER,
};

const TYPE_INT_TO_STR: Record<number, string> = {
  [PIECE_PAWN]: 'p',
  [PIECE_KNIGHT]: 'n',
  [PIECE_BISHOP]: 'b',
  [PIECE_ROOK]: 'r',
  [PIECE_QUEEN]: 'q',
  [PIECE_KING]: 'k',
  [PIECE_ARCHBISHOP]: 'a',
  [PIECE_CHANCELLOR]: 'c',
  [PIECE_ANGEL]: 'e',
  [PIECE_NIGHTRIDER]: 'j',
};

/** Gleiches Format wie `getBoardHash` in `js/move/MoveValidator.ts`. */
export function positionKey(board: IntBoard): string {
  const size = Math.sqrt(board.length) | 0;
  let key = '';
  for (let sq = 0; sq < board.length; sq++) {
    const piece = board[sq];
    if (piece === PIECE_NONE) continue;
    const color = (piece & COLOR_MASK) === COLOR_WHITE ? 'w' : 'b';
    key += `${color}${TYPE_INT_TO_STR[piece & TYPE_MASK]}${Math.floor(sq / size)}${sq % size};`;
  }
  return key;
}

export function convertBoardToInt(uiBoard: UiBoard | IntBoard): IntBoard {
  if (uiBoard instanceof Int8Array) return uiBoard;
  const size = uiBoard.length;
  const board = new Int8Array(size * size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const p = uiBoard[r][c];
      if (p) {
        const type = TYPE_MAP_TO_INT[p.type] || PIECE_NONE;
        const color = p.color === 'white' ? COLOR_WHITE : COLOR_BLACK;
        board[r * size + c] = type | color;
      }
    }
  }
  return board;
}

// --- Board conversion ---

function convertMoveToResult(
  move: { from: number; to: number; promotion?: number } | null,
  size = getCurrentBoardSize()
): MoveResult | null {
  if (!move) return null;
  return {
    from: { r: Math.floor(move.from / size), c: move.from % size },
    to: { r: Math.floor(move.to / size), c: move.to % size },
    promotion: move.promotion ? TYPE_INT_TO_STR[move.promotion] || undefined : undefined,
  };
}

// --- Elo params ---

export function getParamsForElo(elo: number): EloParams {
  const depth = elo < 1000 ? 3 : elo < 1400 ? 4 : elo < 1800 ? 5 : elo < 2200 ? 6 : 7;
  return { maxDepth: depth, elo };
}

// --- Public API ---

export async function getBestMove(
  uiBoard: UiBoard,
  turnColor: Player,
  maxDepth: number = 4,
  _difficulty: string = 'expert',
  timeParams: TimeParams = {},
  rules?: RuleState
): Promise<MoveResult | null> {
  const result = await getBestMoveDetailed(
    uiBoard,
    turnColor,
    maxDepth,
    timeParams,
    undefined,
    rules
  );
  if (!result || !result.move) return null;
  const move = result.move;
  move.score = result.score;
  return move;
}

export async function getBestMoveDetailed(
  uiBoard: UiBoard,
  turnColor: Player,
  maxDepth: number = 4,
  timeParams: TimeParams = {},
  moveNumber?: number,
  rules?: RuleState,
  /** Bisherige Stellungen der Partie (`game.positionHistory`). */
  positionHistory?: readonly string[]
): Promise<SearchResult | null> {
  const board = convertBoardToInt(uiBoard);
  // Install this position's castling/EP state before any move generation.
  if (rules) setRules(rules);

  if (moveNumber !== undefined && moveNumber < 25) {
    const bookMove = queryOpeningBook(uiBoard, moveNumber);
    if (bookMove) {
      logger.info(
        `[AiEngine] Opening Book Move: ${bookMove.from.r},${bookMove.from.c} -> ${bookMove.to.r},${bookMove.to.c}`
      );
      return { move: bookMove, score: 0, depth: 0, nodes: 0 };
    }
  }

  let config = timeParams;
  if (timeParams.elo) {
    const eloParams = getParamsForElo(timeParams.elo);
    config = { ...timeParams, ...eloParams };
    // An explicit maxDepth from the caller overrides the Elo-derived default.
    // This lets benchmarking/tools pin an exact search depth; UI/worker callers
    // that only pass `elo` keep the Elo-scaled depth as before.
    maxDepth = timeParams.maxDepth ?? config.maxDepth!;
  }

  // --- ADAPTIVE TIME MANAGEMENT ---
  // Extract clock info from config
  const whiteTime = config.whiteTime ?? 300;
  const blackTime = config.blackTime ?? 300;
  const whiteIncrement = config.whiteIncrement ?? 0;
  const blackIncrement = config.blackIncrement ?? 0;

  // Detect tactical complexity for time allocation
  // Create a mutable copy for the tactical detection functions which expect IntBoard
  const tacticalBoard = new Int8Array(board);
  const hasTacticalComplexity = detectTacticalComplexity(
    tacticalBoard as unknown as ReadonlyArray<number>,
    turnColor === 'white' ? 16 : 32,
    (b: ReadonlyArray<number>, c: string) => genLegalInt(b as unknown as IntBoard, c as Player),
    (b: ReadonlyArray<number>, sq: number, byColor: number) =>
      isSquareAttackedInt(b as unknown as IntBoard, sq, byColor)
  );

  // Count pieces for game phase detection
  const pieceCount = board.filter(p => p !== 0).length;

  // Calculate time allocation
  const personalityKey = config.personality || 'NORMAL';
  const personality = AI_PERSONALITIES[personalityKey] || AI_PERSONALITIES.balanced;
  // Time factor and aggression reserved for future use

  // Build time allocation params
  const timeAllocParams: TimeAllocationParams = {
    moveNumber: moveNumber ?? 1,
    whiteTime,
    blackTime,
    whiteIncrement,
    blackIncrement,
    isWhiteTurn: turnColor === 'white',
    pieceCount,
    isInCheck: checkInt(board, turnColor === 'white' ? 16 : 32),
    hasTacticalComplexity,
    personality: personalityKey,
    baseMaxDepth: maxDepth,
    maxTimeMs: config.maxTimeMs ?? 30000,
  };

  const timeAllocResult = calculateTimeAllocation(timeAllocParams);

  // Use adaptive depth and time
  const adaptiveMaxDepth = timeAllocResult.targetDepth;
  const timeLimitMs = timeAllocResult.allocatedTimeMs;

  logger.debug(
    `[AiEngine] Adaptive time: ${timeLimitMs}ms, depth: ${adaptiveMaxDepth}, reason: ${timeAllocResult.timeBudgetInfo.reason}, emergency: ${timeAllocResult.timeBudgetInfo.emergencyReserve}`
  );

  // Override maxDepth with adaptive value
  maxDepth = adaptiveMaxDepth;

  // Pass search behavior params to WASM via config
  config.searchParams = timeAllocResult.searchParams;
  config.timeLimitMs = timeLimitMs;

  const personalityId = personality.wasmPersonality;
  const elo = config.elo || 2500;

  logger.debug('[AiEngine] Using JS Search');
  const jsResult = await runJsSearch(
    board,
    turnColor,
    maxDepth,
    elo,
    personalityId,
    undefined,
    rules,
    positionHistory
  );
  if (jsResult) {
    let move = convertMoveToResult(jsResult.move);
    // Elo-based blunder: at low Elo, occasionally pick a suboptimal move
    // (was previously handled by the WASM search.rs blunder simulation).
    if (elo && elo < 1400) {
      const blunderChance = (1400 - elo) / 1400; // ~0.43 at 800, ~0.29 at 1000
      if (Math.random() < blunderChance) {
        // Absichtlich die Schnellbewertung, nicht getTopMoves: Dessen Tipps sind
        // gut, der Patzer eines schwachen Gegners soll es nicht sein.
        if (rules) setRules(rules);
        const top = rankByQuickEval(board, turnColor)
          .slice(0, 3)
          .map(q => ({ move: convertMoveToResult(q.move) }));
        // Pick from candidates other than the best move (guaranteed suboptimal)
        const alternatives = top.filter(
          t =>
            t.move &&
            !(
              t.move.from.r === move?.from.r &&
              t.move.from.c === move?.from.c &&
              t.move.to.r === move?.to.r &&
              t.move.to.c === move?.to.c
            )
        );
        if (alternatives.length > 0) {
          const pick = alternatives[Math.floor(Math.random() * alternatives.length)];
          move = pick.move;
        }
      }
    }
    return { score: jsResult.score, move, nodes: jsResult.nodes, depth: jsResult.depth };
  }
  return null;
}

// --- JS Search (primary engine, no WASM) ---

interface JsSearchResult {
  move: { from: number; to: number; promotion?: number } | null;
  score: number;
  nodes: number;
  depth: number;
}

async function runJsSearch(
  board: IntBoard,
  turnColor: Player,
  maxDepth: number,
  _elo: number,
  personality: string,
  timeLimitMs?: number,
  rules?: RuleState,
  positionHistory?: readonly string[]
): Promise<JsSearchResult> {
  const jsSearch = createJsSearch({ personality: personality as EvalConfig['personality'] });
  const seen = positionHistory?.length ? new Set(positionHistory) : null;
  return jsSearch.run(
    board,
    turnColor,
    maxDepth,
    rules,
    timeLimitMs,
    seen ? b => seen.has(positionKey(b)) : undefined
  );
}

// --- Top Moves (tutor) ---

const MATE_SCORE = 100000;

function isSameMove(
  a: { from: number; to: number; promotion?: number },
  b: { from: number; to: number; promotion?: number }
): boolean {
  return a.from === b.from && a.to === b.to && (a.promotion ?? 0) === (b.promotion ?? 0);
}

/** Legal moves by material and centre after the move, without any reply. */
function rankByQuickEval(board: IntBoard, turnColor: Player): { move: Move; score: number }[] {
  const color = turnColor === 'white' ? COLOR_WHITE : COLOR_BLACK;
  const size = getCurrentBoardSize();
  const mid = (size - 1) / 2;
  const quickEval = (b: IntBoard): number => {
    let s = 0;
    for (let i = 0; i < b.length; i++) {
      const p = b[i];
      if (p !== PIECE_NONE) {
        const val = EVAL_VALUES[p & TYPE_MASK] || 0;
        const row = Math.floor(i / size);
        const col = i % size;
        const cb = 2 * mid - Math.abs(row - mid) - Math.abs(col - mid);
        s += (p & COLOR_MASK) === color ? val + cb * 5 : -(val + cb * 5);
      }
    }
    return s;
  };
  return genLegalInt(board, turnColor)
    .map(move => {
      const undo = makeMoveInt(board, move);
      const score = quickEval(board);
      undoMoveInt(board, undo);
      return { move, score };
    })
    .sort((a, b) => b.score - a.score);
}

export async function getTopMoves(
  uiBoard: UiBoard,
  turnColor: Player,
  count: number = 3,
  searchDepth: number = 2,
  maxTimeMs: number = 5000,
  moveNumber?: number,
  rules?: RuleState,
  /** Wird immer bewertet, auch wenn die Vorauswahl den Zug nicht enthält. */
  include?: { from: Square; to: Square; promotion?: string },
  /** Bisherige Stellungen der Partie: Wer sie wiederholt, kommt nicht voran. */
  positionHistory?: readonly string[]
): Promise<SearchResult[]> {
  const seen = new Set(positionHistory);
  const board = convertBoardToInt(uiBoard);
  // Install this position's castling/EP state before any move generation.
  if (rules) setRules(rules);
  const bookMoves: SearchResult[] = [];
  if (moveNumber !== undefined && moveNumber < 25) {
    const bookMove = queryOpeningBook(uiBoard, moveNumber);
    if (bookMove) {
      bookMoves.push({ move: bookMove, score: 50, depth: 0, nodes: 0 });
      count = Math.max(1, count - 1);
    }
  }
  const startTime = performance.now();
  const legalMoves = genLegalInt(board, turnColor);
  if (legalMoves.length === 0) return [];
  const quickScores = rankByQuickEval(board, turnColor);
  const moveScores: { move: Move; score: number; nodes: number }[] = [];
  // One ply less than requested because several candidates are searched in
  // sequence; the tutor still ends up at least as deep as the opponent
  // (bonus is +2).
  const loopDepth = Math.max(2, searchDepth - 1);
  const remaining = (): number => maxTimeMs - (performance.now() - startTime);

  // The engine's own choice is always a candidate: the static pre-sort below
  // only sees captures and centre squares and would miss quiet best moves.
  let candidates = quickScores.slice(0, 8).map(q => q.move);
  try {
    const root = await runJsSearch(
      board,
      turnColor,
      loopDepth,
      0,
      'NORMAL',
      maxTimeMs / 4,
      rules,
      positionHistory
    );
    const best = root.move && legalMoves.find(m => isSameMove(m, root.move!));
    if (best) candidates = [best, ...candidates.filter(m => !isSameMove(m, best))].slice(0, 8);
  } catch {
    // Candidates from the pre-sort are enough.
  }
  if (include) {
    // Second place: the time budget must not run out before this move.
    const size = uiBoard.length;
    const from = include.from.r * size + include.from.c;
    const to = include.to.r * size + include.to.c;
    // Promotions come in several variants; without a chosen piece the quick
    // ranking puts the best first.
    const played = quickScores.map(q => q.move).filter(m => m.from === from && m.to === to);
    let wanted = include.promotion
      ? played.find(m => TYPE_INT_TO_STR[m.promotion ?? 0] === include.promotion)
      : played[0];
    if (!wanted && played[0]?.promotion) {
      // The generator only knows q/r/b/n; angel, chancellor and archbishop are
      // legal promotions for the player too.
      const type = Object.keys(TYPE_INT_TO_STR).find(
        k => TYPE_INT_TO_STR[Number(k)] === include.promotion
      );
      if (type) wanted = { ...played[0], promotion: Number(type) };
    }
    const known = (m: Move): boolean =>
      include.promotion ? !!wanted && isSameMove(m, wanted) : m.from === from && m.to === to;
    const own = candidates.find(known) ?? wanted;
    if (own && candidates[0] !== own) {
      candidates = candidates.filter(m => m !== own);
      candidates.splice(1, 0, own);
    }
  }

  const opponent: Player = turnColor === 'white' ? 'black' : 'white';
  for (let i = 0; i < candidates.length; i++) {
    // Der gespielte Zug (Platz 0 oder 1) wird auch nach Ablauf noch kurz bewertet.
    if (remaining() < 50 && !(include && i <= 1)) break;
    const move = candidates[i];
    // Score the position AFTER the move. Searching the unchanged board gave
    // every candidate the same score, so a hint could hang the queen.
    const undo = makeMoveInt(board, move);
    const rulesAfter = { ...getRules() };
    try {
      if (genLegalInt(board, opponent).length === 0) {
        const mate = checkInt(board, opponent === 'white' ? COLOR_WHITE : COLOR_BLACK);
        moveScores.push({ move, score: mate ? MATE_SCORE : 0, nodes: 1 });
      } else if (seen.has(positionKey(board))) {
        moveScores.push({ move, score: 0, nodes: 1 });
      } else {
        const budget = Math.max(50, remaining() / (candidates.length - i));
        const reply = await runJsSearch(
          board,
          opponent,
          loopDepth - 1,
          0,
          'NORMAL',
          budget,
          rulesAfter,
          positionHistory
        );
        moveScores.push({ move, score: -reply.score, nodes: reply.nodes });
      }
    } catch {
      // No score, no hint: an unsearched move must not outrank a searched one.
    } finally {
      setRules(rulesAfter);
      undoMoveInt(board, undo);
    }
  }
  moveScores.sort((a, b) => b.score - a.score);

  // Guaranteed fallback: if WASM/search failed but we have legal moves,
  // return them with their quick-eval scores (at least something useful)
  if (moveScores.length === 0 && legalMoves.length > 0) {
    for (const { move, score } of quickScores.slice(0, count)) {
      moveScores.push({ move, score, nodes: 0 });
    }
    moveScores.sort((a, b) => b.score - a.score);
  }

  return [
    ...bookMoves,
    ...moveScores.slice(0, count).map(ms => ({
      move: convertMoveToResult(ms.move as unknown as { from: number; to: number }),
      score: ms.score,
      depth: loopDepth,
      nodes: ms.nodes,
    })),
  ];
}

/** Weniger Verlust als ein halber Bauer ist kein Fehler, den jemand bemerkt. */
const MIN_MISTAKE_LOSS = 50;

/**
 * Ein Fehler, wie ihn ein Mensch macht: ein naheliegender Zug (Schlagzug, Zentrum),
 * der höchstens `maxLoss` schlechter ist als der beste. `null`, wenn es keinen gibt.
 */
export async function getPlausibleMistake(
  uiBoard: UiBoard,
  turnColor: Player,
  maxLoss: number,
  rules?: RuleState
): Promise<SearchResult | null> {
  const moves = await getTopMoves(uiBoard, turnColor, 8, 3, 1000, undefined, rules);
  if (moves.length === 0) return null;
  const best = moves[0].score;
  const mistakes = moves.filter(m => {
    const loss = best - m.score;
    return loss >= MIN_MISTAKE_LOSS && loss <= maxLoss;
  });
  return mistakes[Math.floor(Math.random() * mistakes.length)] ?? null;
}

// --- Position Analysis ---

export async function analyzePosition(
  uiBoard: UiBoard,
  turnColor: Player,
  rules?: RuleState
): Promise<SearchResult | null> {
  return getBestMoveDetailed(uiBoard, turnColor, 4, {}, undefined, rules);
}

export async function evaluatePosition(uiBoard: UiBoard, forColor: Player): Promise<number> {
  const board = convertBoardToInt(uiBoard);
  const c = forColor === 'white' ? COLOR_WHITE : COLOR_BLACK;
  return evaluate(board, c);
}

// --- UI Helpers ---

export function getAllLegalMoves(uiBoard: UiBoard, turnColor: Player): MoveResult[] {
  const board = convertBoardToInt(uiBoard);
  const before = getRules();
  setRules({ ...before, thirdRank: thirdRankPawns(uiBoard) });
  const intMoves = genLegalInt(board, turnColor);
  setRules(before);
  return intMoves
    .map(m => convertMoveToResult(m as unknown as { from: number; to: number }, uiBoard.length))
    .filter(Boolean) as MoveResult[];
}

export function isSquareAttacked(uiBoard: UiBoard, r: number, c: number, color: Player): boolean {
  const board = convertBoardToInt(uiBoard);
  const size = uiBoard.length;
  return isSquareAttackedInt(board, r * size + c, color === 'white' ? COLOR_WHITE : COLOR_BLACK);
}

export function findKing(uiBoard: UiBoard, turnColor: Player): Square | null {
  const board = convertBoardToInt(uiBoard);
  const c = turnColor === 'white' ? COLOR_WHITE : COLOR_BLACK;
  const idx = findKingInt(board, c);
  if (idx < 0) return null;
  return { r: Math.floor(idx / uiBoard.length), c: idx % uiBoard.length };
}

export function see(uiBoard: UiBoard, from: Square, to: Square): number {
  const board = convertBoardToInt(uiBoard);
  const size = uiBoard.length;
  return seeInt(board, { from: from.r * size + from.c, to: to.r * size + to.c });
}

export function makeMove(uiBoard: UiBoard, move: { from: Square; to: Square }): UndoInfo | null {
  const piece = uiBoard[move.from.r][move.from.c];
  const captured = uiBoard[move.to.r][move.to.c];
  uiBoard[move.to.r][move.to.c] = piece;
  uiBoard[move.from.r][move.from.c] = null;
  if (piece) (piece as Piece & { hasMoved?: boolean }).hasMoved = true;
  return { move, captured, oldHasMoved: false };
}

export function undoMove(uiBoard: UiBoard, undoInfo: UndoInfo | null): void {
  if (!undoInfo) return;
  const { move, captured } = undoInfo;
  const piece = uiBoard[move.to.r][move.to.c];
  uiBoard[move.from.r][move.from.c] = piece;
  uiBoard[move.to.r][move.to.c] = captured;
}

export function isInCheck(uiBoard: UiBoard, color: Player): boolean {
  const board = convertBoardToInt(uiBoard);
  const c = color === 'white' ? COLOR_WHITE : COLOR_BLACK;
  return checkInt(board, c);
}

export interface AIProgressData {
  depth?: number;
  nodes?: number;
  time?: number;
  score?: number;
  pv?: string;
  [key: string]: number | string | undefined;
}

export let progressCallback: ((_progress: AIProgressData) => void) | null = null;
export function setProgressCallback(_cb: ((_progress: AIProgressData) => void) | null): void {
  progressCallback = _cb || null;
}

// Re-exports
export {
  setOpeningBook,
  queryOpeningBook,
  getAllThreats,
  PIECE_KING,
  PIECE_QUEEN,
  COLOR_WHITE,
  COLOR_BLACK,
  PIECE_PAWN,
  PIECE_KNIGHT,
  PIECE_BISHOP,
  PIECE_ROOK,
  PIECE_ARCHBISHOP,
  PIECE_CHANCELLOR,
  PIECE_ANGEL,
  PIECE_NIGHTRIDER,
  PIECE_NONE,
};
