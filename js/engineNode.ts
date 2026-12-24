/**
 * engineNode.ts — one-shot engine node for cross-Ref match probing.
 *
 * Schach 9x9's JS engine is DETERMINISTIC (no randomness except elo < 1400
 * blunder injection, which we never use). Therefore balanced-vs-balanced
 * self-play is useless (both sides replay the identical game). To measure a
 * real strength delta of an Eval/Quiescence lever we run TWO engine builds
 * (two git Refs in two worktrees) head-to-head and count the result.
 *
 * This module exposes a single `evaluatePosition(boardNum, turn, elo)` that
 * calls the LOCAL (import-time) engine. tools/match-refs.ts runs two node processes,
 * one per worktree, and drives the same game state through both.
 *
 * Usage is driven by tools/match-refs.ts; this file just answers "what is the best
 * move from this exact board position under the engine compiled HERE".
 */

import { getBestMoveDetailed, type MoveResult } from './aiEngine.js';
import { pieceToCode, codeToPiece } from './pieceCodes.js';
import { clearTranspositionTable } from './ai/transpositionTable.js';
import { parseFEN } from './utils.js';

/** Parse a 9x9 FEN into the number[][] board + turn used by evaluatePosition. */
export function fenToBoard(fen: string): { board: number[][]; turn: 'white' | 'black' } {
  const { board, turn } = parseFEN(fen);
  const numBoard = board.map(row => row.map(pieceToCode));
  return { board: numBoard, turn };
}

export interface NodeRequest {
  gameNumber: number;
  board: number[][];
  turn: 'white' | 'black';
  elo: number;
  moveNumber: number;
  fen?: string; // optional: override board/turn from a FEN string
  // Optional castling/EP state for the integer engine. Without it the engine
  // searches 9x9 without en-passant (the app installs it per position).
  rules?: { castling: number; ep: number };
  // Partie-Start: leert die prozessglobale TT, damit die Partien unabhängig sind.
  newGame?: boolean;
}

export interface NodeResponse {
  gameNumber: number;
  move: MoveResult | null;
  score: number | null;
  depth: number | null;
  error?: string;
}

export async function evaluatePosition(req: NodeRequest): Promise<NodeResponse> {
  try {
    let board = req.board;
    let turn = req.turn;
    if (req.fen) {
      const parsed = fenToBoard(req.fen);
      board = parsed.board;
      turn = parsed.turn;
    }
    if (req.newGame) clearTranspositionTable();
    const uiBoard = board.map(row => row.map(codeToPiece));
    const turnColor = turn;
    const result = await getBestMoveDetailed(
      uiBoard,
      turnColor,
      4, // base; adaptive allocation may raise it (elo 1600 -> depth 5)
      { elo: req.elo, personality: 'NORMAL', maxTimeMs: 60000 },
      req.moveNumber,
      req.rules
    );
    return {
      gameNumber: req.gameNumber,
      move: result?.move ?? null,
      score: result?.score ?? null,
      depth: result?.depth ?? null,
    };
  } catch (err) {
    return {
      gameNumber: req.gameNumber,
      move: null,
      score: null,
      depth: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

/** Read one line-delimited JSON request from stdin, respond with one line. */
export async function runNodeServer(): Promise<void> {
  const stdin = process.stdin;
  const stdout = process.stdout;
  let buffer = '';
  for await (const chunk of stdin) {
    buffer += chunk;
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      try {
        const req = JSON.parse(line) as NodeRequest;
        const res = await evaluatePosition(req);
        stdout.write(JSON.stringify(res) + '\n');
      } catch (err) {
        stdout.write(
          JSON.stringify({ error: err instanceof Error ? err.message : String(err) }) + '\n'
        );
      }
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runNodeServer().catch(e => {
    process.stderr.write('engineNode fatal: ' + (e instanceof Error ? e.stack : String(e)) + '\n');
    process.exit(1);
  });
}
