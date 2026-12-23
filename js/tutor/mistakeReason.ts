/**
 * Sagt in einem Satz, warum ein Zug ein Fehler war.
 *
 * Grundlage ist die stärkste Antwort des Gegners aus der Analyse. Behauptet wird
 * nur, was sich auf dem Brett nachprüfen lässt. Sonst gibt es keine Erklärung.
 */
import { convertBoardToInt, positionKey } from '../aiEngine.js';
import { EVAL_VALUES } from '../evaluate.js';
import { rulesFromPosition, type LastMoveInput } from '../ai/ruleState.js';
import {
  getAllLegalMoves,
  getRules,
  isInCheck,
  makeMove,
  see,
  setRules,
  type Move,
} from '../ai/MoveGenerator.js';
import {
  COLOR_BLACK,
  COLOR_MASK,
  COLOR_WHITE,
  PIECE_KING,
  PIECE_NONE,
  TYPE_MASK,
} from '../ai/BoardDefinitions.js';
import type { PieceType as AnyPiece, Player, Square } from '../types/core.js';
import type { ReviewBoard } from './gameReview.js';
import { timesSeen } from '../move/repetition.js';

type PieceType = Exclude<AnyPiece, null>;
type Step = { from: Square; to: Square };

export type MistakeReason =
  /** Der Gegner setzt sofort matt. */
  | { kind: 'mate'; reply: Step }
  /** Der Gegner gewinnt eine Figur. */
  | { kind: 'loses'; reply: Step; piece: PieceType }
  /** Der Gegner greift zwei Figuren zugleich an. */
  | { kind: 'fork'; reply: Step; pieces: [PieceType, PieceType] }
  /** Der Gegner gibt Schach und greift dabei eine Figur an. */
  | { kind: 'checkFork'; reply: Step; piece: PieceType };

export type MissedChance = { kind: 'mate' } | { kind: 'wins'; piece: PieceType };

export interface MistakePosition {
  board: ReviewBoard;
  lastMove: LastMoveInput | null;
  played: Step;
  accepted: Step[];
  /** Stärkste Antwort des Gegners auf `played`. */
  reply?: Step;
}

/** Ab hier (in Hundertstel Bauern) gilt eine Figur als gewonnen, ein Bauer reicht nicht. */
const MIN_GAIN = 150;
const TYPES = '.pnbrqkacej';

function isStep(m: Move, s: Step, size: number): boolean {
  return m.from === s.from.r * size + s.from.c && m.to === s.to.r * size + s.to.c;
}

/** Rechnet auf einem eigenen Brett und stellt die globalen Zugregeln danach wieder her. */
function withPosition<T>(
  position: MistakePosition,
  run: (_board: Int8Array, _mover: Player, _opponent: Player) => T
): T | null {
  const { board, played, lastMove } = position;
  const mover = board[played.from.r]?.[played.from.c]?.color;
  if (!mover) return null;
  const before = getRules();
  try {
    setRules(rulesFromPosition(board, lastMove));
    const copy = Int8Array.from(convertBoardToInt(board));
    return run(copy, mover, mover === 'white' ? 'black' : 'white');
  } finally {
    setRules(before);
  }
}

const bit = (color: Player): number => (color === 'white' ? COLOR_WHITE : COLOR_BLACK);
const typeAt = (board: Int8Array, sq: number): PieceType =>
  TYPES[board[sq] & TYPE_MASK] as PieceType;

function isMate(board: Int8Array, color: Player): boolean {
  return isInCheck(board, bit(color)) && getAllLegalMoves(board, color).length === 0;
}

/** Kann der Gegner nach diesem Zug sofort mattsetzen? */
export function allowsMate(ui: ReviewBoard, lastMove: LastMoveInput | null, played: Step): boolean {
  const position = { board: ui, lastMove, played, accepted: [] };
  const mate = withPosition(position, (board, mover, opponent) => {
    const own = getAllLegalMoves(board, mover).find(m => isStep(m, played, ui.length));
    if (!own) return false;
    makeMove(board, own);
    const rules = getRules();
    return getAllLegalMoves(board, opponent).some(reply => {
      setRules(rules);
      const next = Int8Array.from(board);
      makeMove(next, reply);
      return isMate(next, mover);
    });
  });
  return mate ?? false;
}

/** Ab diesem Vorsprung (in Hundertstel Bauern) ist ein Remis verschenkt. */
const WINNING_LEAD = 400;

