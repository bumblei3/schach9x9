import { PuzzleGenerator } from './puzzleGenerator.js';
import { ProceduralGenerator } from './puzzle/ProceduralGenerator.js';
import { getAllLegalMoves, type MoveResult } from './aiEngine.js';
import type { Board, GameLike, PieceType, Player } from './types/core.js';
import { t, type I18nKey } from './i18n.js';

export interface Puzzle {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  fen?: string;
  setupStr?: string;
  setup?: (_game: GameLike) => void;
  /** Nur die eigenen Züge; ihre Zahl ist die Länge des Matts. */
  solution: MoveResult[];
  /**
   * Vom `ProceduralGenerator` erzeugte Puzzles tragen keine feste ID: Titel und
   * Beschreibung werden aus `mateIn` übersetzt, die Datenfelder sind nur noch
   * Fallback für den deutschen Default.
   */
  generated?: boolean;
  mateIn?: number;
}

const PUZZLE_I18N: Record<string, { title: I18nKey; description: I18nKey }> = {
  'mate-in-1-001': {
    title: 'puzzle.mate-in-1-001.title',
    description: 'puzzle.mate-in-1-001.description',
  },
  'mate-in-1-rook': {
    title: 'puzzle.mate-in-1-rook.title',
    description: 'puzzle.mate-in-1-rook.description',
  },
  'mate-in-1-arch': {
    title: 'puzzle.mate-in-1-arch.title',
    description: 'puzzle.mate-in-1-arch.description',
  },
  'mate-in-1-queen-001': {
    title: 'puzzle.mate-in-1-queen-001.title',
    description: 'puzzle.mate-in-1-queen-001.description',
  },
  'double-rook-mate': {
    title: 'puzzle.double-rook-mate.title',
    description: 'puzzle.double-rook-mate.description',
  },
  'fairy-archbishop-corner': {
    title: 'puzzle.fairy-archbishop-corner.title',
    description: 'puzzle.fairy-archbishop-corner.description',
  },
  'fairy-archbishop-center': {
    title: 'puzzle.fairy-archbishop-center.title',
    description: 'puzzle.fairy-archbishop-center.description',
  },
  'fairy-archbishop-end': {
    title: 'puzzle.fairy-archbishop-end.title',
    description: 'puzzle.fairy-archbishop-end.description',
  },
  'fairy-angel-basic': {
    title: 'puzzle.fairy-angel-basic.title',
    description: 'puzzle.fairy-angel-basic.description',
  },
  'fairy-angel-mirror': {
    title: 'puzzle.fairy-angel-mirror.title',
    description: 'puzzle.fairy-angel-mirror.description',
  },
  'fairy-angel-shield': {
    title: 'puzzle.fairy-angel-shield.title',
    description: 'puzzle.fairy-angel-shield.description',
  },
  'fairy-chancellor-rookline': {
    title: 'puzzle.fairy-chancellor-rookline.title',
    description: 'puzzle.fairy-chancellor-rookline.description',
  },
  'fairy-chancellor-mirror': {
    title: 'puzzle.fairy-chancellor-mirror.title',
    description: 'puzzle.fairy-chancellor-mirror.description',
  },
  'mate-in-1-backrank': {
    title: 'puzzle.mate-in-1-backrank.title',
    description: 'puzzle.mate-in-1-backrank.description',
  },
  'mate-in-1-backrank2': {
    title: 'puzzle.mate-in-1-backrank2.title',
    description: 'puzzle.mate-in-1-backrank2.description',
  },
  'fairy-archbishop-trap': {
    title: 'puzzle.fairy-archbishop-trap.title',
    description: 'puzzle.fairy-archbishop-trap.description',
  },
};

const MATE_KEY: Record<number, I18nKey> = { 1: 'puzzle.mateIn1', 2: 'puzzle.mateIn2' };

/** Übersetzter Puzzletitel — an der Setzstelle, nicht in den Daten. */
export function puzzleTitle(p: Puzzle): string {
  if (p.generated) return t('puzzle.generatedTitle', { mode: t(MATE_KEY[p.mateIn ?? 1]) });
  const entry = PUZZLE_I18N[p.id];
  return entry ? t(entry.title) : p.title;
}

