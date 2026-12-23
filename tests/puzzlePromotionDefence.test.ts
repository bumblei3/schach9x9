import { expect, test } from 'vitest';
import { PuzzleGenerator } from '../js/puzzleGenerator.js';

test('ein Zug erzwingt kein Matt, wenn die Umwandlung eines Bauern es abwehrt', () => {
  // Weiß: Kf4, Ei5 (Engel), Ti7, Le8. Schwarz: Kc9 und ein Bauer auf f2.
  const setup =
    '....bk....................wb........................wr..................................' +
    'we..........wk..................................bp........................w';
  const { board } = PuzzleGenerator.stringToBoard(setup);
  const bad = { from: { r: 4, c: 8 }, to: { r: 2, c: 7 } };

  const [first] = PuzzleGenerator.findMateSequence(board, 'white', 2)!;
  expect({ from: first.from, to: first.to }).not.toEqual(bad);

  board[bad.to.r][bad.to.c] = board[bad.from.r][bad.from.c];
  board[bad.from.r][bad.from.c] = null;
  expect(PuzzleGenerator.forcesMate(board, 'white', 1)).toBe(false);
});
