/**
 * Search module for Schach 9x9 AI.
 * Contains alpha-beta search, quiescence search, move ordering,
 * and the JS fallback search with iterative deepening.
 */

import {
  SQUARE_COUNT,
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
  PIECE_TYPE_INDEX,
  TYPE_MASK,
  COLOR_MASK,
  COLOR_WHITE,
  COLOR_BLACK,
} from './ai/BoardDefinitions';
import type { Move } from './ai/MoveGenerator';
import {
  getAllLegalMoves as genLegalInt,
  makeMove as makeMoveInt,
  undoMove as undoMoveInt,
  getAllCaptureMoves,
  isInCheck as checkInt,
  getRules,
  setRules,
  CR_WK,
  CR_WQ,
  CR_BK,
  CR_BQ,
  type RuleState,
} from './ai/MoveGenerator';
import { evaluate, type EvalConfig } from './evaluate';
import {
  computeZobristHash,
  TranspositionTable,
  zobristTable,
  sideToMoveValue,
  castlingWKValue,
  castlingWQValue,
  castlingBKValue,
  castlingBQValue,
  enPassantValue,
  type Hash64,
} from './ai/transpositionTable';
import { progressCallback, type AIProgressData } from './aiEngine';
import type { IntBoard } from './evaluate';

// =====================================================================
// Search constants
// =====================================================================
const MATE_SCORE = 20000;
const INFINITY = 30000;
const MAX_SEARCH_TIME = 8000; // 8 seconds max per search (measured default, unchanged from v1.7.0)

/**
 * Zeitlimit eines Suchlaufs, geteilt von Hauptsuche und Quiescence. Ist es einmal
 * abgelaufen, bleibt `stopped` gesetzt und jeder Knoten kehrt sofort zurück. Das
 * Ergebnis der angefangenen Iteration ist dann wertlos und wird verworfen.
 */
interface SearchClock {
  deadline: number;
  ticks: number;
  stopped: boolean;
}

function isTimeUp(clock: SearchClock): boolean {
  if (!clock.stopped && ++clock.ticks % 256 === 0 && performance.now() > clock.deadline) {
    clock.stopped = true;
  }
  return clock.stopped;
}

// =====================================================================
// Quiescence search — resolve captures to avoid horizon effect
// =====================================================================

function quiesce(
  b: IntBoard,
  alpha: number,
  beta: number,
  c: number,
  clock: SearchClock,
  evalConfig: EvalConfig
): number {
  if (isTimeUp(clock)) return alpha;

  const standPat = evaluate(b, c, evalConfig);
  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;

  // Delta pruning (sound): even capturing the most valuable non-king piece
  // plus a promotion cannot raise standPat above alpha, so no capture can
  // help -> stand pat. Upper bound = ANGEL (1220) + promotion gain (~800).
  // Pruning only a hopeless subtree; never changes the best move.
  const QSEARCH_DELTA = 2000;
  if (standPat + QSEARCH_DELTA < alpha) return alpha;

  const activeColorStr = c === COLOR_WHITE ? 'white' : 'black';
  // NOTE: H-Q2 (quiescence check-extension) was reverted. A baseline match
  // (NEW=H-Q1+H-Q2 vs OLD=H-Q1-only, 24 tactical-FEN games, repaired gate)
  // showed H-Q2 makes the engine WEAKER at fixed time (5 NEW wins vs 8 OLD
  // wins): generating all evasion moves under check instead of just captures
  // burns search depth per move. H-Q1 (delta pruning, sound) is kept.
  const inCheck = checkInt(b, c);

  const moves = getAllCaptureMoves(b, activeColorStr);

  if (!inCheck) {
    // MVV-LVA: wertvollstes Opfer zuerst, bei Gleichstand der billigste Angreifer.
    const valueAt = (sq: number): number => EVAL_VALUES[b[sq] & TYPE_MASK] || 0;
    moves.sort((m1, m2) => valueAt(m2.to) - valueAt(m1.to) || valueAt(m1.from) - valueAt(m2.from));
  }

  for (const move of moves) {
    const undo = makeMoveInt(b, move);
    const score = -quiesce(b, -beta, -alpha, c ^ COLOR_MASK, clock, evalConfig);
    undoMoveInt(b, undo);
    if (clock.stopped) return alpha;

    if (score >= beta) return beta;
    if (score > alpha) alpha = score;
  }

  return alpha;
}

