// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { PuzzleManager } from '../js/puzzleManager.js';
import { PuzzleGenerator } from '../js/puzzleGenerator.js';
import { ProceduralGenerator } from '../js/puzzle/ProceduralGenerator.js';
import { getAllLegalMoves, isInCheck } from '../js/aiEngine.js';

/** Jedes mitgelieferte Puzzle muss regelgerecht und mit seiner Lösung lösbar sein. */
describe('Puzzle-Stellungen', () => {
  const { puzzles } = new PuzzleManager();

  test.each(puzzles.map(p => [p.id, p] as const))('%s', (_id, puzzle) => {
    const { board, turn } = PuzzleGenerator.stringToBoard(puzzle.setupStr!);
    const opponent = turn === 'white' ? 'black' : 'white';
    const pieces = board.flat().filter(p => p !== null);
    expect(pieces.filter(p => p.type === 'k')).toHaveLength(2);
    expect(isInCheck(board, opponent), 'Gegner steht schon im Schach').toBe(false);

    const [first] = puzzle.solution;
    const legal = getAllLegalMoves(board, turn).some(
      m =>
        m.from.r === first.from.r &&
        m.from.c === first.from.c &&
        m.to.r === first.to.r &&
        m.to.c === first.to.c
    );
    expect(legal, 'Lösungszug ist nicht erlaubt').toBe(true);

    const moves = puzzle.solution.length;
    if (moves > 1) {
      expect(PuzzleGenerator.findMateSequence(board, turn, moves - 1), 'geht schneller').toBeNull();
    }
    board[first.to.r][first.to.c] = board[first.from.r][first.from.c];
    board[first.from.r][first.from.c] = null;
    expect(PuzzleGenerator.forcesMate(board, turn, moves - 1), 'Lösung setzt nicht matt').toBe(
      true
    );
  });

  test('erzeugtes „Matt in 2“ braucht zwei eigene Züge', () => {
    const puzzle = ProceduralGenerator.generatePuzzle('medium');
    expect(puzzle).not.toBeNull();
    expect(puzzle!.solution).toHaveLength(2);
    const { board } = PuzzleGenerator.stringToBoard(puzzle!.setupStr);
    expect(isInCheck(board, 'black')).toBe(false);
  });
});
