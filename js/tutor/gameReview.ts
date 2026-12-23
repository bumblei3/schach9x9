/**
 * Nachspiel-Analyse: vergleicht jeden Zug des Spielers mit dem besten Zug der
 * Engine. Beide Bewertungen stammen aus derselben Suche mit gleicher Tiefe, der
 * Unterschied ist also der Verlust durch den Zug.
 */
import type { MoveHistoryEntry } from '../gameEngine.js';
import type { Piece, Player, Square } from '../types/core.js';
import type { SearchResult } from '../aiEngine.js';
import { rulesFromPosition, type LastMoveInput, type RuleState } from '../ai/ruleState.js';
import { classifyMove } from './PostGameAnalyzer.js';

export type ReviewBoard = (Piece | null)[][];

export interface ReviewRequest {
  board: ReviewBoard;
  color: Player;
  rules: RuleState;
  /** Dieser Zug wird immer mitbewertet, auch wenn er kein Kandidat wäre. */
  include?: { from: Square; to: Square; promotion?: string };
  depth: number;
  maxTimeMs: number;
}

/** Bewertete Züge, bester zuerst; leer, wenn die Suche scheiterte. */
export type ReviewSearch = (_request: ReviewRequest) => Promise<SearchResult[]>;

export interface ReviewedMove {
  /** Index in `moveHistory`. */
  index: number;
  board: ReviewBoard;
  rules: RuleState;
  lastMove: LastMoveInput | null;
  played: { from: Square; to: Square };
  best: { from: Square; to: Square };
  /** Alle Züge, die (fast) so gut sind wie der beste. */
  accepted: { from: Square; to: Square }[];
  bestScore: number;
  playedScore: number;
  loss: number;
  /** Stärkste Antwort des Gegners auf den gespielten Zug, nur bei Aufgaben. */
  reply?: { from: Square; to: Square };
}

/** Bis zu diesem Abstand zum besten Zug (in Hundertstel Bauern) gilt ein Zug als gleich gut. */
export const ACCEPT_MARGIN = 60;

const REVIEW = { depth: 5, maxTimeMs: 1500 };
const VERIFY = { depth: 6, maxTimeMs: 5000 };

/** Ab diesem Verlust lohnt sich eine Aufgabe. */
const MIN_LOSS = 200;
/** War die Stellung schon verloren, gibt es nichts mehr zu finden. */
const LOST = -1000;
/** Wer danach noch so klar gewinnt, hat keinen lehrreichen Fehler gemacht. */
const STILL_WINNING = 1000;
/** Mehr gleich gute Züge machen die Aufgabe beliebig. */
const MAX_ACCEPTED = 3;
const MAX_MISTAKES = 3;
/** So viele Verdachtsfälle werden tiefer nachgerechnet. */
const MAX_VERIFIED = 6;

export function sameMove(
  a: { from: Square; to: Square },
  b: { from: Square; to: Square }
): boolean {
  return a.from.r === b.from.r && a.from.c === b.from.c && a.to.r === b.to.r && a.to.c === b.to.c;
}

export function lastMoveOf(entry: MoveHistoryEntry | undefined): LastMoveInput | null {
  if (!entry?.piece) return null;
  return {
    piece: entry.piece,
    to: entry.to,
    isDoublePawnPush: entry.piece.type === 'p' && Math.abs(entry.to.r - entry.from.r) === 2,
  };
}

type Position = Pick<ReviewedMove, 'index' | 'board' | 'rules' | 'lastMove' | 'played'>;

async function judge(
  position: Position,
  color: Player,
  search: ReviewSearch,
  limits: { depth: number; maxTimeMs: number }
): Promise<ReviewedMove | null> {
  const { board, rules, played } = position;
  const results = await search({ board, color, rules, include: played, ...limits });
  const scored = results.filter(r => r.move != null);
  const own = scored.find(r => sameMove(r.move!, played));
  const best = scored[0];
  if (!best || !own) return null;
  const strip = (r: SearchResult) => ({ from: r.move!.from, to: r.move!.to });
  return {
    ...position,
    best: strip(best),
    accepted: scored.filter(r => r.score >= best.score - ACCEPT_MARGIN).map(strip),
    bestScore: best.score,
    playedScore: own.score,
    loss: Math.max(0, best.score - own.score),
  };
}

/** Arbeitet `items` mit höchstens `parallel` gleichzeitigen Aufgaben ab, Reihenfolge bleibt. */
async function mapParallel<T, R>(
  items: T[],
  parallel: number,
  run: (_item: T) => Promise<R>
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const lane = async (): Promise<void> => {
    while (next < items.length) {
      const i = next++;
      out[i] = await run(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, parallel) }, lane));
  return out;
}

