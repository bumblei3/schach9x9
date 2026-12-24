import { describe, expect, test } from 'vitest';
import { analyzeStrategicValue } from '../../js/tutor/MoveAnalyzer.js';

type Entry = [r: number, c: number, type: string, color: 'white' | 'black'];

function hints(size: number, pieces: Entry[], from: [number, number], to: [number, number]) {
  const board: any[][] = Array.from({ length: size }, () => Array(size).fill(null));
  for (const [r, c, type, color] of pieces) board[r][c] = { type, color };
  const move = { from: { r: from[0], c: from[1] }, to: { r: to[0], c: to[1] } };
  return analyzeStrategicValue({ board } as any, move as any).map(p => p.type);
}

describe('Strategische Hinweise', () => {
  test('Entwicklung gilt auch für Weiß auf 8×8', () => {
    expect(hints(8, [[7, 1, 'n', 'white']], [7, 1], [5, 2])).toContain('development');
    expect(hints(9, [[8, 1, 'n', 'white']], [8, 1], [6, 2])).toContain('development');
    expect(hints(8, [[0, 1, 'n', 'black']], [0, 1], [2, 2])).toContain('development');
  });

  test('das Zentrum hat auf 8×8 vier Felder, auf 9×9 neun', () => {
    expect(hints(8, [[6, 4, 'p', 'white']], [6, 4], [4, 4])).toContain('center_control');
    expect(hints(8, [[6, 5, 'p', 'white']], [6, 5], [5, 5])).not.toContain('center_control');
    expect(hints(9, [[7, 5, 'p', 'white']], [7, 5], [5, 5])).toContain('center_control');
  });

  test('Raumgewinn gilt für beide Farben ab der gegnerischen Hälfte', () => {
    expect(hints(9, [[4, 0, 'p', 'white']], [4, 0], [3, 0])).toContain('space');
    expect(hints(9, [[4, 0, 'p', 'black']], [4, 0], [5, 0])).toContain('space');
    expect(hints(9, [[3, 0, 'p', 'black']], [3, 0], [4, 0])).not.toContain('space');
    expect(hints(8, [[4, 0, 'p', 'white']], [4, 0], [3, 0])).toContain('space');
    expect(hints(8, [[3, 0, 'p', 'black']], [3, 0], [4, 0])).toContain('space');
  });

  test('schlägt der Turm den letzten Bauern einer Linie, ist sie offen', () => {
    const pieces: Entry[] = [
      [4, 0, 'r', 'white'],
      [4, 3, 'p', 'black'],
    ];
    expect(hints(9, pieces, [4, 0], [4, 3])).toContain('open_file');
    expect(hints(9, [...pieces, [1, 3, 'p', 'black']], [4, 0], [4, 3])).not.toContain('open_file');
  });

  test('kein Vorposten, wenn ein Bauer den Springer vertreiben kann', () => {
    const outpost: Entry[] = [
      [6, 3, 'n', 'white'],
      [5, 3, 'p', 'white'],
    ];
    const to: [number, number] = [4, 4];
    expect(hints(9, outpost, [6, 3], to)).toContain('outpost');
    expect(hints(9, [...outpost, [1, 5, 'p', 'black']], [6, 3], to)).not.toContain('outpost');
    // Schon vorbeigelaufene Bauern stören nicht.
    expect(hints(9, [...outpost, [5, 5, 'p', 'black']], [6, 3], to)).toContain('outpost');
  });

  test('Vorposten zählen auf 8×8 für beide Farben gleich', () => {
    const white: Entry[] = [
      [4, 3, 'n', 'white'],
      [3, 5, 'p', 'white'],
    ];
    const black: Entry[] = [
      [3, 3, 'n', 'black'],
      [4, 5, 'p', 'black'],
    ];
    expect(hints(8, white, [4, 3], [2, 4])).toContain('outpost');
    expect(hints(8, black, [3, 3], [5, 4])).toContain('outpost');
  });
});
