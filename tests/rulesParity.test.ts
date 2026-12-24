import { afterEach, describe, expect, test } from 'vitest';
import { getAllLegalMoves, isInCheck } from '../js/aiEngine.js';
import { resetRules, setRules } from '../js/ai/MoveGenerator.js';
import { rulesFromPosition } from '../js/ai/ruleState.js';
import { Game } from '../js/gameEngine.js';

/** Fester Zufall: Jeder Lauf spielt dieselben Partien. */
function randomFrom(seed: number): () => number {
  return () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
}

const PIECES = ['r', 'n', 'b', 'q', 'a', 'c', 'e', 'j', 'p', 'p', 'p'];

/** Zufällige Aufstellung im 3×3-Korridor, Bauern nicht auf der Grundreihe. */
function fillCorridors(game: any, random: () => number): void {
  const pick = <T>(list: T[]): T => list[Math.floor(random() * list.length)];
  const sides = [
    ['black', [0, 1, 2]],
    ['white', [8, 7, 6]],
  ] as const;
  for (const [color, rows] of sides) {
    const start = game.mode === 'cross' ? 3 : pick([0, 3, 6]);
    rows.forEach((r, depth) => {
      for (let c = start; c < start + 3; c++) {
        const type = pick(depth === 0 ? PIECES.filter(p => p !== 'p') : PIECES);
        if (random() < 0.6) game.board[r][c] = { type, color, hasMoved: false };
      }
    });
    game.board[rows[1]][start + 1] = { type: 'k', color, hasMoved: false };
  }
}

const key = (m: any): string => `${m.from.r},${m.from.c}-${m.to.r},${m.to.c}`;

describe('Spiel und Computer kennen dieselben Regeln', () => {
  afterEach(() => resetRules());

  test.each(['classic', 'standard8x8', 'cross', 'setup'])('Zufallspartien: %s', mode => {
    const random = randomFrom(7919);
    for (let round = 0; round < 12; round++) {
      const game = new Game(0, mode as any) as any;
      if (mode === 'cross' || mode === 'setup') fillCorridors(game, random);
      const last = game.boardSize - 1;
      let color = 'white';
      // Wer nicht am Zug ist, darf nicht im Schach stehen.
      if (game.isInCheck('black')) continue;

      for (let ply = 0; ply < 80; ply++) {
        const before = JSON.stringify(game.board);
        const moves = game.getAllLegalMoves(color);
        expect(JSON.stringify(game.board)).toBe(before);

        setRules(rulesFromPosition(game.board, game.lastMove));
        const engine = getAllLegalMoves(game.board, color as any).map(key);
        // Auf 9×9 rochiert nur der Mensch, die Engine kennt dort keine Rochade.
        const known = moves.filter(
          (m: any) =>
            last === 7 ||
            game.board[m.from.r][m.from.c].type !== 'k' ||
            Math.abs(m.to.c - m.from.c) < 2
        );
        expect([...new Set(engine)].sort()).toEqual(known.map(key).sort());
        expect(isInCheck(game.board, color as any)).toBe(game.isInCheck(color));

        if (moves.length === 0) break;
        const move = moves[Math.floor(random() * moves.length)];
        const isPawn = game.board[move.from.r][move.from.c].type === 'p';
        const promotes = isPawn && (move.to.r === 0 || move.to.r === last);
        game.executeMove(move.from, move.to, false, promotes ? 'q' : undefined);
        color = color === 'white' ? 'black' : 'white';
        game.turn = color;
      }
    }
  });
});