// =====================================================================
// Move ordering — TT move, MVV-LVA, promotions, killers, history
// =====================================================================

function orderMoves(
  moves: Move[],
  b: IntBoard,
  ttBest: Move | null,
  killers: (Move | null)[],
  history: Int32Array
): Move[] {
  const PIECE_VALS: Record<number, number> = {
    [PIECE_PAWN]: 100,
    [PIECE_KNIGHT]: 320,
    [PIECE_BISHOP]: 330,
    [PIECE_ROOK]: 500,
    [PIECE_QUEEN]: 900,
    [PIECE_KING]: 20000,
    [PIECE_ARCHBISHOP]: 600,
    [PIECE_CHANCELLOR]: 700,
    [PIECE_ANGEL]: 1000,
    [PIECE_NIGHTRIDER]: 600,
  };

  return moves
    .map(move => {
      let score = 0;

      if (ttBest && move.from === ttBest.from && move.to === ttBest.to) {
        score = 2000000;
      } else {
        const target = b[move.to];
        if (target !== PIECE_NONE) {
          const victimVal = PIECE_VALS[target & TYPE_MASK] || 0;
          const attackerVal = PIECE_VALS[b[move.from] & TYPE_MASK] || 0;
          score = 1000000 + victimVal * 10 - attackerVal;
        } else {
          if (killers[0] && move.from === killers[0].from && move.to === killers[0].to) {
            score = 900000;
          } else if (killers[1] && move.from === killers[1].from && move.to === killers[1].to) {
            score = 800000;
          } else {
            const hIdx = move.from * 81 + move.to;
            score = history[hIdx] || 0;
          }
        }
      }

      if (move.promotion) {
        score += 1500000;
      }

      return { move, score };
    })
    .sort((a, b) => b.score - a.score)
    .map(item => item.move);
}

