/**
 * Übungsrunde mit Aufgaben aus eigenen Fehlern.
 *
 * Der Zug wird erst geprüft und dann ausgeführt. So antwortet die KI nicht, und
 * ein Matt in der Aufgabe zählt nicht als gewonnene Partie.
 */
import type { Game } from './gameEngine.js';
import type { Square } from './types/core.js';
import type { ReviewSearch } from './tutor/gameReview.js';
import { ACCEPT_MARGIN, sameMove } from './tutor/gameReview.js';
import { explainMistake, explainSolution } from './tutor/mistakeReason.js';
import { decodeBoard, ownMistakes, type OwnMistake } from './ownMistakes.js';
import { rulesFromPosition } from './ai/ruleState.js';
import { squareName } from './utils/actionLog.js';
import { pieceAccusative, pieceDefinite } from './utils/pieceGrammar.js';
import { soundManager } from './sounds.js';
import { getLocale, t } from './i18n.js';
import * as UI from './ui.js';

const CHECK = { depth: 6, maxTimeMs: 4000 };
/** Ab hier (Figurenverlust samt Matt) sagt eine Bauernzahl nichts mehr. */
const DECISIVE_LOSS = 2000;

export class OwnMistakePractice {
  private queue: OwnMistake[];
  private current: OwnMistake | null = null;
  private clean = true;
  private checking = false;
  private solved = false;

  private game: Game;
  private search: ReviewSearch;

  constructor(game: Game, search: ReviewSearch) {
    this.game = game;
    this.search = search;
    this.queue = ownMistakes.queue();
  }

  /** Lädt die nächste Aufgabe. `false`, wenn die Runde zu Ende ist. */
  next(): boolean {
    if (this.checking) return true;
    const mistake = this.queue.shift();
    if (!mistake) {
      UI.updatePuzzleStatus('success', t('mistakes.roundDone'), false);
      return false;
    }
    this.current = mistake;
    this.clean = true;
    this.solved = false;

    const { game } = this;
    game.phase = 'PLAY' as Game['phase'];
    game.mode = 'puzzle';
    game.isAI = false;
    game.kiMentorEnabled = false;
    game.clockEnabled = false;
    game.points = 0;
    game.moveHistory = [];
    game.capturedPieces = { white: [], black: [] };
    game.board = decodeBoard(mistake.board) as Game['board'];
    game.turn = game.board[mistake.played.from.r][mistake.played.from.c]?.color ?? 'white';
    game.playerColor = game.turn;
    game.lastMove = mistake.lastMove as Game['lastMove'];
    game.lastMoveHighlight = null;
    game.selectedSquare = null;
    game.validMoves = null;
    game._forceFullRender = true;
    game.puzzleState = {
      id: mistake.id,
      puzzleId: mistake.id,
      active: true,
      currentMoveIndex: 0,
      solved: false,
      failed: false,
      solution: [{ ...mistake.accepted[0], piece: 'p' }],
    } as Game['puzzleState'];

    UI.showPuzzleOverlay({
      id: mistake.id,
      title: t('mistakes.title'),
      description: this.describe(mistake),
      difficulty: '',
      solution: [],
    } as unknown as Parameters<typeof UI.showPuzzleOverlay>[0]);
    const origin = document.getElementById('puzzle-difficulty');
    if (origin) {
      origin.textContent = t('mistakes.origin', {
        date: new Date(mistake.createdAt).toLocaleDateString(getLocale()),
        move: mistake.moveNumber,
      });
    }
    document.getElementById('puzzle-random-btn')?.classList.add('hidden');
    UI.updateCapturedUI(game);
    game.evaluationBar?.update(0);
    this.render();
    return true;
  }

  private describe(m: OwnMistake): string {
    const move = this.notation(m.played);
    return m.loss >= DECISIVE_LOSS
      ? t('mistakes.descDecisive', { move })
      : t('mistakes.desc', { move, pawns: Math.round(m.loss / 100) });
  }

  private notation(m: { from: Square; to: Square }): string {
    const size = this.game.boardSize;
    return `${squareName(m.from, size)}–${squareName(m.to, size)}`;
  }

