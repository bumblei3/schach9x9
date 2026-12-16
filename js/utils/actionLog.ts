/**
 * Merkt sich die letzten Aktionen für „Fehler melden“.
 *
 * Manche Fehler lösen keine Warnung aus, etwa eine Taste, die doppelt wirkt.
 * Sichtbar werden sie erst im Ablauf. Nur im Speicher: Nichts wird gespeichert
 * oder verschickt, und nichts steht in der Konsole. Eingaben in Textfelder
 * werden nicht erfasst.
 */

export type ActionKind =
  'start' | 'click' | 'key' | 'square' | 'move' | 'hint' | 'dialog' | 'message';

export interface LoggedAction {
  time: string;
  kind: ActionKind;
  text: string;
}

const LIMIT = 40;
const MAX_TEXT_LENGTH = 100;

const actions: LoggedAction[] = [];
let games = 0;
let installed = false;

/** Die letzten Aktionen, älteste zuerst. */
export function recentActions(count = LIMIT): LoggedAction[] {
  return actions.slice(-count);
}

export function logAction(kind: ActionKind, text: string): void {
  actions.push({
    time: new Date().toISOString().slice(11, 23),
    kind,
    text: String(text).replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_LENGTH),
  });
  if (actions.length > LIMIT) actions.shift();
}

/** Die Nummer zeigt Fehler, die erst ab der zweiten Partie auftreten. */
export function logGameStart(mode: string): void {
  games += 1;
  logAction('start', `${mode} (#${games})`);
}

export function squareName(square: { r: number; c: number }, boardSize: number): string {
  return `${String.fromCharCode(97 + square.c)}${boardSize - square.r}`;
}

/** Klicks und Tasten zentral mitschreiben, vor allen anderen Handlern. */
export function installActionLog(): void {
  if (installed) return;
  installed = true;
  window.addEventListener('click', onClick, true);
  window.addEventListener('keydown', onKeyDown, true);
}

function onClick(event: MouseEvent): void {
  const target = event.target;
  // Der Meldedialog selbst gehört nicht zum Ablauf.
  if (!(target instanceof Element) || target.closest('#issue-report-overlay')) return;

  const cell = target.closest<HTMLElement>('.cell');
  if (cell) {
    // „e1: weißer König“ → „e1“
    const name = cell.getAttribute('aria-label')?.split(':')[0];
    logAction('square', name || `${cell.dataset.r},${cell.dataset.c}`);
    return;
  }
  const control = target.closest<HTMLElement>('button, [role="button"], a, .gamemode-card');
  if (!control) return;
  const { mode, tab, piece } = control.dataset;
  logAction(
    'click',
    control.id ? `#${control.id}` : mode || tab || piece || control.textContent || control.className
  );
}

function onKeyDown(event: KeyboardEvent): void {
  const target = event.target;
  if (event.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'AltGraph'].includes(event.key)) return;
  if (
    target instanceof HTMLElement &&
    (target.closest('input, textarea, select') || target.isContentEditable)
  ) {
    return;
  }
  const modifiers = `${event.ctrlKey || event.metaKey ? 'Ctrl+' : ''}${event.altKey ? 'Alt+' : ''}${event.shiftKey ? 'Shift+' : ''}`;
  logAction('key', modifiers + (event.key === ' ' ? 'Space' : event.key));
}
