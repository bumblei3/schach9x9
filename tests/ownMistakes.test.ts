import { beforeEach, describe, expect, test, vi } from 'vitest';
import { decodeBoard, encodeBoard, ownMistakes } from '../js/ownMistakes.js';
import { OwnMistakePractice } from '../js/ownMistakePractice.js';
import type { ReviewedMove } from '../js/tutor/gameReview.js';
import type { Piece } from '../js/types/core.js';
import type { Game } from '../js/gameEngine.js';

vi.mock('../js/ui.js', () => ({
  renderBoard: vi.fn(),
  updateCapturedUI: vi.fn(),
  updateStatus: vi.fn(),
  showPuzzleOverlay: vi.fn(),
  updatePuzzleStatus: vi.fn(),
}));
vi.mock('../js/sounds.js', () => ({
  soundManager: { playSuccess: vi.fn(), playError: vi.fn() },
}));
const UI = await import('../js/ui.js');

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 22, 12);
const m = (a: number[], b: number[]) => ({ from: { r: a[0], c: a[1] }, to: { r: b[0], c: b[1] } });
const BEST = m([8, 7], [1, 7]);
const PLAYED = m([8, 4], [8, 3]);
const OTHER = m([8, 7], [8, 6]);

function mistake(index = 4): ReviewedMove {
  const board: (Piece | null)[][] = Array.from({ length: 9 }, () => Array(9).fill(null));
  board[8][4] = { type: 'k', color: 'white', hasMoved: false } as Piece;
  board[8][7] = { type: 'r', color: 'white', hasMoved: true } as Piece;
  board[0][0] = { type: 'k', color: 'black', hasMoved: true } as Piece;
  board[1][7] = { type: 'q', color: 'black', hasMoved: true } as Piece;
  return {
    index,
    board,
    rules: { castling: 0, ep: -1 },
    lastMove: null,
    played: PLAYED,
    best: BEST,
    accepted: [BEST],
    bestScore: 500,
    playedScore: -400,
    loss: 900,
    reply: m([1, 7], [8, 7]),
  };
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('Speicher', () => {
  test('Brett übersteht das Speichern samt hasMoved', () => {
    const { board } = mistake();
    expect(decodeBoard(encodeBoard(board))).toEqual(board);
  });

  test('gleicher Fehler wird nicht doppelt abgelegt', () => {
    expect(ownMistakes.add([mistake()], NOW)).toBe(1);
    expect(ownMistakes.add([mistake()], NOW + 1)).toBe(0);
    expect(ownMistakes.countDue(NOW)).toBe(1);
  });

  test('kaputte Daten werden ignoriert', () => {
    localStorage.setItem('schach9x9_own_mistakes', '{kaputt');
    expect(ownMistakes.getAll()).toEqual([]);
    localStorage.setItem('schach9x9_own_mistakes', '[null,{"id":"x"}]');
    expect(ownMistakes.getAll()).toEqual([]);
  });

  test('Abstände 1, 3, 7, 21 Tage, dann gelernt', () => {
    ownMistakes.add([mistake()], NOW);
    const { id } = ownMistakes.getAll()[0];
    let now = NOW;
    for (const days of [1, 3, 7, 21]) {
      expect(ownMistakes.recordResult(id, true, now)).toBe('scheduled');
      expect(ownMistakes.getAll()[0].dueAt).toBe(now + days * DAY);
      // Vorzeitig üben rückt nicht weiter.
      ownMistakes.recordResult(id, true, now + 1000);
      expect(ownMistakes.getAll()[0].dueAt).toBe(now + days * DAY);
      now += days * DAY;
    }
    expect(ownMistakes.recordResult(id, true, now)).toBe('learned');
    expect(ownMistakes.getAll()).toEqual([]);
  });

  test('ein Fehlversuch setzt auf morgen zurück', () => {
    ownMistakes.add([mistake()], NOW);
    const { id } = ownMistakes.getAll()[0];
    ownMistakes.recordResult(id, true, NOW);
    ownMistakes.recordResult(id, false, NOW + 2 * DAY);
    expect(ownMistakes.getAll()[0]).toMatchObject({ streak: 0, dueAt: NOW + 3 * DAY });
  });
});

describe('Übung', () => {
  const start = (search = vi.fn()) => {
    ownMistakes.add([mistake()], NOW);
    const game = { boardSize: 9, isAI: true } as unknown as Game;
    const practice = new OwnMistakePractice(game, search);
    expect(practice.next()).toBe(true);
    return { game, practice, search };
  };
  const lastStatus = () => vi.mocked(UI.updatePuzzleStatus).mock.lastCall![0];
  const stored = () => ownMistakes.getAll()[0];

  test('bester Zug löst ohne Suche, die KI bleibt aus', async () => {
    const { game, practice, search } = start();
    await practice.tryMove(BEST.from, BEST.to);
    expect(search).not.toHaveBeenCalled();
    expect(lastStatus()).toBe('success');
    expect(game.board[1][7]).toMatchObject({ type: 'r', color: 'white' });
    expect(game.isAI).toBe(false);
    expect(stored().streak).toBe(1);
  });

  test('der Zug aus der Partie wird abgelehnt und bleibt unausgeführt', async () => {
    const { game, practice } = start();
    await practice.tryMove(PLAYED.from, PLAYED.to);
    expect(lastStatus()).toBe('error');
    expect(game.board[8][4]).not.toBeNull();
    await practice.tryMove(BEST.from, BEST.to);
    expect(stored().streak).toBe(0);
  });

  test('sagt, warum der Zug schlecht war und was der bessere bringt', async () => {
    const { practice } = start();
    const text = () => vi.mocked(UI.updatePuzzleStatus).mock.lastCall![1];
    // Darauf schlägt die Dame den Turm.
    await practice.tryMove(PLAYED.from, PLAYED.to);
    expect(text()).toContain('Darauf schlägt h8–h1 deinen Turm.');
    await practice.tryMove(BEST.from, BEST.to);
    expect(text()).toContain('Das gewinnt die Dame.');
  });

  test('unbekannter Zug zählt, wenn die Engine ihn gleich gut findet', async () => {
    const search = vi.fn(async () => [
      { move: BEST, score: 500, depth: 3, nodes: 1 },
      { move: OTHER, score: 470, depth: 3, nodes: 1 },
    ]);
    const { practice } = start(search as never);
    await practice.tryMove(OTHER.from, OTHER.to);
    expect(lastStatus()).toBe('success');
  });

  test('schlechter Zug wird abgelehnt, eine gescheiterte Prüfung zählt nicht', async () => {
    const search = vi.fn().mockResolvedValueOnce([]);
    const { practice } = start(search);
    await practice.tryMove(OTHER.from, OTHER.to);
    expect(lastStatus()).toBe('neutral');
    search.mockResolvedValueOnce([
      { move: BEST, score: 500 },
      { move: OTHER, score: 0 },
    ]);
    await practice.tryMove(OTHER.from, OTHER.to);
    expect(lastStatus()).toBe('error');
  });

  test('mit Hinweis gelöst zählt nicht als gekonnt, danach ist die Runde zu Ende', async () => {
    const { practice } = start();
    practice.noteHint();
    await practice.tryMove(BEST.from, BEST.to);
    expect(stored().streak).toBe(0);
    expect(practice.next()).toBe(false);
  });
});