  /** Was der Gegner auf den Fehler antwortet, leer ohne einfachen Grund. */
  private whyBad(m: OwnMistake): string {
    const reason = explainMistake({ ...m, board: decodeBoard(m.board) });
    if (!reason) return '';
    const move = this.notation(reason.reply);
    if (reason.kind === 'fork') {
      const [a, b] = reason.pieces;
      return a === b
        ? t('mistakes.why.forkSame', { move })
        : t('mistakes.why.fork', { move, a: pieceAccusative(a), b: pieceAccusative(b) });
    }
    if (reason.kind === 'mate') return t('mistakes.why.mate', { move });
    return t(`mistakes.why.${reason.kind}`, { move, piece: pieceAccusative(reason.piece) });
  }

  /** Nach der Lösung: was der Zug einbringt, sonst, was am Fehler schlecht war. */
  private lesson(m: OwnMistake, solution: { from: Square; to: Square }): string {
    const gain = explainSolution({ ...m, board: decodeBoard(m.board) }, solution);
    if (gain?.kind === 'mate') return t('mistakes.gain.mate');
    if (gain) return t('mistakes.gain.wins', { piece: pieceDefinite(gain.piece) });
    const why = this.whyBad(m);
    return why && t('mistakes.inGame', { move: this.notation(m.played), why });
  }

  noteHint(): void {
    if (!this.solved) this.clean = false;
  }

  /** Prüft den Zug des Spielers und führt ihn nur aus, wenn er gut genug ist. */
  async tryMove(from: Square, to: Square): Promise<void> {
    const mistake = this.current;
    if (!mistake || this.solved || this.checking) return;
    const move = { from: { r: from.r, c: from.c }, to: { r: to.r, c: to.c } };
    this.game.selectedSquare = null;
    this.game.validMoves = null;

    if (sameMove(move, mistake.played)) {
      this.reject([t('mistakes.sameAgain'), this.whyBad(mistake)].filter(Boolean).join(' '));
      return;
    }
    if (mistake.accepted.some(a => sameMove(a, move))) {
      this.accept(move);
      return;
    }

    // Nicht in der Liste heißt nicht schlecht: Die Analyse sieht nur die besten Kandidaten.
    this.checking = true;
    UI.updatePuzzleStatus('neutral', t('mistakes.checking'));
    let good: boolean | null = null;
    try {
      const results = await this.search({
        board: this.game.board,
        color: this.game.turn,
        rules: rulesFromPosition(this.game.board, mistake.lastMove),
        include: move,
        ...CHECK,
      });
      const own = results.find(r => r.move && sameMove(r.move, move));
      if (own) good = own.score >= results[0].score - ACCEPT_MARGIN;
    } finally {
      this.checking = false;
    }
    if (good === null) {
      UI.updatePuzzleStatus('neutral', t('mistakes.checkFailed'));
      this.render();
    } else if (good) {
      this.accept(move);
    } else {
      this.reject(t('mistakes.wrong'));
    }
  }

  private reject(message: string): void {
    this.clean = false;
    UI.updatePuzzleStatus('error', message);
    soundManager.playError();
    this.render();
  }

  private accept(move: { from: Square; to: Square }): void {
    const { game } = this;
    this.solved = true;
    if (game.puzzleState) {
      game.puzzleState.solved = true;
      game.puzzleState.active = false;
    }
    const piece = game.board[move.from.r][move.from.c]!;
    const enPassant =
      piece.type === 'p' && move.from.c !== move.to.c && !game.board[move.to.r][move.to.c];
    if (enPassant) game.board[move.from.r][move.to.c] = null;
    game.board[move.to.r][move.to.c] = piece;
    game.board[move.from.r][move.from.c] = null;
    game.lastMoveHighlight = move;
    game._forceFullRender = true;
    this.render();
    soundManager.playSuccess();

    const outcome = ownMistakes.recordResult(this.current!.id, this.clean);
    const text =
      outcome === 'learned'
        ? t('mistakes.learned')
        : t(this.clean ? 'mistakes.solved' : 'mistakes.solvedLater', {
            move: this.notation(move),
          });
    const message = [text, this.lesson(this.current!, move)].filter(Boolean).join(' ');
    UI.updatePuzzleStatus('success', message, this.queue.length > 0);
  }

  private render(): void {
    UI.renderBoard(this.game);
    UI.updateStatus(this.game);
    if (window.battleChess3D?.enabled) window.battleChess3D.updateFromGameState(this.game);
  }
}
