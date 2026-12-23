import { describe, expect, test } from 'vitest';
import { convertBoardToInt, positionKey } from '../js/aiEngine.js';
import { BoardFactory } from '../js/campaign/BoardFactory.js';
import { timesSeen } from '../js/move/repetition.js';
import { givesAwayDraw } from '../js/tutor/mistakeReason.js';
import { positionAfter } from '../js/tutor/gameReview.js';

const step = (from: [number, number], to: [number, number]) => ({
  from: { r: from[0], c: from[1] },
  to: { r: to[0], c: to[1] },
});
const board = (fen: string) => BoardFactory.fromFEN(`${fen} w - - 0 1`) as never;

describe('Remis verschenken', () => {
  // Schwarzer König in der Ecke a9, die Dame kommt einen Springersprung daneben.
  const corner = board('k8/9/9/9/9/9/2Q6/9/4K4');

  test('Patt', () => {
    expect(givesAwayDraw(corner, null, step([6, 2], [1, 2]))).toBe('stalemate');
  });

  test('ein gewöhnlicher Zug nicht', () => {
    expect(givesAwayDraw(corner, null, step([6, 2], [6, 1]))).toBeNull();
  });

  test('Matt nicht', () => {
    const mate = board('k8/9/1K7/9/9/9/9/9/7Q1');
    expect(givesAwayDraw(mate, null, step([8, 7], [0, 7]))).toBeNull();
  });

  test('wer nicht klar gewinnt, darf Patt anstreben', () => {
    const pawn = board('k8/P8/9/1K7/9/9/9/9/9');
    expect(givesAwayDraw(pawn, null, step([3, 1], [2, 1]))).toBeNull();
  });

  test('dritte Wiederholung, aber nur mit derselben Seite am Zug', () => {
    const move = step([6, 2], [6, 1]);
    const key = positionKey(convertBoardToInt(positionAfter(corner, move).board as never));
    expect(givesAwayDraw(corner, null, move, [key, 'x', 'x', 'x', key, 'x'])).toBe('repetition');
    expect(givesAwayDraw(corner, null, move, [key, 'x'])).toBeNull();
    expect(givesAwayDraw(corner, null, move, ['x', key, 'x', key, 'x', 'x'])).toBeNull();
    expect(timesSeen(['a', 'b', 'a', 'b'], 'a')).toBe(2);
    expect(timesSeen(['a', 'b', 'a', 'b'], 'b')).toBe(0);
  });
});