/** Übersetzte Puzzlebeschreibung — an der Setzstelle, nicht in den Daten. */
export function puzzleDescription(p: Puzzle): string {
  if (p.generated) {
    const depth = p.mateIn ?? 1;
    return t('puzzle.procDesc', {
      depth,
      unit: t(depth > 1 ? 'puzzle.movesMany' : 'puzzle.moveOne'),
    });
  }
  const entry = PUZZLE_I18N[p.id];
  return entry ? t(entry.description) : p.description;
}

/** Schwierigkeitslabel; der Datenwert bleibt die deutsche Quellsprache. */
export function puzzleDifficultyText(difficulty: string): string {
  const key: I18nKey | null =
    difficulty === 'Einfach'
      ? 'puzzle.diff.easy'
      : difficulty === 'Mittel'
        ? 'puzzle.diff.medium'
        : difficulty === 'Schwer'
          ? 'puzzle.diff.hard'
          : null;
  return key ? t(key) : difficulty;
}

const opponentOf = (color: Player): Player => (color === 'white' ? 'black' : 'white');

/** Brett nach dem Zug. Steht die Figur schon auf dem Zielfeld, bleibt es, wie es ist. */
function afterMove(board: Board, move: MoveResult): Board {
  const next = board.map(row => row.slice()) as Board;
  const piece = next[move.from.r][move.from.c];
  if (piece) {
    next[move.to.r][move.to.c] = piece;
    next[move.from.r][move.from.c] = null;
  }
  return next;
}

export class PuzzleManager {
  public puzzles: Puzzle[];
  public currentPuzzleIndex: number = 0;