export interface ReviewOptions {
  history: MoveHistoryEntry[];
  /** Stellung vor jedem Zug, `states[i]` gehört zu `history[i]`. */
  states: ReviewBoard[];
  colors: Player[];
  search: ReviewSearch;
  parallel?: number;
  onProgress?: (_done: number, _total: number) => void;
  isCancelled?: () => boolean;
}

/** Bewertet die Züge der angegebenen Farben und trägt `classification` ein. */
export async function reviewGame(options: ReviewOptions): Promise<ReviewedMove[]> {
  const { history, states, colors, search, parallel = 1, onProgress, isCancelled } = options;
  const positions: (Position & { color: Player })[] = [];
  history.forEach((entry, index) => {
    const color = entry.piece?.color as Player | undefined;
    const board = states[index];
    if (!color || !board || !colors.includes(color)) return;
    const lastMove = lastMoveOf(history[index - 1]);
    positions.push({
      index,
      color,
      board,
      lastMove,
      rules: rulesFromPosition(board, lastMove),
      played: { from: entry.from, to: entry.to },
    });
  });

  let done = 0;
  onProgress?.(0, positions.length);
  const reviewed = await mapParallel(positions, parallel, async ({ color, ...position }) => {
    if (isCancelled?.()) return null;
    const result = await judge(position, color, search, REVIEW);
    if (isCancelled?.()) return null;
    if (result) {
      history[result.index].classification = classifyMove(0, result.playedScore, result.bestScore);
    }
    onProgress?.(++done, positions.length);
    return result;
  });
  return reviewed.filter((r): r is ReviewedMove => r !== null);
}

export function isInstructive(m: ReviewedMove): boolean {
  return (
    m.loss >= MIN_LOSS &&
    m.bestScore > LOST &&
    m.playedScore < STILL_WINNING &&
    m.accepted.length <= MAX_ACCEPTED
  );
}

/** Wie der Gegner den gespielten Zug am stärksten beantwortet. */
/** Stellung nach einem Zug samt Rochade, En passant und Umwandlung; `board` bleibt unberührt. */
export function positionAfter(
  board: ReviewBoard,
  { from, to, promotion }: { from: Square; to: Square; promotion?: string }
): { board: ReviewBoard; lastMove: LastMoveInput } {
  const piece = board[from.r][from.c]!;
  const after = board.map(row => [...row]);
  if (piece.type === 'p' && from.c !== to.c && !board[to.r][to.c]) after[from.r][to.c] = null;
  if (piece.type === 'k' && Math.abs(to.c - from.c) === 2) {
    const corner = to.c > from.c ? board.length - 1 : 0;
    const rook = board[from.r][corner];
    after[from.r][corner] = null;
    after[from.r][(from.c + to.c) / 2] = rook && { ...rook, hasMoved: true };
  }
  const promotes =
    piece.type === 'p' && to.r === (piece.color === 'white' ? 0 : board.length - 1);
  const type = promotes ? ((promotion ?? 'q') as typeof piece.type) : piece.type;
  after[to.r][to.c] = { ...piece, type, hasMoved: true };
  after[from.r][from.c] = null;
  const isDoublePawnPush = piece.type === 'p' && Math.abs(to.r - from.r) === 2;
  return { board: after, lastMove: { piece, to, isDoublePawnPush } };
}

async function findReply(
  m: ReviewedMove,
  color: Player,
  search: ReviewSearch
): Promise<{ from: Square; to: Square } | undefined> {
  const { from } = m.played;
  if (!m.board[from.r][from.c]) return undefined;
  const { board, lastMove } = positionAfter(m.board, m.played);
  const results = await search({
    board,
    color: color === 'white' ? 'black' : 'white',
    rules: rulesFromPosition(board, lastMove),
    ...REVIEW,
  });
  const best = results.find(r => r.move != null)?.move;
  return best ? { from: best.from, to: best.to } : undefined;
}

/**
 * Wählt die lehrreichsten Fehler einer Farbe. Jeder Verdacht wird tiefer
 * nachgerechnet, damit keine Aufgabe auf einem Rechenfehler beruht.
 */
export async function findMistakes(
  reviewed: ReviewedMove[],
  color: Player,
  search: ReviewSearch,
  parallel = 1
): Promise<ReviewedMove[]> {
  const suspects = reviewed
    .filter(isInstructive)
    .sort((a, b) => b.loss - a.loss)
    .slice(0, MAX_VERIFIED);
  const verified = await mapParallel(suspects, parallel, s => judge(s, color, search, VERIFY));
  const mistakes = verified
    .filter((r): r is ReviewedMove => r !== null && isInstructive(r))
    .sort((a, b) => b.loss - a.loss)
    .slice(0, MAX_MISTAKES);
  return mapParallel(mistakes, parallel, async m => {
    const reply = await findReply(m, color, search);
    return reply ? { ...m, reply } : m;
  });
}