/** Macht dieser Zug eine gewonnene Partie remis, durch Patt oder die dritte Wiederholung? */
export function givesAwayDraw(
  ui: ReviewBoard,
  lastMove: LastMoveInput | null,
  played: Step,
  history: readonly string[] = []
): 'stalemate' | 'repetition' | null {
  const position = { board: ui, lastMove, played, accepted: [] };
  return withPosition(position, (board, mover, opponent) => {
    const own = getAllLegalMoves(board, mover).filter(m => isStep(m, played, ui.length));
    // Bei der Umwandlung entscheidet erst die gewählte Figur.
    if (own.length !== 1) return null;
    makeMove(board, own[0]);
    const lead = board.reduce((sum, piece) => {
      const value = piece ? (EVAL_VALUES[piece & TYPE_MASK] ?? 0) : 0;
      return sum + ((piece & COLOR_MASK) === bit(mover) ? value : -value);
    }, 0);
    if (lead < WINNING_LEAD) return null;
    if (getAllLegalMoves(board, opponent).length === 0) {
      return isInCheck(board, bit(opponent)) ? null : 'stalemate';
    }
    return timesSeen(history, positionKey(board)) >= 2 ? 'repetition' : null;
  });
}

/** Warum der gespielte Zug schlecht war, oder `null`, wenn es keinen einfachen Grund gibt. */
export function explainMistake(position: MistakePosition): MistakeReason | null {
  const { board: ui, played, reply, accepted } = position;
  if (!reply) return null;
  const size = ui.length;

  return withPosition(position, (board, mover, opponent): MistakeReason | null => {
    const start = getRules();
    const original = Int8Array.from(board);
    const own = getAllLegalMoves(board, mover).find(m => isStep(m, played, size));
    if (!own) return null;
    const taken = EVAL_VALUES[board[own.to] & TYPE_MASK] ?? 0;
    makeMove(board, own);

    const answer = getAllLegalMoves(board, opponent).find(m => isStep(m, reply, size));
    if (!answer) return null;
    const victim = board[answer.to] === PIECE_NONE ? null : typeAt(board, answer.to);
    const gain = see(board, answer);
    makeMove(board, answer);
    if (isMate(board, mover)) return { kind: 'mate', reply };

    if (victim) {
      // Abtausch: Was der eigene Zug vorher geschlagen hat, zählt dagegen.
      if (gain - taken < MIN_GAIN) return null;
      // Ging die Figur auch nach dem besten Zug verloren, war das nicht der Fehler.
      setRules(start);
      const best = getAllLegalMoves(original, mover).find(
        m => accepted[0] && isStep(m, accepted[0], size)
      );
      if (best) {
        makeMove(original, best);
        const same = getAllLegalMoves(original, opponent).find(m => isStep(m, reply, size));
        if (same && see(original, same) >= MIN_GAIN) return null;
      }
      return { kind: 'loses', reply, piece: victim };
    }

    // Doppelangriff, aber nur, wenn die angreifende Figur nicht einfach geschlagen wird.
    if (getAllLegalMoves(board, mover).some(m => m.to === answer.to)) return null;
    const targets = getAllLegalMoves(board, opponent)
      .filter(m => m.from === answer.to && board[m.to] !== PIECE_NONE)
      .filter(m => (board[m.to] & TYPE_MASK) !== PIECE_KING && see(board, m) >= MIN_GAIN)
      .map(m => ({ gain: see(board, m), piece: typeAt(board, m.to) }))
      .sort((a, b) => b.gain - a.gain);
    if (targets.length > 0 && isInCheck(board, bit(mover))) {
      return { kind: 'checkFork', reply, piece: targets[0].piece };
    }
    if (targets.length > 1) {
      return { kind: 'fork', reply, pieces: [targets[0].piece, targets[1].piece] };
    }
    return null;
  });
}

/** Was der gefundene Zug sofort einbringt, falls das auf dem Brett zu sehen ist. */
export function explainSolution(position: MistakePosition, solution: Step): MissedChance | null {
  const size = position.board.length;
  return withPosition(position, (board, mover, opponent): MissedChance | null => {
    const move = getAllLegalMoves(board, mover).find(m => isStep(m, solution, size));
    if (!move) return null;
    const victim = board[move.to];
    const gain = see(board, move);
    makeMove(board, move);
    if (isMate(board, opponent)) return { kind: 'mate' };
    if ((victim & COLOR_MASK) !== bit(opponent) || gain < MIN_GAIN) return null;
    return { kind: 'wins', piece: TYPES[victim & TYPE_MASK] as PieceType };
  });
}