  constructor() {
    this.puzzles = [
      {
        id: 'mate-in-1-001',
        title: 'Puzzle 1: Der Gnadenstoß',
        description: 'Weiß zieht und setzt in 1 Zug matt.',
        difficulty: 'Einfach',
        setupStr:
          '..'.repeat(2) +
          'bk' +
          '..'.repeat(13) +
          'wr' +
          '..'.repeat(3) +
          'wk' +
          '..'.repeat(81 - 21) +
          'w',
        fen: '',
        solution: [{ from: { r: 1, c: 7 }, to: { r: 0, c: 7 } }],
      },
      {
        id: 'mate-in-1-rook',
        title: 'Puzzle 2: Turm-Mattangriff',
        description: 'Weiß zieht und setzt in 1 Zug matt.',
        difficulty: 'Einfach',
        setupStr:
          '..'.repeat(4) +
          'bk' +
          '..'.repeat(7) +
          'bpbpbp' +
          '..'.repeat(48) +
          'wr' +
          '..'.repeat(3) +
          'wk' +
          '..'.repeat(13) +
          'w',
        fen: '',
        solution: [{ from: { r: 7, c: 0 }, to: { r: 0, c: 0 } }],
      },
      {
        id: 'mate-in-1-arch',
        title: 'Puzzle 3: Die Kraft des Erzbischofs',
        description: 'Weiß zieht. Setze matt mit dem Erzbischof.',
        difficulty: 'Mittel',
        setupStr:
          '................bk' +
          '..................' +
          '..................' +
          '........wa........' +
          '..................' +
          '......wk..........' +
          '..................' +
          '..................' +
          '..................' +
          'w',
        fen: '',
        solution: [{ from: { r: 3, c: 4 }, to: { r: 2, c: 6 } }],
      },
      {
        id: 'mate-in-1-queen-001',
        title: 'Puzzle 4: Damenmatt',
        description: 'Setze matt mit der Dame.',
        difficulty: 'Einfach',
        setupStr:
          'bk' + '..'.repeat(13) + 'wq' + '..'.repeat(4) + 'wk' + '..'.repeat(81 - 20) + 'w',
        fen: '',
        solution: [{ from: { r: 1, c: 5 }, to: { r: 1, c: 1 } }],
      },
      {
        id: 'double-rook-mate',
        title: 'Puzzle 5: Das Treppenmatt',
        description: 'Klassisches Treppenmatt mit zwei Türmen.',
        difficulty: 'Mittel',
        setupStr:
          '........bk........' +
          '..................' +
          'wr................' +
          '..wr..............' +
          '..wk..............' +
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          'w',
        fen: '',
        solution: [
          { from: { r: 2, c: 0 }, to: { r: 1, c: 0 } },
          { from: { r: 3, c: 1 }, to: { r: 0, c: 1 } },
        ],
      },
      // =====================================================================
      // Feenfiguren-Taktik (M2.2) — jede Lösung ist engine-verifiziert Matt
      // in 1 (PuzzleGenerator.findMateSequence).
      // =====================================================================
      {
        id: 'fairy-archbishop-corner',
        title: 'Feenpuzzle 1: Erzbischof am Rand',
        description: 'Der Erzbischof greift diagonal und per Springersprung an. Setze matt!',
        difficulty: 'Mittel',
        setupStr:
          'bk....wa..........' +
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          'wk................' +
          'w',
        fen: '',
        solution: [{ from: { r: 0, c: 3 }, to: { r: 2, c: 2 } }],
      },
      {
        id: 'fairy-archbishop-center',
        title: 'Feenpuzzle 2: Der lange Arm des Erzbischofs',
        description: 'Der Erzbischof braucht nur einen Zug — findest du ihn?',
        difficulty: 'Schwer',
        setupStr:
          'bk................' +
          '..................' +
          '..............wr..' +
          '..................' +
          '......wa..........' +
          '..................' +
          '..................' +
          '..................' +
          '................wk' +
          'w',
        fen: '',
        solution: [{ from: { r: 4, c: 3 }, to: { r: 2, c: 2 } }],
      },
      {
        id: 'fairy-archbishop-end',
        title: 'Feenpuzzle 3: Spieß von hinten',
        description: 'Nutze die doppelte Natur des Erzbischofs für das Matt.',
        difficulty: 'Schwer',
        setupStr:
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          '..wr..............' +
          '..................' +
          'wk......wa......bk' +
          'w',
        fen: '',
        solution: [{ from: { r: 8, c: 4 }, to: { r: 6, c: 6 } }],
      },
      {
        id: 'fairy-angel-basic',
        title: 'Feenpuzzle 4: Der Engel greift an',
        description: 'Königin plus Springer: Der Engel mattiert in einem Zug.',
        difficulty: 'Mittel',
        setupStr:
          'bk................' +
          '..................' +
          '..................' +
          '..................' +
          '............we....' +
          '..................' +
          '..................' +
          '..................' +
          'wk................' +
          'w',
        fen: '',
        solution: [{ from: { r: 4, c: 6 }, to: { r: 0, c: 2 } }],
      },
      {
        id: 'fairy-angel-mirror',
        title: 'Feenpuzzle 5: Engel von der anderen Seite',
        description: 'Diesmal von rechts — wo landet der Mattzug?',
        difficulty: 'Mittel',
        setupStr:
          '................bk' +
          '..................' +
          '..................' +
          '..................' +
          '......we..........' +
          '..................' +
          '..................' +
          '..................' +
          '................wk' +
          'w',
        fen: '',
        solution: [{ from: { r: 4, c: 3 }, to: { r: 1, c: 6 } }],
      },
      {
        id: 'fairy-angel-shield',
        title: 'Feenpuzzle 6: Bauernschild durchbrechen',
        description: 'Ein Bauer schützt den König — der Engel kümmert sich drum.',
        difficulty: 'Schwer',
        setupStr:
          'wk................' +
          '..................' +
          '..................' +
          '..............wr..' +
          '........we........' +
          '..................' +
          '..................' +
          '..............bp..' +
          '................bk' +
          'w',
        fen: '',
        solution: [{ from: { r: 4, c: 4 }, to: { r: 7, c: 7 } }],
      },
      {
        id: 'fairy-chancellor-rookline',
        title: 'Feenpuzzle 7: Kanzlerin auf der Linie',
        description: 'Turm-Linie + Springer-Sprung: Die Kanzlerin setzt matt.',
        difficulty: 'Mittel',
        setupStr:
          'bk................' +
          '......wr..........' +
          '..................' +
          '..................' +
          '..................' +
          '..........wc......' +
          '..................' +
          '..................' +
          '................wk' +
          'w',
        fen: '',
        solution: [{ from: { r: 5, c: 5 }, to: { r: 0, c: 5 } }],
      },
      {
        id: 'fairy-chancellor-mirror',
        title: 'Feenpuzzle 8: Kanzlerin spiegelt',
        description: 'Gleiche Idee, gespiegeltes Brett — sitzt das Matt?',
        difficulty: 'Mittel',
        setupStr:
          '................bk' +
          '..........wr......' +
          '..................' +
          '..................' +
          '..................' +
          '......wc..........' +
          '..................' +
          '..................' +
          'wk................' +
          'w',
        fen: '',
        solution: [{ from: { r: 5, c: 3 }, to: { r: 0, c: 3 } }],
      },
      {
        id: 'mate-in-1-backrank',
        title: 'Puzzle 12: Grundlinienmatt',
        description: 'Weiß zieht und setzt in 1 Zug matt (Grundlinienmatt).',
        difficulty: 'Einfach',
        setupStr:
          '........bk........' +
          '......bpbpbp......' +
          '..................' +
          '..................' +
          'wq................' +
          '..................' +
          '..................' +
          '........wr........' +
          '................wk' +
          'w',
        fen: '',
        solution: [{ from: { r: 4, c: 0 }, to: { r: 0, c: 0 } }],
      },
      {
        id: 'mate-in-1-backrank2',
        title: 'Puzzle 13: Grundlinienmatt (Turm + Läufer)',
        description: 'Weiß zieht und setzt in 1 Zug matt (Grundlinienmatt mit Läufer-Deckung).',
        difficulty: 'Einfach',
        setupStr:
          'bk................' +
          'bp................' +
          'wb................' +
          '..................' +
          '..................' +
          '..................' +
          '..................' +
          '................wr' +
          '........wk........' +
          'w',
        fen: '',
        solution: [{ from: { r: 7, c: 8 }, to: { r: 0, c: 8 } }],
      },
      {
        // Aus der Grundstellung: 1. Ed1–c3 Sb9–c7 2. Ec3–f6 a8–a7
        id: 'fairy-archbishop-trap',
        title: 'Feenpuzzle 9: Matt im dritten Zug',
        description: 'Beide Seiten haben erst zweimal gezogen. Wo setzt der Erzbischof schon matt?',
        difficulty: 'Mittel',
        setupStr:
          'br..bbbabkbcbbbnbr' +
          '..bpbpbpbpbpbpbpbp' +
          'bp..bn............' +
          '..........wa......' +
          '..................' +
          '..................' +
          '..................' +
          'wpwpwpwpwpwpwpwpwp' +
          'wrwnwb..wkwcwbwnwr' +
          'w',
        fen: '',
        solution: [{ from: { r: 3, c: 5 }, to: { r: 1, c: 6 } }],
      },
    ];
  }

