/**
 * Prüft einen Zug mit einer kurzen Suche: Was kostet er gegenüber dem besten Zug,
 * und was spielt der Gegner darauf?
 *
 * Die schnelle Schätzung im `MoveAnalyzer` zählt alle angegriffenen Figuren
 * zusammen und hielt so auch jeden dritten besten Zug für einen groben Fehler.
 */
import { rulesFromPosition, type LastMoveInput } from '../ai/ruleState.js';
import { t } from '../i18n.js';
import type { Square } from '../types/core.js';
import { squareName } from '../utils/actionLog.js';
import { pieceAccusative } from '../utils/pieceGrammar.js';
import { positionAfter, type ReviewBoard, type ReviewSearch } from './gameReview.js';
import { explainMistake, type MistakeReason } from './mistakeReason.js';

/** Ab hier (Figurenverlust samt Matt) sagt eine Bauernzahl nichts mehr. */
export const DECISIVE_LOSS = 2000;

type Step = { from: Square; to: Square };

export interface MoveCheck {
  /** Verlust gegenüber dem besten Zug in Hundertstel Bauern, nie negativ. */
  loss: number;
  best: Step;
  /** Ein Satz, was der Gegner darauf spielt; leer ohne einfachen Grund. */
  why: string;
  /** Die beste Antwort des Gegners schlägt die gezogene Figur. */
  taken: boolean;
}

const CHECK = { depth: 4, maxTimeMs: 600 };
/** Etwa 50 ms: Lohnt sich die gründliche Prüfung? */
const GLANCE = { depth: 3, maxTimeMs: 120 };
const same = (a: Step, b: Step): boolean =>
  a.from.r === b.from.r && a.from.c === b.from.c && a.to.r === b.to.r && a.to.c === b.to.c;

/**
 * Grober Verlust des Zugs nach einem kurzen Blick. Findet rund 94 % der groben Fehler,
 * die Schätzung über angegriffene Figuren nur 66 % (659 Fehler in Zufallspartien).
 * `null`, wenn die Suche nichts über den Zug sagen konnte.
 */
export async function glanceLoss(
  search: ReviewSearch,
  board: ReviewBoard,
  lastMove: LastMoveInput | null,
  move: Step
): Promise<number | null> {
  const piece = board[move.from.r]?.[move.from.c];
  if (!piece) return null;
  const results = await search({
    board,
    color: piece.color,
    rules: rulesFromPosition(board, lastMove),
    include: move,
    ...GLANCE,
  });
  const played = results.find(r => r.move && same(r.move, move));
  return played ? Math.max(0, results[0].score - played.score) : null;
}

/** `null`, wenn die Suche nichts über den Zug sagen konnte. */
export async function checkMove(
  search: ReviewSearch,
  board: ReviewBoard,
  lastMove: LastMoveInput | null,
  move: Step & { promotion?: string }
): Promise<MoveCheck | null> {
  const piece = board[move.from.r]?.[move.from.c];
  if (!piece) return null;
  const after = positionAfter(board, move);

  const [own, replies] = await Promise.all([
    search({
      board,
      color: piece.color,
      rules: rulesFromPosition(board, lastMove),
      include: move,
      ...CHECK,
    }),
    search({
      board: after.board,
      color: piece.color === 'white' ? 'black' : 'white',
      rules: rulesFromPosition(after.board, after.lastMove),
      ...CHECK,
    }),
  ]);
  const best = own[0]?.move;
  // Bei der Umwandlung zählt auch die gewählte Figur.
  const played = own.find(
    r =>
      r.move &&
      same(r.move, move) &&
      (!move.promotion || r.move.promotion === move.promotion)
  );
  if (!best || !played) return null;

  const reason = explainMistake({
    board,
    lastMove,
    played: move,
    accepted: [best],
    reply: replies[0]?.move ?? undefined,
  });
  return {
    loss: Math.max(0, own[0].score - played.score),
    best: { from: best.from, to: best.to },
    why: reason ? describeReason(reason, board.length) : '',
    taken: replies[0]?.move?.to.r === move.to.r && replies[0]?.move?.to.c === move.to.c,
  };
}

/** Der Grund als Satz, zum Beispiel „Darauf schlägt e5–e4 deinen Turm.“ */
export function describeReason(reason: MistakeReason, size: number): string {
  const move = `${squareName(reason.reply.from, size)}–${squareName(reason.reply.to, size)}`;
  if (reason.kind === 'fork') {
    const [a, b] = reason.pieces;
    return a === b
      ? t('mistakes.why.forkSame', { move })
      : t('mistakes.why.fork', { move, a: pieceAccusative(a), b: pieceAccusative(b) });
  }
  if (reason.kind === 'mate') return t('mistakes.why.mate', { move });
  return t(`mistakes.why.${reason.kind}`, { move, piece: pieceAccusative(reason.piece) });
}