// EVAL_VALUES needed for quiesce sort
const EVAL_VALUES: Record<number, number> = {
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
// Singular Extensions - Extend search for forced/singular moves
// =====================================================================
// A singular move is one where all alternatives fail significantly
// lower than the best move. We search it one ply deeper.

const SINGULAR_DEPTH = 6; // Minimum depth for singular extensions
const SINGULAR_MARGIN = 100; // Margin to consider move singular

/** So viele Halbzüge ab der Wurzel prüft die Suche auf Stellungen der Partie. */
const REPETITION_PLIES = 2;
/** `ply` für Nebensuchen (Null-Move, Singular), die nicht auf der Zuglinie liegen. */
const OFF_LINE = 99;

function isSingularMove(
  board: IntBoard,
  d: number,
  bestMove: Move,
  bestScore: number,
  maximizing: boolean,
  color: number,
  clock: SearchClock,
  /** Führt den Zug aus, sucht mit dem Hash der neuen Stellung und nimmt ihn zurück. */
  scoreMove: (_move: Move, _d: number, _alpha: number, _beta: number) => number
): boolean {
  if (d < SINGULAR_DEPTH) return false;
  if (!bestMove) return false;

  // Don't extend in check (already forced)
  const activeColor = maximizing ? color : color ^ COLOR_MASK;
  if (checkInt(board, activeColor)) return false;

  // Search all other moves with reduced depth and tight bounds
  // around bestScore to verify no alternative is close
  const activeColorStr = activeColor === COLOR_WHITE ? 'white' : 'black';
  const legalMoves = genLegalInt(board, activeColorStr);

  for (const move of legalMoves) {
    // Skip the best move
    if (move.from === bestMove.from && move.to === bestMove.to) continue;

    // Search with reduced depth and tight window
    const margin = SINGULAR_MARGIN;
    const singularAlpha = bestScore - margin;
    const singularBeta = bestScore + margin;

    const score = scoreMove(move, d - 1 - 2, singularAlpha, singularBeta);
    if (clock.stopped) return false;

    // If any alternative is within margin, the move is NOT singular
    if (maximizing) {
      if (score >= singularAlpha) return false;
    } else {
      if (score <= singularBeta) return false;
    }
  }

  return true;
}

// =====================================================================
// JS Fallback Search — Alpha-Beta with TT, Move Ordering, Iterative Deepening
// =====================================================================

interface JsSearchResult {
  move: Move | null;
  score: number;
  nodes: number;
  depth: number;
}

export function createJsSearch(evalConfig: EvalConfig = { personality: 'NORMAL' }) {
  return {
    /**
     * @param rules Optional castling/EP state. When omitted, uses the current
     *   module rule state (default: no castling/EP). Search make/undo mutates
     *   and restores rules via UndoInfo, so the state at return matches entry.
     */
    async run(
      board: IntBoard,
      turnColor: 'white' | 'black',
      maxDepth: number,
      rules?: RuleState,
      timeLimitMs?: number,
      /** Kam diese Stellung in der Partie schon vor? Dann zählt sie als Remis. */
      isRepeated?: (_board: IntBoard) => boolean
    ): Promise<JsSearchResult> {
      if (rules) setRules(rules);
      // Snapshot so a mid-search abort cannot leak partial rights (defensive).
      const rulesAtEntry = { ...getRules() };
      const color = turnColor === 'white' ? COLOR_WHITE : COLOR_BLACK;
      const start = performance.now();
      // Caller budget (tutor hints). Omitted keeps the measured 8s engine cap.
      const timeCap =
        typeof timeLimitMs === 'number' && timeLimitMs > 0 ? timeLimitMs : MAX_SEARCH_TIME;
      const clock: SearchClock = { deadline: start + timeCap, ticks: 0, stopped: false };
      let nodes = 0;
      // Werte gelten aus Sicht der Seite an der Wurzel, Matt- und Remiswerte nur für
      // diese Suche. Reste einer früheren Suche hätten teils das falsche Vorzeichen.
      const tt = new TranspositionTable();
      tt.clear();

      const killers: (Move | null)[][] = [];
      for (let i = 0; i <= maxDepth; i++) killers[i] = [null, null];
      const history = new Int32Array(81 * 81);

      const NULL_MOVE_R = 1; // Null-Move-Reduktion
      const FUTILITY_MARGIN = 200;
      const RAZOR_MARGIN = 400;
      const ASPIRATION_WINDOW = 50;

      // Late Move Reductions (LMR) constants
      const LMR_BASE_DEPTH = 4; // Frozen for v1.8.0 (winner at d5: Score 0.1625 vs 0.138 baseline)
      const LMR_MOVE_COUNT = 3; // First N moves not reduced
      const LMR_MAX_REDUCTION = 3; // Max reduction

      function zobVal(piece: number, sq: number): [number, number] {
        const type = piece & TYPE_MASK;
        const color = piece & COLOR_MASK;
        const ti = PIECE_TYPE_INDEX[type];
        if (ti === -1) return [0, 0];
        return zobristTable[sq][ti][color === COLOR_WHITE ? 0 : 1];
      }

      // Pure incremental Zobrist update (M1.1, M1.2, M1.3): computes the child hash WITHOUT
      // mutating the board. Must be called BEFORE makeMoveInt applies `move`.
      function makeMoveHash(b: IntBoard, move: Move, hash: Hash64): Hash64 {
        let low = hash.low;
        let high = hash.high;
        const piece = b[move.from];
        const [zl, zh] = zobVal(piece, move.from);
        low ^= zl;
        high ^= zh;

        // EP: clear previous EP flag, then set new one after move
        if (move.flags === 'ep') {
          // EP victim sits on the mover's rank, victim's file = destination file.
          const width = Math.sqrt(b.length) | 0;
          const victimSq = move.from + ((move.to % width) - (move.from % width));
          const victim = b[victimSq];
          if (victim !== 0) {
            const [vl, vh] = zobVal(victim, victimSq);
            low ^= vl;
            high ^= vh;
          }
          const [pl, ph] = zobVal(piece, move.to);
          low ^= pl;
          high ^= ph; // EP never promotes
          // Set new EP file
          low ^= enPassantValue[0];
          high ^= enPassantValue[1];
        } else {
          // Clear any previous EP flag
          low ^= enPassantValue[0];
          high ^= enPassantValue[1];

          // Castling: update castling rights hash
          if (move.flags === 'castle-k' || move.flags === 'castle-q') {
            // Remove old castling rights
            low ^= castlingWKValue[0];
            high ^= castlingWKValue[1];
            low ^= castlingWQValue[0];
            high ^= castlingWQValue[1];
            // Rook move (part of castling)
            const rookFrom = move.flags === 'castle-k' ? move.from + 3 : move.from - 4;
            const rookTo = move.flags === 'castle-k' ? move.from + 1 : move.from - 1;
            const [rl1, rh1] = zobVal(b[rookFrom], rookFrom);
            low ^= rl1;
            high ^= rh1;
            const [rl2, rh2] = zobVal(b[rookTo], rookTo);
            low ^= rl2;
            high ^= rh2;
          } else {
            // King move removes both castling rights
            if (piece === (PIECE_KING | COLOR_WHITE)) {
              low ^= castlingWKValue[0];
              high ^= castlingWKValue[1];
              low ^= castlingWQValue[0];
              high ^= castlingWQValue[1];
            }
            if (piece === (PIECE_KING | COLOR_BLACK)) {
              low ^= castlingBKValue[0];
              high ^= castlingBKValue[1];
              low ^= castlingBQValue[0];
              high ^= castlingBQValue[1];
            }
            // Rook move from starting square removes that castling right
            if (piece === (PIECE_ROOK | COLOR_WHITE)) {
              if (move.from === 64) {
                low ^= castlingWKValue[0];
                high ^= castlingWKValue[1];
              } // h1
              if (move.from === 56) {
                low ^= castlingWQValue[0];
                high ^= castlingWQValue[1];
              } // a1
            }
            if (piece === (PIECE_ROOK | COLOR_BLACK)) {
              if (move.from === 0) {
                low ^= castlingBKValue[0];
                high ^= castlingBKValue[1];
              } // h8
              if (move.from === 7) {
                low ^= castlingBQValue[0];
                high ^= castlingBQValue[1];
              } // a8
            }
          }

          const newPiece = move.promotion
            ? (piece & COLOR_MASK) | (move.promotion & TYPE_MASK)
            : piece;
          const captured = b[move.to];
          if (captured !== 0) {
            const [cl, ch] = zobVal(captured, move.to);
            low ^= cl;
            high ^= ch;
          }
          const [nl, nh] = zobVal(newPiece, move.to);
          low ^= nl;
          high ^= nh;
        }
        low ^= sideToMoveValue[0];
        high ^= sideToMoveValue[1];
        return { low, high };
      }

      function search(
        b: IntBoard,
        d: number,
        alpha: number,
        beta: number,
        maximizing: boolean,
        ply: number,
        hash: Hash64
      ): { score: number; bestMove: Move | null } {
        const isRoot = ply === 0;
        nodes++;
        if (isTimeUp(clock)) return { score: 0, bestMove: null };
        // Vor der TT: Die Bewertung gilt nur für diese Partie, nicht für die Stellung.
        if (ply > 0 && ply <= REPETITION_PLIES && isRepeated?.(b))
          return { score: 0, bestMove: null };

        const ttEntry = tt.probe(hash.low, hash.high, d);
        let ttBest: Move | null = null;

        if (ttEntry && ttEntry.depth >= d) {
          ttBest = ttEntry.bestMove;
          if (ttEntry.flag === 'exact') return { score: ttEntry.score, bestMove: ttEntry.bestMove };
          if (ttEntry.flag === 'lower' && ttEntry.score >= beta)
            return { score: ttEntry.score, bestMove: ttEntry.bestMove };
          if (ttEntry.flag === 'upper' && ttEntry.score <= alpha)
            return { score: ttEntry.score, bestMove: ttEntry.bestMove };
        }

        if (d === 0) {
          const activeColor = maximizing ? color : color ^ COLOR_MASK;
          const qScore = maximizing
            ? quiesce(b, alpha, beta, activeColor, clock, evalConfig)
            : -quiesce(b, -beta, -alpha, activeColor, clock, evalConfig);
          // quiesce returns the score from the side-to-move's perspective; the caller
          // expects the ROOT color's perspective. For minimizing nodes: negamax-style
          // negation WITH a flipped window (-beta, -alpha).
          return { score: qScore, bestMove: null };
        }

        // Null-move pruning (never at the root: a null-move cutoff returns
        // bestMove === null, but the root is contractually required to return
        // a real move. A root null-move fail-high would otherwise leak a
        // null move up to the caller — see the move:null KI bug at high ELO.)
        if (!isRoot && d >= 3 && !checkInt(b, maximizing ? color : color ^ COLOR_MASK)) {
          let hasMaterial = false;
          const activeColor = maximizing ? color : color ^ COLOR_MASK;
          for (let i = 0; i < SQUARE_COUNT; i++) {
            const p = b[i];
            if (p !== PIECE_NONE && (p & COLOR_MASK) === activeColor) {
              const tp = p & TYPE_MASK;
              if (tp !== PIECE_PAWN && tp !== PIECE_KING) {
                hasMaterial = true;
                break;
              }
            }
          }
          if (hasMaterial) {
            const nullHash: Hash64 = {
              low: hash.low ^ sideToMoveValue[0],
              high: hash.high ^ sideToMoveValue[1],
            };
            if (maximizing) {
              const nullScore = search(
                b,
                d - 1 - NULL_MOVE_R,
                beta - 1,
                beta,
                !maximizing,
                OFF_LINE,
                nullHash
              );
              if (nullScore.score >= beta) return { score: beta, bestMove: null };
            } else {
              const nullScore = search(
                b,
                d - 1 - NULL_MOVE_R,
                alpha,
                alpha + 1,
                !maximizing,
                OFF_LINE,
                nullHash
              );
              if (nullScore.score <= alpha) return { score: alpha, bestMove: null };
            }
          }
        }

        // Futility / Razoring
        // Skip at root: razoring returns bestMove: null, which would lose the
        // actual move the root must report back to the caller.
        if (!isRoot && d <= 2 && d >= 1 && !checkInt(b, maximizing ? color : color ^ COLOR_MASK)) {
          const activeColor = maximizing ? color : color ^ COLOR_MASK;
          const standPat = evaluate(b, activeColor, evalConfig);
          const margin = d === 2 ? RAZOR_MARGIN : FUTILITY_MARGIN;
          if (maximizing) {
            if (standPat + margin < alpha) {
              const qScore = quiesce(b, alpha, beta, activeColor, clock, evalConfig);
              return { score: qScore, bestMove: null };
            }
          } else {
            if (standPat - margin > beta) {
              const qScore = -quiesce(b, -beta, -alpha, activeColor, clock, evalConfig);
              return { score: qScore, bestMove: null };
            }
          }
        }

        const activeColorStr =
          (maximizing ? color : color ^ COLOR_MASK) === COLOR_WHITE ? 'white' : 'black';
        const legalMoves = genLegalInt(b, activeColorStr);

        if (legalMoves.length === 0) {
          if (checkInt(b, maximizing ? color : color ^ COLOR_MASK)) {
            const score = maximizing ? -MATE_SCORE + (maxDepth - d) : MATE_SCORE - (maxDepth - d);
            return { score, bestMove: null };
          }
          return { score: 0, bestMove: null };
        }

        const ordered = orderMoves(legalMoves, b, ttBest, killers[d] || [null, null], history);
        const scoreMove = (move: Move, depth: number, lo: number, hi: number): number => {
          const childHash = makeMoveHash(b, move, hash);
          const undo = makeMoveInt(b, move);
          const { score } = search(b, depth, lo, hi, !maximizing, OFF_LINE, childHash);
          undoMoveInt(b, undo);
          return score;
        };
        let bestMove: Move | null = null;
        let bestScore = maximizing ? -INFINITY : INFINITY;
        const alphaAtEntry = alpha;
        const betaAtEntry = beta;

        // Track if we're in check (for LMR condition)
        const inCheck = checkInt(b, maximizing ? color : color ^ COLOR_MASK);

        if (maximizing) {
          let movesSearched = 0;
          for (const move of ordered) {
            movesSearched++;

            // --- Late Move Reductions (LMR) ---
            let reduction = 0;
            const isCapture = b[move.to] !== PIECE_NONE || move.flags === 'ep';
            const isPromotion = move.promotion !== undefined;
            const isTTMove = ttBest && move.from === ttBest.from && move.to === ttBest.to;
            const isCastle = move.flags === 'castle-k' || move.flags === 'castle-q';

            // Conditions for LMR: depth >= 3, not first few moves, not capture, not promotion, not TT move, not in check
            if (
              d >= LMR_BASE_DEPTH &&
              movesSearched > LMR_MOVE_COUNT &&
              !isCapture &&
              !isPromotion &&
              !isCastle &&
              !isTTMove &&
              !inCheck
            ) {
              // Standard LMR formula: reduction = log(depth) * log(movesSearched) / scale
              const depthLog = Math.log(d);
              const moveLog = Math.log(movesSearched);
              reduction = Math.min(LMR_MAX_REDUCTION, Math.floor((depthLog * moveLog) / 2.0));
              reduction = Math.max(1, reduction); // At least 1 ply reduction
            }

            const childHash = makeMoveHash(b, move, hash);
            const undo = makeMoveInt(b, move);
            let result: { score: number; bestMove: Move | null };

            if (reduction > 0) {
              // Reduced search first
              result = search(b, d - 1 - reduction, alpha, beta, !maximizing, ply + 1, childHash);

              // Flach geprüft und besser als bisher: genau nachrechnen, bevor es zählt.
              if (result.score > alpha) {
                result = search(b, d - 1, alpha, beta, !maximizing, ply + 1, childHash);
              }
            } else {
              // Full depth search
              result = search(b, d - 1, alpha, beta, !maximizing, ply + 1, childHash);
            }

            undoMoveInt(board, undo);

            if (clock.stopped) return { score: 0, bestMove };

            if (result.score > bestScore) {
              bestScore = result.score;
              bestMove = move;
            }
            alpha = Math.max(alpha, result.score);
            if (beta <= alpha) {
              if (b[move.to] === PIECE_NONE && move.flags !== 'ep') {
                const k = killers[d];
                if (k && !(k[0] && k[0].from === move.from && k[0].to === move.to)) {
                  k[1] = k[0];
                  k[0] = move;
                }
                history[move.from * 81 + move.to] += d * d;
              }
              break;
            }
          }

          // --- Singular Extension (after finding best move) ---
          if (d >= SINGULAR_DEPTH && bestMove && !inCheck && alpha < beta) {
            if (
              isSingularMove(board, d, bestMove, bestScore, maximizing, color, clock, scoreMove)
            ) {
              // Re-search best move with depth + 1
              const childHash = makeMoveHash(board, bestMove, hash);
              const undo = makeMoveInt(board, bestMove);
              const extResult = search(board, d, alpha, beta, !maximizing, ply + 1, childHash);
              undoMoveInt(board, undo);
              // If extension improves score, use it
              if (!clock.stopped && extResult.score > bestScore) {
                bestScore = extResult.score;
              }
            }
          }
        } else {
          let movesSearched = 0;
          for (const move of ordered) {
            movesSearched++;

            // --- Late Move Reductions (LMR) ---
            let reduction = 0;
            const isCapture = b[move.to] !== PIECE_NONE || move.flags === 'ep';
            const isPromotion = move.promotion !== undefined;
            const isTTMove = ttBest && move.from === ttBest.from && move.to === ttBest.to;
            const isCastle = move.flags === 'castle-k' || move.flags === 'castle-q';

            // Conditions for LMR: depth >= 3, not first few moves, not capture, not promotion, not TT move, not in check
            if (
              d >= LMR_BASE_DEPTH &&
              movesSearched > LMR_MOVE_COUNT &&
              !isCapture &&
              !isPromotion &&
              !isCastle &&
              !isTTMove &&
              !inCheck
            ) {
              const depthLog = Math.log(d);
              const moveLog = Math.log(movesSearched);
              reduction = Math.min(LMR_MAX_REDUCTION, Math.floor((depthLog * moveLog) / 2.0));
              reduction = Math.max(1, reduction);
            }

            const childHash = makeMoveHash(b, move, hash);
            const undo = makeMoveInt(b, move);
            let result: { score: number; bestMove: Move | null };

            if (reduction > 0) {
              // Reduced search first
              result = search(b, d - 1 - reduction, alpha, beta, !maximizing, ply + 1, childHash);

              // Ebenso für den Gegner, für ihn ist weniger besser.
              if (result.score < beta) {
                result = search(b, d - 1, alpha, beta, !maximizing, ply + 1, childHash);
              }
            } else {
              // Full depth search
              result = search(b, d - 1, alpha, beta, !maximizing, ply + 1, childHash);
            }

            undoMoveInt(board, undo);

            if (clock.stopped) return { score: 0, bestMove };

            if (result.score < bestScore) {
              bestScore = result.score;
              bestMove = move;
            }
            beta = Math.min(beta, result.score);
            if (beta <= alpha) {
              if (b[move.to] === PIECE_NONE && move.flags !== 'ep') {
                const k = killers[d];
                if (k && !(k[0] && k[0].from === move.from && k[0].to === move.to)) {
                  k[1] = k[0];
                  k[0] = move;
                }
                history[move.from * 81 + move.to] += d * d;
              }
              break;
            }
          }

          // --- Singular Extension (after finding best move) ---
          if (d >= SINGULAR_DEPTH && bestMove && !inCheck && alpha < beta) {
            if (
              isSingularMove(board, d, bestMove, bestScore, maximizing, color, clock, scoreMove)
            ) {
              // Re-search best move with depth + 1
              const childHash = makeMoveHash(board, bestMove, hash);
              const undo = makeMoveInt(board, bestMove);
              const extResult = search(board, d, alpha, beta, !maximizing, ply + 1, childHash);
              undoMoveInt(board, undo);
              if (!clock.stopped && extResult.score < bestScore) {
                bestScore = extResult.score;
              }
            }
          }
        }

        // Alle Werte gelten aus Sicht der Wurzel, die Grenzen also für beide Seiten gleich.
        const flag =
          bestScore <= alphaAtEntry ? 'upper' : bestScore >= betaAtEntry ? 'lower' : 'exact';
        tt.store(hash.low, hash.high, d, bestScore, flag, bestMove);
        return { score: bestScore, bestMove };
      }

      // Iterative Deepening with Aspiration Windows + Internal Iterative Reduction (IIR)
      let bestResult: { score: number; bestMove: Move | null } = { score: 0, bestMove: null };

      // IIR State tracking
      const lastScores: number[] = [];
      const IIR_WINDOW = 3; // Number of iterations to track for stability
      const IIR_STABILITY_THRESHOLD = 50; // Score delta considered "stable" (centipawns)
      let iirStableCount = 0;
      let iirUnstableCount = 0;

      // M1.1: incremental hash — initialize once via full recompute at the root.
      // The root hash MUST include castling rights and the EP target: the TT is
      // process-global and never cleared, so a rights-less root hash lets two
      // positions that differ only in rights collide. The stored best move can
      // then be illegal in the current position (castle/EP) — the `illegal-ours`
      // mechanism. `makeMoveHash` already maintains both incrementally, so the
      // root has to carry them too or the tree is keyed inconsistently.
      const rootHash = computeZobristHash(
        board,
        color,
        {
          wk: (rulesAtEntry.castling & CR_WK) !== 0,
          wq: (rulesAtEntry.castling & CR_WQ) !== 0,
          bk: (rulesAtEntry.castling & CR_BK) !== 0,
          bq: (rulesAtEntry.castling & CR_BQ) !== 0,
        },
        rulesAtEntry.ep >= 0 ? rulesAtEntry.ep : null
      );
      // Wer von der dritten Reihe doppelt ziehen darf, gehört ebenso zur Stellung.
      if (rulesAtEntry.thirdRank) rootHash.low ^= Math.imul(rulesAtEntry.thirdRank, 0x9e3779b1);

      for (let d = 1; d <= maxDepth; d++) {
        if (performance.now() - start > timeCap * 0.8) break;

        let prevScore = d === 1 ? 0 : bestResult.score;
        if (Math.abs(prevScore) > MATE_SCORE - 200) prevScore = 0;

        // --- Internal Iterative Reduction (IIR) ---
        // Adjust aspiration window based on score stability
        let aspirationMult = 1;
        if (lastScores.length >= 2) {
          const delta = Math.abs(
            lastScores[lastScores.length - 1] - lastScores[lastScores.length - 2]
          );
          if (delta <= IIR_STABILITY_THRESHOLD) {
            iirStableCount++;
            iirUnstableCount = 0;
            // Stable: tighten aspiration window for efficiency
            if (iirStableCount >= 2) aspirationMult = 0.5;
          } else {
            iirUnstableCount++;
            iirStableCount = 0;
            // Unstable: widen aspiration window to avoid re-searches
            if (iirUnstableCount >= 1) aspirationMult = 2.0;
          }
        }

        const a = prevScore - ASPIRATION_WINDOW * aspirationMult;
        const be = prevScore + ASPIRATION_WINDOW * aspirationMult;
        let result = search(board, d, a, be, true, 0, rootHash);

        // Außerhalb des Fensters ist das Ergebnis nur eine Grenze. Dann mit offenem
        // Fenster suchen: Ein bloß weiteres machte bei großem Vorsprung alle Züge gleich.
        if (!clock.stopped && (result.score <= a || result.score >= be)) {
          result = search(board, d, -INFINITY, INFINITY, true, 0, rootHash);
        }

        // Track scores for IIR
        lastScores.push(result.score);
        if (lastScores.length > IIR_WINDOW) lastScores.shift();

        // IIR: Skip depth if score is extremely stable (diminishing returns)
        // Only skip if we have enough data and time permits next depth
        const shouldSkipDepth =
          d >= 4 &&
          lastScores.length >= 3 &&
          Math.abs(lastScores[lastScores.length - 1] - lastScores[lastScores.length - 2]) < 10 &&
          Math.abs(lastScores[lastScores.length - 2] - lastScores[lastScores.length - 3]) < 10 &&
          performance.now() - start < timeCap * 0.5;

        // Only promote a result that actually carries a move. A null-move or
        // time-abort cutoff at the root can return bestMove === null; never let
        // that clobber a previously good (move-bearing) iteration.
        if (result.bestMove && (!clock.stopped || !bestResult.bestMove)) bestResult = result;
        if (clock.stopped) break;

        // Report progress at each depth iteration
        if (progressCallback) {
          progressCallback({
            depth: d,
            nodes,
            time: performance.now() - start,
            score: result.score,
            pv: result.bestMove ? `${result.bestMove.from}-${result.bestMove.to}` : undefined,
          } as AIProgressData);
        }

        if (Math.abs(result.score) > MATE_SCORE - 100) break;

        // IIR: Skip one stable depth to spend the budget on deeper/worthwhile
        // plies. We never skip the final iteration, so the reported result is
        // complete. The loop body (progress, mate-check) of the skipped depth is
        // intentionally omitted — the next iteration runs it.
        if (shouldSkipDepth && d + 1 < maxDepth) {
          d++;
          continue;
        }
      }

      // Selbst wenn die Zeit vor dem ersten bewerteten Zug ablief: einen Zug gibt es.
      if (!bestResult.bestMove) {
        bestResult.bestMove = genLegalInt(board, turnColor)[0] ?? null;
      }

      // Restore entry rights (make/undo should already have; defensive).
      setRules(rulesAtEntry);
      return { move: bestResult.bestMove, score: bestResult.score, nodes, depth: maxDepth };
    },
  };
}
