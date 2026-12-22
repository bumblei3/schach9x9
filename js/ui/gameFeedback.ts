/**
 * Kurze Rückmeldung nach jeder Partie, für den Playtest (Issue #225).
 *
 * Im Spielende-Fenster: fünf Sterne und ein optionales Textfeld. Gespeichert
 * wird nur auf diesem Gerät, und zwar sofort beim Antippen eines Sterns. Wer
 * direkt „Nächste Mission“ klickt (lädt die Seite neu), verliert also nichts.
 * „Rückmeldungen kopieren“ legt alle Einträge als Text in die Zwischenablage,
 * damit Tester sie ohne Konto per Mail oder Messenger schicken können.
 */

import { APP_VERSION, copyText } from './issueReporter.js';
import { showToast } from './OverlayManager.js';
import { t } from '../i18n.js';

export const FEEDBACK_STORAGE_KEY = 'schach9x9_playtest_feedback';
export const MAX_FEEDBACK_ENTRIES = 100;
export const MAX_NOTE_LENGTH = 500;

export type FeedbackResult = 'win' | 'loss' | 'draw';

export interface FeedbackContext {
  mode: string;
  boardSize: number;
  isAI: boolean;
  difficulty?: string;
  levelId?: string;
  result: FeedbackResult;
  moves: number;
}

export interface FeedbackEntry extends FeedbackContext {
  id: string;
  at: string;
  version: string;
  rating: number;
  note: string;
}

function isEntry(value: unknown): value is FeedbackEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as Partial<FeedbackEntry>;
  return (
    typeof e.id === 'string' &&
    typeof e.at === 'string' &&
    typeof e.rating === 'number' &&
    e.rating >= 1 &&
    e.rating <= 5
  );
}

export function loadFeedback(): FeedbackEntry[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

/** Ersetzt den Eintrag mit derselben id oder hängt ihn an. Behält die neuesten 100. */
export function saveFeedbackEntry(entry: FeedbackEntry): FeedbackEntry[] {
  const entries = loadFeedback().filter(e => e.id !== entry.id);
  entries.push({ ...entry, note: entry.note.slice(0, MAX_NOTE_LENGTH) });
  const kept = entries.slice(-MAX_FEEDBACK_ENTRIES);
  try {
    localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(kept));
  } catch {
    // Voller oder gesperrter Speicher: Die Rückmeldung geht verloren, das Spiel nicht.
  }
  return kept;
}

function stars(rating: number): string {
  return '★'.repeat(rating) + '☆'.repeat(5 - rating);
}

function resultLabel(entry: FeedbackEntry): string {
  const key =
    entry.result === 'win'
      ? 'playtest.resultWin'
      : entry.result === 'loss'
        ? 'playtest.resultLoss'
        : 'playtest.resultDraw';
  return t(key, { moves: entry.moves });
}

function entryLine(entry: FeedbackEntry, index: number): string {
  const when = entry.at.slice(0, 16).replace('T', ' ');
  const parts = [
    when,
    `${entry.mode} ${entry.boardSize}×${entry.boardSize}`,
    entry.levelId ? t('playtest.level', { level: entry.levelId }) : '',
    entry.isAI
      ? t('playtest.vsAi', { difficulty: entry.difficulty || '—' })
      : t('playtest.hotseat'),
    resultLabel(entry),
    stars(entry.rating),
  ].filter(Boolean);
  const note = entry.note.trim();
  const head = `${index + 1}) ${parts.join(' · ')}`;
  return note ? `${head}\n   „${note.replace(/\s+/g, ' ')}“` : head;
}

/** Klartext für Mail oder Messenger; eine Partie pro Absatz. */
export function formatFeedbackExport(entries: FeedbackEntry[], version = APP_VERSION): string {
  const header = t('playtest.exportHeader', { version, count: entries.length });
  return [header, '', ...entries.map(entryLine)].join('\n');
}

let currentContext: FeedbackContext | null = null;
let currentEntry: FeedbackEntry | null = null;

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function elements() {
  return {
    card: document.getElementById('game-feedback'),
    note: document.getElementById('game-feedback-note') as HTMLTextAreaElement | null,
    status: document.getElementById('game-feedback-status'),
    copy: document.getElementById('game-feedback-copy') as HTMLButtonElement | null,
    radios: Array.from(
      document.querySelectorAll<HTMLInputElement>('input[name="game-feedback-rating"]')
    ),
  };
}

function renderStatus(count: number): void {
  const { status, copy } = elements();
  if (status) {
    status.textContent = currentEntry ? t('playtest.saved', { count }) : '';
  }
  if (copy) copy.hidden = count === 0;
}

function persist(): void {
  if (!currentEntry) return;
  const entries = saveFeedbackEntry(currentEntry);
  renderStatus(entries.length);
}

/**
 * Setzt die Karte für eine neue Partie zurück. Aufruf aus dem zentralen
 * Spielende-Pfad (GameController.handleGameEnd).
 */
export function prepareGameFeedback(context: FeedbackContext): void {
  currentContext = context;
  currentEntry = null;
  const { card, note, radios } = elements();
  if (!card) return;
  radios.forEach(r => (r.checked = false));
  if (note) note.value = '';
  card.hidden = false;
  card.removeAttribute('open');
  renderStatus(loadFeedback().length);
}

/** Einmalig binden (DOMHandler). Idempotent. */
export function bindGameFeedback(): void {
  const { card, note, copy, radios } = elements();
  if (!card || card.dataset.bound === '1') return;
  card.dataset.bound = '1';

  radios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (!radio.checked || !currentContext) return;
      const rating = Number(radio.value);
      currentEntry = currentEntry
        ? { ...currentEntry, rating }
        : {
            ...currentContext,
            id: newId(),
            at: new Date().toISOString(),
            version: APP_VERSION,
            rating,
            note: note?.value.trim() ?? '',
          };
      persist();
    });
  });

  // Der Text zählt nur zusammen mit einer Bewertung; ohne Stern kein Eintrag.
  note?.addEventListener('input', () => {
    if (!currentEntry) return;
    currentEntry = { ...currentEntry, note: note.value.trim() };
    persist();
  });

  copy?.addEventListener('click', async () => {
    const entries = loadFeedback();
    if (entries.length === 0) return;
    const ok = await copyText(formatFeedbackExport(entries));
    showToast(ok ? t('playtest.copied') : t('toast.copyFailed'), ok ? 'success' : 'error');
  });
}
