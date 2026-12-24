// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { Game } from '../../js/gameEngine.js';
import { detectSkewers } from '../../js/tutor/TacticsDetector.js';

/** Echte Partie statt Mock: Die Züge der Feenfiguren kommen aus den Regeln. */
function skewersOf(type: string, front: [number, number], behind: [number, number]) {
  const game: any = new Game(15, 'classic');
  for (const row of game.board) row.fill(null);
  const put = (r: number, c: number, piece: string, color: string) => {
    game.board[r][c] = { type: piece, color, hasMoved: true };
  };
  put(8, 0, 'k', 'white');
  put(0, 8, 'k', 'black');
  put(4, 4, type, 'white');
  put(...front, 'q', 'black');
  put(...behind, 'n', 'black');
  const analyzer: any = { getPieceName: (t: string) => t };
  return detectSkewers(game, analyzer, { r: 4, c: 4 }, 'white');
}

describe('detectSkewers: Springersprünge', () => {
  test.each(['a', 'c', 'e'])('%s: ein Springersprung ist kein Spieß', type => {
    expect(skewersOf(type, [6, 5], [7, 6])).toEqual([]);
  });

  test.each([
    ['a', [6, 6], [7, 7]],
    ['c', [6, 4], [7, 4]],
    ['e', [6, 6], [7, 7]],
    ['e', [6, 4], [7, 4]],
  ] as [string, [number, number], [number, number]][])(
    '%s: auf der Linie bleibt es ein Spieß (%j vor %j)',
    (type, front, behind) => {
      const skewers = skewersOf(type, front, behind);
      expect(skewers).toHaveLength(1);
      expect(skewers[0].behindPos).toEqual({ r: behind[0], c: behind[1] });
    }
  );
});
