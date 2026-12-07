/**
 * Opening Book for Schach 9x9
 * Manages opening book data with weighted random move selection
 */

import { logger } from '../logger.js';
import type { Square, Piece } from '../gameEngine.js';
import { PieceType, Player } from '../types/core.js';

interface BookMove {
  from: Square;
  to: Square;
  weight: number;
  games: number;
}

interface BookPosition {
  moves: BookMove[];
  seenCount: number;
}

interface BookData {
  positions: Record<string, BookPosition>;
}

/**
 * Opening Book class for managing chess opening data
 */
export class OpeningBook {
  data: BookData;

  constructor(data: BookData = { positions: {} }) {
    this.data = data;
  }

  /**
   * Load book data
   */
  load(data: BookData | null): void {
    // A parsed-but-empty book ({}) must not wipe the positions map —
    // consumers iterate data.positions unguarded.
    this.data = data && data.positions ? data : { positions: {} };
  }

  /**
   * Query for a move from the opening book
   */
  getMove(board: (Piece | null)[][], turn: string): { from: Square; to: Square } | null {
    if (!board || board.length === 0) return null;

    const hash = this.getBoardHash(board, turn);

    if (!this.data.positions[hash]) {
      return null;
    }

    const position = this.data.positions[hash];
    const moves = position.moves;

    if (!moves || moves.length === 0) {
      return null;
    }

    // Weighted random selection
    const totalWeight = moves.reduce((sum: number, m: BookMove) => sum + m.weight, 0);
    let random = Math.random() * totalWeight;

    for (const move of moves) {
      random -= move.weight;
      if (random <= 0) {
        logger.debug(
          `[Opening Book] Selected: ${move.from.r},${move.from.c} -> ${move.to.r},${move.to.c} (${move.weight}%)`
        );
        return { from: move.from, to: move.to };
      }
    }

    // Fallback
    return { from: moves[0].from, to: moves[0].to };
  }

  /**
   * Add a move to the book
   */
  addMove(board: (Piece | null)[][], turn: string, move: { from: Square; to: Square }): void {
    const hash = this.getBoardHash(board, turn);

    if (!this.data.positions[hash]) {
      this.data.positions[hash] = { moves: [], seenCount: 0 };
    }

    const pos = this.data.positions[hash];
    pos.seenCount++;

    // Check if move exists
    const existingMove = pos.moves.find(
      (m: BookMove) =>
        m.from.r === move.from.r &&
        m.from.c === move.from.c &&
        m.to.r === move.to.r &&
        m.to.c === move.to.c
    );

    if (existingMove) {
      existingMove.games++;
    } else {
      pos.moves.push({
        from: move.from,
        to: move.to,
        weight: 1,
        games: 1,
      });
    }
  }

  /**
   * Merge another book into this one
   */
  merge(otherBook: OpeningBook | null): void {
    if (!otherBook || !otherBook.data || !otherBook.data.positions) return;

    for (const [hash, pos] of Object.entries(otherBook.data.positions)) {
      if (!this.data.positions[hash]) {
        this.data.positions[hash] = JSON.parse(JSON.stringify(pos));
      } else {
        const myPos = this.data.positions[hash];
        myPos.seenCount += pos.seenCount;

        for (const move of pos.moves) {
          const myMove = myPos.moves.find(
            (m: BookMove) =>
              m.from.r === move.from.r &&
              m.from.c === move.from.c &&
              m.to.r === move.to.r &&
              m.to.c === move.to.c
          );

          if (myMove) {
            myMove.games += move.games;
          } else {
            myPos.moves.push(JSON.parse(JSON.stringify(move)));
          }
        }
      }
    }
  }

  /**
   * Generate board hash
   */
  getBoardHash(board: (Piece | null)[][], turn: string): string {
    const size = board ? board.length : 0;
    if (size === 0) return '';

    let hash = '';
    for (let r = 0; r < size; r++) {
      if (!board[r]) continue;
      for (let c = 0; c < board[r].length; c++) {
        const piece = board[r][c];
        hash += piece ? `${piece.color[0]}${piece.type}` : '..';
      }
    }
    hash += turn ? turn[0] : '';
    return hash;
  }

