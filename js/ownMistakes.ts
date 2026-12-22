/**
 * Aufgaben aus eigenen Fehlern: Speicher und Wiederholung.
 *
 * Gelöste Aufgaben kommen nach 1, 3, 7 und 21 Tagen wieder und gelten danach als
 * gelernt. Wer danebenliegt oder den Hinweis braucht, fängt wieder vorn an.
 */
import type { Piece, PieceType, Square } from './types/core.js';
import type { LastMoveInput } from './ai/ruleState.js';
import { sameMove, type ReviewBoard, type ReviewedMove } from './tutor/gameReview.js';

const STORAGE_KEY = 'schach9x9_own_mistakes';
const MAX_STORED = 60;
const DAY_MS = 86_400_000;
export const INTERVAL_DAYS = [1, 3, 7, 21];

type Step = { from: Square; to: Square };

export interface OwnMistake {
  id: string;
  /** Je Feld zwei Zeichen (`wk`, `bp`, `..`), dahinter `*` bei noch nicht bewegten Figuren. */
  board: string[][];
  lastMove: LastMoveInput | null;
  played: Step;
  accepted: Step[];
  /** Stärkste Antwort des Gegners auf `played`; fehlt bei älteren Aufgaben. */
  reply?: Step;
  loss: number;
  moveNumber: number;
  createdAt: number;
  dueAt: number;
  /** Anzahl der Lösungen in Folge. */
  streak: number;
}

export function encodeBoard(board: ReviewBoard): string[][] {
  return board.map(row =>
    row.map(p => (p ? `${p.color === 'white' ? 'w' : 'b'}${p.type}${p.hasMoved ? '' : '*'}` : '..'))
  );
}

export function decodeBoard(rows: string[][]): ReviewBoard {
  return rows.map(row =>
    row.map(cell =>
      cell === '..'
        ? null
        : ({
            color: cell[0] === 'w' ? 'white' : 'black',
            type: cell[1] as PieceType,
            hasMoved: cell[2] !== '*',
          } as Piece)
    )
  );
}

function isMistake(value: unknown): value is OwnMistake {
  const m = value as OwnMistake | null;
  return (
    !!m &&
    typeof m.id === 'string' &&
    Array.isArray(m.board) &&
    m.board.length === 9 &&
    Array.isArray(m.accepted) &&
    m.accepted.length > 0 &&
    !!m.played &&
    typeof m.dueAt === 'number'
  );
}

export class OwnMistakeStore {
  getAll(): OwnMistake[] {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(isMistake) : [];
    } catch {
      return [];
    }
  }

  private save(mistakes: OwnMistake[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(mistakes));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }
  }

  /** Legt neue Aufgaben ab und liefert, wie viele wirklich neu sind. */
  add(reviewed: ReviewedMove[], now: number = Date.now()): number {
    const all = this.getAll();
    let added = 0;
    for (const m of reviewed) {
      const board = encodeBoard(m.board);
      const key = JSON.stringify(board);
      if (all.some(o => JSON.stringify(o.board) === key && sameMove(o.played, m.played))) continue;
      all.push({
        id: `own-${now}-${m.index}`,
        board,
        lastMove: m.lastMove,
        played: m.played,
        accepted: m.accepted,
        reply: m.reply,
        loss: m.loss,
        moveNumber: Math.floor(m.index / 2) + 1,
        createdAt: now,
        dueAt: now,
        streak: 0,
      });
      added++;
    }
    if (added > 0) this.save(all.slice(-MAX_STORED));
    return added;
  }

  /** Fällige zuerst, danach die nächsten der Reihe nach. */
  queue(): OwnMistake[] {
    return this.getAll().sort((a, b) => a.dueAt - b.dueAt);
  }

  countDue(now: number = Date.now()): number {
    return this.getAll().filter(m => m.dueAt <= now).length;
  }

  /** `clean`: im ersten Versuch und ohne Hinweis gelöst. */
  recordResult(id: string, clean: boolean, now: number = Date.now()): 'learned' | 'scheduled' {
    const all = this.getAll();
    const mistake = all.find(m => m.id === id);
    if (!mistake) return 'scheduled';
    if (!clean) {
      mistake.streak = 0;
      mistake.dueAt = now + INTERVAL_DAYS[0] * DAY_MS;
    } else if (mistake.dueAt <= now) {
      // Vorzeitiges Üben zählt nicht, sonst wäre an einem Tag alles „gelernt“.
      if (mistake.streak >= INTERVAL_DAYS.length) {
        this.save(all.filter(m => m.id !== id));
        return 'learned';
      }
      mistake.dueAt = now + INTERVAL_DAYS[mistake.streak] * DAY_MS;
      mistake.streak++;
    }
    this.save(all);
    return 'scheduled';
  }
}

export const ownMistakes = new OwnMistakeStore();