  public getPuzzle(id: string): Puzzle | undefined {
    return this.puzzles.find(p => p.id === id);
  }

  public loadPuzzle(game: GameLike, index: number = 0): Puzzle | boolean {
    this.currentPuzzleIndex = index;
    let puzzle = this.puzzles[index];

    // Check for Infinite Mode loading
    if (!puzzle && index >= this.puzzles.length) {
      const diff = index % 2 === 0 ? 'easy' : 'medium';
      const genPuzzle = ProceduralGenerator.generatePuzzle(diff);
      if (genPuzzle) {
        const newPuzzle: Puzzle = {
          ...genPuzzle,
          title: `Infinite Puzzle #${index + 1}`,
        };
        this.puzzles[index] = newPuzzle;
        puzzle = newPuzzle;
      } else {
        return false;
      }
    }

    if (!puzzle) return false;

    this.currentPuzzleIndex = index;

    // Reset game to a clean state
    game.phase = 'PLAY';
    game.mode = 'puzzle';
    game.points = 0;
    game.capturedPieces = { white: [], black: [] };
    game.moveHistory = [];
    game._forceFullRender = true;
    game.puzzleState = {
      id: puzzle.id,
      active: true,
      currentMoveIndex: 0,
      puzzleId: puzzle.id,
      solved: false,
      failed: false,
      solution: puzzle.solution.map(m => ({
        from: m.from,
        to: m.to,
        promotion: undefined,
        piece: m.piece ?? 'p',
      })) as Array<{
        from: { r: number; c: number };
        to: { r: number; c: number };
        promotion?: PieceType;
        piece: PieceType;
      }>,
    };

    // Apply setup from string or function
    if (puzzle.setupStr) {
      const { board, turn } = PuzzleGenerator.stringToBoard(puzzle.setupStr);
      game.board = board;
      game.turn = turn;
    } else if (puzzle.setup) {
      puzzle.setup(game);
    }
    game.puzzleState.solver = game.turn;

    return puzzle;
  }