  /**
   * Apply game result to update opening book weights.
   * Called after each game to reinforce moves that led to victory.
   */
  applyGameResult(
    moveHistory: {
      from: Square;
      to: Square;
      piece: PieceType;
      captured?: PieceType;
      promotion?: PieceType;
    }[],
    playerColor: Player,
    result: 'win' | 'loss' | 'draw',
    initialBoard: (Piece | null)[][]
  ): void {
    // Deep copy board to avoid mutating original
    const board = initialBoard.map(row => [...row]);

    // Helper: create a piece object from char and color
    const makePiece = (ch: PieceType | undefined, color: Player): Piece => ({
      type: (ch || 'p') as Piece['type'],
      color,
      hasMoved: false,
    });

    for (let i = 0; i < moveHistory.length; i++) {
      const move = moveHistory[i];
      const moverColor = i % 2 === 0 ? 'white' : 'black';

      // Calculate weight delta based on game result:
      // - Winner's moves: +2
      // - Loser's moves: -1
      // - Draw: 0
      let delta = 0;
      if (result === 'win') {
        delta = moverColor === playerColor ? +2 : -1;
      } else if (result === 'loss') {
        delta = moverColor === playerColor ? -1 : +2;
      }
      // draw: delta = 0

      // Current hash before making the move. Derive `turn` from the ACTUAL
      // piece on the move's from-square (not from the index parity, which can
      // disagree with the reconstructed board and produce a position whose
      // recorded turn is inverted relative to the piece to move — unsolvable
      // in the trainer UI). The from-square piece always matches the side to
      // move at this point in the replay.
      const fromPiece = board[move.from.r]?.[move.from.c];
      const turn = fromPiece ? fromPiece.color : moverColor;
      const hash = this.getBoardHash(board, turn);
      let pos = this.data.positions[hash];
      if (!pos) {
        pos = { moves: [], seenCount: 0 };
        this.data.positions[hash] = pos;
      }
      pos.seenCount++;

      // Convert our move to internal format for comparison
      const moveFrom = { r: move.from.r, c: move.from.c };
      const moveTo = { r: move.to.r, c: move.to.c };

      // Find existing move in book
      const existing = pos.moves.find(
        m =>
          m.from.r === moveFrom.r &&
          m.from.c === moveFrom.c &&
          m.to.r === moveTo.r &&
          m.to.c === moveTo.c
      );

      const baseWeight = 1;
      const newWeight = Math.max(0, baseWeight + delta);

      if (existing) {
        existing.weight = Math.max(0, existing.weight + delta);
        existing.games++;
      } else {
        // Add new move with weighted initial weight
        pos.moves.push({
          from: moveFrom,
          to: moveTo,
          weight: newWeight,
          games: 1,
        });
      }

      // Apply move to board (simple update, assuming no castling/en passant/promotion handling)
      const piece = board[move.from.r][move.from.c];
      if (piece) {
        board[move.to.r][move.to.c] = piece;
        board[move.from.r][move.from.c] = null;
        // Handle promotion
        if (move.promotion) {
          const promoted = makePiece(move.promotion, moverColor);
          board[move.to.r][move.to.c] = promoted;
        }
        // Capture is implicit because we overwrote the target square
      }
    }
  }
}

// Singleton instance for backward compatibility
export const openingBook = new OpeningBook();

/**
 * Legacy function for backward compatibility
 */
export function setOpeningBook(bookData: BookData): void {
  openingBook.load(bookData);
}

/**
 * Idempotently loads the default opening book into the main-thread singleton.
 *
 * The opening book data only lives in the worker context (aiWorker.ts calls
 * setOpeningBook after the AIController posts the book to it). The main-thread
 * `openingBook` is therefore empty unless something explicitly loads it — which
 * the opening-trainer mode (no AI workers) relies on. This loads `opening-book.json`
 * from the served static assets exactly once (only if still empty) and populates
 * the singleton via setOpeningBook. Safe to call repeatedly; no-op once loaded.
 */
/** Which static book file currently populates the main-thread singleton. */
let loadedBookFile: string | null = null;

export async function ensureOpeningBookLoaded(bookFile = 'opening-book.json'): Promise<void> {
  // Allow switching 9×9 ↔ 8×8 books (previous no-op after first load stuck the wrong book).
  if (
    loadedBookFile === bookFile &&
    Object.keys(openingBook.data.positions).length > 0
  ) {
    return;
  }
  try {
    const res = await fetch(bookFile);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const book = (await res.json()) as BookData;
    setOpeningBook(book);
    loadedBookFile = bookFile;
    logger.info(
      `[OpeningBook] loaded ${bookFile} (${Object.keys(book.positions || {}).length} positions)`
    );
  } catch (err) {
    logger.error(`[OpeningBook] could not load ${bookFile}:`, err);
  }
}

/**
 * Legacy function for backward compatibility
 */
export function queryOpeningBook(
  board: (Piece | null)[][],
  moveNumber: number
): { from: Square; to: Square } | null {
  return openingBook.getMove(board, moveNumber % 2 === 0 ? 'white' : 'black');
}
