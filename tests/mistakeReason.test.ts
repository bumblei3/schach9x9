// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  explainMistake,
  explainSolution,
  type MistakePosition,
} from '../js/tutor/mistakeReason.js';
import { findMistakes, type ReviewBoard, type ReviewRequest } from '../js/tutor/gameReview.js';
import { getRules, setRules } from '../js/ai/MoveGenerator.js';
import { BOARD_VARIANTS, setBoardVariant } from '../js/config.js';
import type { SearchResult } from '../js/aiEngine.js';
import type { Piece } from '../js/types/core.js';

const step = (a: number[], b: number[]) => ({
  from: { r: a[0], c: a[1] },
  to: { r: b[0], c: b[1] },
});

/** Kurzform: `wk84` = weißer König auf Reihe 8, Spalte 4. */
function boardOf(...pieces: string[]): ReviewBoard {
  const board: ReviewBoard = Array.from({ length: 9 }, () => Array(9).fill(null));
  for (const p of pieces) {
    const color = p[0] === 'w' ? 'white' : 'black';
    board[+p[2]][+p[3]] = { type: p[1], color, hasMoved: true } as Piece;
  }
  return board;
}

const position = (board: ReviewBoard, over: Partial<MistakePosition>): MistakePosition => ({
  board,
  lastMove: null,
  played: step([8, 0], [8, 1]),
  accepted: [],
  ...over,
});

beforeEach(() => setBoardVariant(BOARD_VARIANTS.SCHACH9X9));

describe('explainMistake', () => {
  test('hängende Figur', () => {
    const board = boardOf('wk80', 'wr44', 'bk00', 'bq04');
    const played = step([8, 0], [8, 1]);
    const reply = step([0, 4], [4, 4]);
    const accepted = [step([4, 4], [0, 4])];
    expect(explainMistake(position(board, { played, reply, accepted }))).toEqual({
      kind: 'loses',
      reply,
      piece: 'r',
    });
  });

  test('gleicher Abtausch ist kein Verlust', () => {
    // Weiß schlägt den Springer mit dem Springer, Schwarz schlägt zurück.
    const board = boardOf('wk80', 'wn65', 'bn44', 'bk00', 'br04');
    const played = step([6, 5], [4, 4]);
    const reply = step([0, 4], [4, 4]);
    expect(explainMistake(position(board, { played, reply }))).toBeNull();
  });

  test('gedeckte Figur gegen eine wertvollere ist kein Verlust', () => {
    const board = boardOf('wk80', 'wr44', 'wr84', 'bk00', 'bq04');
    const played = step([8, 0], [8, 1]);
    expect(explainMistake(position(board, { played, reply: step([0, 4], [4, 4]) }))).toBeNull();
  });

  test('ging die Figur auch nach dem besten Zug verloren, liegt der Fehler woanders', () => {
    const board = boardOf('wk80', 'wr44', 'bk00', 'bq04');
    const reply = step([0, 4], [4, 4]);
    const accepted = [step([8, 0], [7, 0])];
    expect(explainMistake(position(board, { reply, accepted }))).toBeNull();
  });

  test('Matt', () => {
    const board = boardOf('wk81', 'bk60', 'bq78');
    const played = step([8, 1], [8, 0]);
    const reply = step([7, 8], [7, 1]);
    expect(explainMistake(position(board, { played, reply }))).toEqual({ kind: 'mate', reply });
  });

  test('Springergabel gegen Dame und Turm', () => {
    const board = boardOf('wk88', 'wq41', 'wr43', 'bk08', 'bn10');
    const played = step([8, 8], [8, 7]);
    const reply = step([1, 0], [2, 2]);
    expect(explainMistake(position(board, { played, reply }))).toEqual({
      kind: 'fork',
      reply,
      pieces: ['q', 'r'],
    });
  });

  test('Schach mit Angriff auf die Dame', () => {
    const board = boardOf('wk41', 'wq43', 'wp70', 'bk08', 'bn10');
    const reply = step([1, 0], [2, 2]);
    expect(explainMistake(position(board, { played: step([7, 0], [6, 0]), reply }))).toEqual({
      kind: 'checkFork',
      reply,
      piece: 'q',
    });
  });

  test('ohne Antwort oder bei unmöglichem Zug keine Erklärung', () => {
    const board = boardOf('wk80', 'wr44', 'bk00', 'bq04');
    expect(explainMistake(position(board, {}))).toBeNull();
    expect(explainMistake(position(board, { reply: step([0, 4], [7, 7]) }))).toBeNull();
  });

  test('lässt Brett und globale Zugregeln unverändert', () => {
    const board = boardOf('wk80', 'wr44', 'bk00', 'bq04');
    const copy = JSON.stringify(board);
    setRules({ castling: 5, ep: 17 });
    explainMistake(position(board, { reply: step([0, 4], [4, 4]) }));
    expect(getRules()).toEqual({ castling: 5, ep: 17 });
    expect(JSON.stringify(board)).toBe(copy);
  });
});

describe('explainSolution', () => {
  test('Figurengewinn, Matt und stiller Zug', () => {
    const free = boardOf('wk80', 'wr48', 'bk00', 'bq28');
    expect(explainSolution(position(free, {}), step([4, 8], [2, 8]))).toEqual({
      kind: 'wins',
      piece: 'q',
    });
    expect(explainSolution(position(free, {}), step([4, 8], [4, 7]))).toBeNull();
    const mate = boardOf('wk20', 'wq17', 'bk00');
    expect(
      explainSolution(position(mate, { played: step([2, 0], [3, 0]) }), step([1, 7], [1, 0]))
    ).toEqual({
      kind: 'mate',
    });
  });
});

describe('findMistakes', () => {
  test('sucht die Antwort des Gegners in der Stellung nach dem Fehler', async () => {
    const played = step([8, 0], [8, 1]);
    const best = step([4, 4], [0, 4]);
    const reply = step([0, 4], [4, 4]);
    const result = (move: typeof best, score: number) => ({ move, score }) as SearchResult;
    const search = vi.fn(async (r: ReviewRequest) =>
      r.color === 'white' ? [result(best, 400), result(played, -500)] : [result(reply, 500)]
    );
    const board = boardOf('wk80', 'wr44', 'bk00', 'bq04');
    const [found] = await findMistakes(
      [
        {
          index: 0,
          board,
          rules: { castling: 0, ep: -1 },
          lastMove: null,
          played,
          best,
          accepted: [best],
          bestScore: 400,
          playedScore: -500,
          loss: 900,
        },
      ],
      'white',
      search
    );
    expect(found.reply).toEqual(reply);
    const asked = search.mock.lastCall![0];
    expect(asked.color).toBe('black');
    expect(asked.board[8][1]).toMatchObject({ type: 'k', color: 'white' });
    expect(asked.board[8][0]).toBeNull();
    expect(board[8][0]).not.toBeNull();
  });
});