  /**
   * Prüft den Zug des Spielers. Neben dem notierten Lösungszug zählt jeder, der das
   * Matt in der verbleibenden Zugzahl erzwingt.
   */
  public checkMove(game: GameLike, move: MoveResult): 'solved' | 'continue' | 'wrong' | false {
    const state = game.puzzleState;
    if (!state?.active) return false;

    const puzzle = this.puzzles[this.currentPuzzleIndex];
    const expected =
      state.solution[state.currentMoveIndex] ?? puzzle.solution[state.currentMoveIndex];
    const movesLeft = puzzle.solution.length - state.currentMoveIndex - 1;
    const isExpected =
      !!expected &&
      move.from.r === expected.from.r &&
      move.from.c === expected.from.c &&
      move.to.r === expected.to.r &&
      move.to.c === expected.to.c;

    let mated = isExpected && movesLeft === 0;
    if (!mated && game.board) {
      const board = afterMove(game.board, move);
      const solver = board[move.to.r][move.to.c]?.color ?? 'white';
      mated = PuzzleGenerator.isMate(board, opponentOf(solver));
      if (!mated && !isExpected && !PuzzleGenerator.forcesMate(board, solver, movesLeft)) {
        return 'wrong';
      }
    } else if (!isExpected) {
      return 'wrong';
    }

    state.currentMoveIndex++;
    if (!mated) return 'continue';
    state.solved = true;
    state.active = false;
    this.markSolved(puzzle.id);
    return 'solved';
  }

  /**
   * Antwort des Gegners nach einem richtigen Zug. Merkt sich dazu den nächsten
   * Lösungszug, damit auch der Hinweis zur Stellung passt.
   */
  public opponentReply(game: GameLike): MoveResult | null {
    const state = game.puzzleState;
    if (!state?.active || !state.solver || !game.board) return null;
    const reply = getAllLegalMoves(game.board, opponentOf(state.solver))[0];
    if (!reply) return null;
    const movesLeft =
      this.puzzles[this.currentPuzzleIndex].solution.length - state.currentMoveIndex;
    const next = PuzzleGenerator.findMateSequence(
      afterMove(game.board, reply),
      state.solver,
      movesLeft
    )?.[0];
    if (next) {
      state.solution[state.currentMoveIndex] = {
        from: next.from,
        to: next.to,
        piece: next.piece ?? 'p',
      };
    }
    return reply;
  }

  public randomPuzzle(game: GameLike): Puzzle | boolean {
    if (this.puzzles.length === 0) return false;
    // Prefer unsolved puzzles
    const unsolved = this.puzzles.map((p, i) => ({ p, i })).filter(({ p }) => !this.isSolved(p.id));
    const pool = unsolved.length > 0 ? unsolved : this.puzzles.map((p, i) => ({ p, i }));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    return this.loadPuzzle(game, pick.i);
  }

  public nextPuzzle(game: GameLike): Puzzle | boolean {
    const nextIndex = this.currentPuzzleIndex + 1;
    return this.loadPuzzle(game, nextIndex);
  }

  public getPuzzles(): Puzzle[] {
    return this.puzzles;
  }

  /**
   * Filter puzzles by difficulty and/or fairy-piece category.
   * `fairy: true` → only fairy puzzles (id starts with 'fairy-');
   * `fairy: false` → only classic puzzles; undefined → both.
   * Returns the ORIGINAL indices alongside each puzzle so callers can load
   * the right entry via `loadPuzzle(index)`.
   */
  public getFilteredPuzzles(
    difficulty?: string,
    fairy?: boolean
  ): Array<{ index: number; puzzle: Puzzle }> {
    const result: Array<{ index: number; puzzle: Puzzle }> = [];
    this.puzzles.forEach((puzzle, index) => {
      if (difficulty !== undefined && puzzle.difficulty !== difficulty) return;
      if (fairy !== undefined && puzzle.id.startsWith('fairy-') !== fairy) return;
      result.push({ index, puzzle });
    });
    return result;
  }

  /** Distinct difficulty levels in embedded order of first appearance. */
  public getDifficulties(): string[] {
    const seen: string[] = [];
    for (const p of this.puzzles) {
      if (!seen.includes(p.difficulty)) seen.push(p.difficulty);
    }
    return seen;
  }

  public isSolved(id: string): boolean {
    try {
      const solved = JSON.parse(localStorage.getItem('schach_solved_puzzles') || '[]');
      return solved.includes(id);
    } catch (e) {
      console.warn('LocalStorage error:', e);
      return false;
    }
  }

  public markSolved(id: string): void {
    try {
      const solved = JSON.parse(localStorage.getItem('schach_solved_puzzles') || '[]');
      if (!solved.includes(id)) {
        solved.push(id);
        localStorage.setItem('schach_solved_puzzles', JSON.stringify(solved));
      }
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }
}

export const puzzleManager = new PuzzleManager();
