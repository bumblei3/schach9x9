/**
 * Puzzle Generator for Schach 9x9
 * Generates puzzles (e.g., Mate in 2) from board positions
 */

import { BOARD_SIZE } from './config.js';
import * as AIEngine from './aiEngine.js';
import { deepCopy } from './utils.js';
import type { Board, Player, Piece, PieceType } from './types/core.js';
import type { MoveResult } from './aiEngine.js';

/** Die Figur auf dem Zielfeld: Ein Bauer am letzten Rand steht dort umgewandelt. */
function landed(piece: Board[number][number], move: MoveResult): Board[number][number] {
  return piece && move.promotion
    ? { ...piece, type: move.promotion as typeof piece.type }
    : piece;
}

export class PuzzleGenerator {
  /**
   * Converts a 9x9 board to a string representation (81 chars + turn)
   */
  static boardToString(board: Board, turn: Player): string {
    let str = '';
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const piece = board[r][c];
        str += piece ? `${piece.color[0]}${piece.type}` : '..';
      }
    }
    str += turn[0];
    return str;
  }

  /**
   * Converts the string representation back to a 9x9 board
   */
  static stringToBoard(str: string): { board: Board; turn: Player } {
    const board: Board = Array(BOARD_SIZE)
      .fill(null)
      .map(() => Array(BOARD_SIZE).fill(null));
    for (let i = 0; i < 81; i++) {
      const r = Math.floor(i / BOARD_SIZE);
      const c = i % BOARD_SIZE;
      const pieceStr = str.substring(i * 2, i * 2 + 2);
      if (pieceStr !== '..') {
        board[r][c] = {
          color: pieceStr[0] === 'w' ? 'white' : 'black',
          type: pieceStr[1] as Exclude<PieceType, null>,
          hasMoved: true, // Assumption for puzzles
        } as Piece;
      }
    }
    // Turn marker is the final character. A fixed index of 162 treats an
    // extra empty rank (the string is 18 chars too long) as Black to move.
    const marker = str.length > 0 ? str[str.length - 1] : '';
    const turnChar = marker === 'w' || marker === 'b' ? marker : str[162];
    const turn: Player = turnChar === 'w' ? 'white' : 'black';
    return { board, turn };
  }

  /**
   * Finds a forced mate in X moves
   * @param board
   * @param turn
   * @param depth - Number of full moves (e.g., 2 for Mate in 2)
   * @returns Array of moves for the solution or null
   */
  static findMateSequence(board: Board, turn: Player, depth: number): MoveResult[] | null {
    return this._searchMate(deepCopy(board), turn, depth * 2);
  }

  /** Die Seite am Zug steht im Schach und hat keinen Zug. */
  static isMate(board: Board, turn: Player): boolean {
    return AIEngine.isInCheck(board, turn) && AIEngine.getAllLegalMoves(board, turn).length === 0;
  }

  /** Der Gegner ist am Zug: Setzt `solver` ihn nach jeder Antwort in höchstens `depth` Zügen matt? */
  static forcesMate(board: Board, solver: Player, depth: number): boolean {
    const opponent: Player = solver === 'white' ? 'black' : 'white';
    const replies = AIEngine.getAllLegalMoves(board, opponent);
    if (depth < 1 || replies.length === 0) return this.isMate(board, opponent);
    return replies.every(reply => {
      const next = deepCopy(board);
      next[reply.to.r][reply.to.c] = landed(next[reply.from.r][reply.from.c], reply);
      next[reply.from.r][reply.from.c] = null;
      return this.findMateSequence(next, solver, depth) !== null;
    });
  }

  private static _searchMate(board: Board, turn: Player, ply: number): MoveResult[] | null {
    const moves = AIEngine.getAllLegalMoves(board, turn);
    const opponentColor: Player = turn === 'white' ? 'black' : 'white';

    for (const move of moves) {
      // Apply move
      const fromPiece = board[move.from.r][move.from.c];
      const targetPiece = board[move.to.r][move.to.c];
      board[move.to.r][move.to.c] = landed(fromPiece, move);
      board[move.from.r][move.from.c] = null;

      // Check if checkmate
      const isMate = this.isMate(board, opponentColor);

      if (isMate) {
        if (ply >= 1) {
          // Undo move
          board[move.from.r][move.from.c] = fromPiece;
          board[move.to.r][move.to.c] = targetPiece;
          return [move];
        }
      }

      // Bei zwei Halbzügen ist das der letzte eigene Zug: Antworten zählen nicht mehr.
      if (ply > 2) {
        // Check all opponent responses
        const responses = AIEngine.getAllLegalMoves(board, opponentColor);
        let allResponsesLeadToMate = responses.length > 0;
        let fastestSolution: MoveResult[] | null = null;

        for (const response of responses) {
          // Apply response
          const rPiece = board[response.from.r][response.from.c];
          const rtPiece = board[response.to.r][response.to.c];
          board[response.to.r][response.to.c] = landed(rPiece, response);
          board[response.from.r][response.from.c] = null;

          const followUp = this._searchMate(board, turn, ply - 2);

          // Undo response
          board[response.from.r][response.from.c] = rPiece;
          board[response.to.r][response.to.c] = rtPiece;

          if (!followUp) {
            allResponsesLeadToMate = false;
            break;
          } else {
            if (!fastestSolution || followUp.length < fastestSolution.length) {
              fastestSolution = followUp;
            }
          }
        }

        if (allResponsesLeadToMate && fastestSolution) {
          // Undo move before returning
          board[move.from.r][move.from.c] = fromPiece;
          board[move.to.r][move.to.c] = targetPiece;
          return [move, ...fastestSolution];
        }
      }

      // Undo move
      board[move.from.r][move.from.c] = fromPiece;
      board[move.to.r][move.to.c] = targetPiece;
    }

    return null;
  }
}
