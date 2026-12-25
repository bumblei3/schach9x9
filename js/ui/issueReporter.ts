/**
 * In-game issue reporter.
 *
 * Anyone can describe what happened. The dialog opens a prefilled GitHub
 * issue with mode, position, the last client errors and console warnings. There is no
 * backend and no token: GitHub only receives the report after the tester
 * submits it in their own browser.
 */

import pkg from '../../package.json';
import { showToast } from './OverlayManager.js';
import { t } from '../i18n.js';
import { errorManager } from '../utils/ErrorManager.js';
import { recentActions, type ActionKind, type LoggedAction } from '../utils/actionLog.js';
import { recentConsoleLines } from '../utils/consoleLog.js';

export const APP_VERSION: string = pkg.version;

const ISSUE_NEW_URL = 'https://github.com/bumblei3/schach9x9/issues/new';
/** Browsers and GitHub drop very long new-issue URLs. Stay under this. */
const MAX_ISSUE_URL_LENGTH = 7000;
const MIN_DETAIL_LENGTH = 8;
const MAX_DETAIL_LENGTH = 2000;
const MAX_MOVES = 16;
/** Die URL ist begrenzt, die Zwischenablage nicht. */
const MAX_LOG_LINES_IN_URL = 12;

export type IssueKind = 'Fehler' | 'Unklar' | 'Vorschlag';

export interface IssueSquare {
  r: number;
  c: number;
}

export interface IssueGame {
  mode?: string;
  phase?: string;
  turn?: string;
  boardSize?: number;
  isAI?: boolean;
  difficulty?: string;
  currentLevelId?: string;
  puzzleState?: {
    id?: string;
    puzzleId?: string;
    solved?: boolean;
    failed?: boolean;
    active?: boolean;
  } | null;
  moveHistory?: { from?: IssueSquare; to?: IssueSquare }[];
  board?: ({ color?: string; type?: string } | null)[][] | null;
}

export interface IssueEnvironment {
  version: string;
  href: string;
  userAgent: string;
  viewport: string;
  language: string;
  online: boolean;
  now: string;
}

export interface IssueReportInput {
  kind: IssueKind;
  summary: string;
  detail: string;
  game: IssueGame | null;
  errors: string[];
  /** Letzte Warnungen und Fehler der Konsole, älteste zuerst. */
  consoleLines?: string[];
  /** Letzte Klicks, Tasten, Züge und Meldungen, älteste zuerst. */
  actions?: LoggedAction[];
  env: IssueEnvironment;
}

function currentEnvironment(): IssueEnvironment {
  const href = typeof location !== 'undefined' ? location.href : '';
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const lang = typeof navigator !== 'undefined' ? navigator.language : '';
  const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
  const width = typeof window !== 'undefined' ? window.innerWidth : 0;
  const height = typeof window !== 'undefined' ? window.innerHeight : 0;
  return {
    version: APP_VERSION,
    href: clip(href, 300),
    userAgent: clip(ua, 180),
    viewport: `${width}×${height}`,
    language: lang || t('report.unknown'),
    online,
    now: new Date().toISOString(),
  };
}

export function buildIssueReport(input: IssueReportInput): { title: string; body: string } {
  const detail = clip(clean(input.detail), MAX_DETAIL_LENGTH);
  const summary = clip(clean(input.summary), 120) || clip(detail.replace(/\s+/g, ' '), 80);
  const title = `[${input.kind}] ${summary || t('report.fallbackSummary')}`;
  const lines = [
    t('report.sectionReport'),
    t('report.kind', { kind: input.kind }),
    t('report.short', { summary: summary || '—' }),
    '',
    t('report.whatHappened'),
    detail || '—',
    '',
    t('report.game'),
    t('report.version', { version: input.env.version }),
    t('report.page', { href: input.env.href || '—' }),
    ...gameLines(input.game),
    '',
    t('report.environment'),
    t('report.browser', { ua: input.env.userAgent || '—' }),
    t('report.window', { viewport: input.env.viewport }),
    t('report.language', { language: input.env.language }),
    t('report.online', { value: t(input.env.online ? 'report.yes' : 'report.aiNo') }),
    t('report.time', { now: input.env.now }),
    '',
    t('report.errors'),
    ...errorLines(input.errors),
    '',
    t('report.console'),
    ...logBlock(input.consoleLines ?? []),
    '',
    t('report.actions'),
    ...logBlock((input.actions ?? []).map(actionLine)),
    '',
  ];
  return { title, body: lines.join('\n') };
}

/**
 * Prefilled new-issue URL. Shrinks the body until the URL fits.
 */
export function githubIssueUrl(title: string, body: string): string {
  let report = body;
  let url = issueUrl(title, report);
  while (url.length > MAX_ISSUE_URL_LENGTH && report.length > 200) {
    report =
      report.slice(0, Math.floor(report.length * 0.75)).trimEnd() + '\n\n' + t('report.truncated');
    url = issueUrl(title, report);
  }
  return url;
}

export function bindIssueReporter(getGame: () => IssueGame | null): void {
  const openBtn = document.getElementById('report-issue-btn');
  const overlay = document.getElementById('issue-report-overlay');
  const cancelBtn = document.getElementById('issue-report-cancel');
  const copyBtn = document.getElementById('issue-report-copy');
  const submitBtn = document.getElementById('issue-report-open');
  const errorEl = document.getElementById('issue-report-error');
  if (!overlay || !cancelBtn || !copyBtn || !submitBtn || !errorEl) return;
  // Idempotent: DOMHandler kann das mehrfach aufrufen.
  if (overlay.dataset.reporterBound === '1') return;
  overlay.dataset.reporterBound = '1';

  const open = (): void => {
    errorEl.hidden = true;
    overlay.classList.remove('hidden');
    document.getElementById('issue-report-detail')?.focus();
  };

  // Der Einstieg im Menü plus jeder weitere Auslöser (data-report-issue),
  // etwa im Aktionsmenü — Feedback muss einen Klick entfernt sein, nicht drei.
  openBtn?.addEventListener('click', open);
  document.querySelectorAll<HTMLElement>('[data-report-issue]').forEach(el => {
    if (el.dataset.bound === '1') return;
    el.dataset.bound = '1';
    el.addEventListener('click', open);
  });

  const close = (): void => {
    overlay.classList.add('hidden');
  };

  const showError = (message: string): void => {
    errorEl.textContent = message;
    errorEl.hidden = false;
  };

  const readForm = (
    requireDetail: boolean
  ): { kind: IssueKind; summary: string; detail: string } | null => {
    const kindEl = document.getElementById('issue-report-kind') as HTMLSelectElement | null;
    const summaryEl = document.getElementById('issue-report-summary') as HTMLInputElement | null;
    const detailEl = document.getElementById('issue-report-detail') as HTMLTextAreaElement | null;
    const detail = detailEl?.value.trim() ?? '';
    if (requireDetail && detail.length < MIN_DETAIL_LENGTH) {
      showError(t('report.describeShort'));
      detailEl?.focus();
      return null;
    }
    errorEl.hidden = true;
    const kind = (kindEl?.value || 'Fehler') as IssueKind;
    return { kind, summary: summaryEl?.value.trim() ?? '', detail };
  };

  const compose = (
    form: { kind: IssueKind; summary: string; detail: string },
    maxLogLines?: number
  ): { title: string; body: string } => {
    return buildIssueReport({
      ...form,
      game: getGame(),
      errors: errorManager.recentErrors(),
      consoleLines: recentConsoleLines(maxLogLines),
      actions: recentActions(maxLogLines),
      env: currentEnvironment(),
    });
  };

  cancelBtn.addEventListener('click', close);

  overlay.addEventListener('click', event => {
    if (event.target === overlay) close();
  });

  document.addEventListener(
    'keydown',
    event => {
      if (event.key !== 'Escape' || overlay.classList.contains('hidden')) return;
      event.stopImmediatePropagation();
      close();
    },
    true
  );

  copyBtn.addEventListener('click', async () => {
    // Kopieren geht auch ohne Beschreibung: Wer den Bericht in einen Chat
    // einfügt, schreibt sie dort dazu.
    const form = readForm(false);
    if (!form) return;
    const { body } = compose(form);
    const copied = await copyText(body);
    showToast(
      copied ? t('toast.reportCopied') : t('toast.copyFailed'),
      copied ? 'success' : 'error'
    );
  });

  submitBtn.addEventListener('click', async () => {
    const form = readForm(true);
    if (!form) return;
    const { title, body } = compose(form, MAX_LOG_LINES_IN_URL);
    const url = githubIssueUrl(title, body);
    // Ohne `noopener`: Damit liefert window.open immer null, auch wenn der Tab
    // aufgeht, und jeder bekäme „Popup blockiert“ zu sehen.
    const popup = window.open(url, '_blank');
    if (popup) popup.opener = null;
    if (!popup) {
      const copied = await copyText(compose(form).body);
      showToast(
        copied ? t('toast.popupBlockedCopied') : t('toast.popupBlockedFailed'),
        copied ? 'warning' : 'error'
      );
      return;
    }
    close();
  });
}

function issueUrl(title: string, body: string): string {
  const params = new URLSearchParams({
    labels: 'playtest',
    title,
    body,
  });
  return `${ISSUE_NEW_URL}?${params.toString()}`;
}

function gameLines(game: IssueGame | null): string[] {
  if (!game) {
    return [t('report.noGame')];
  }
  const lines = [
    t('report.mode', { mode: game.mode || '—' }),
    t('report.phase', { phase: game.phase || '—' }),
    t('report.turn', { turn: game.turn || '—' }),
    t('report.ai', {
      value: game.isAI
        ? t('report.aiYes', { difficulty: game.difficulty || '—' })
        : t('report.aiNo'),
    }),
  ];
  if (game.currentLevelId) lines.push(t('report.chapter', { id: game.currentLevelId }));
  const puzzle = game.puzzleState;
  if (puzzle && (puzzle.id || puzzle.puzzleId)) {
    const id = puzzle.puzzleId || puzzle.id || '';
    const state = puzzle.solved
      ? t('report.solved')
      : puzzle.failed
        ? t('report.failed')
        : puzzle.active
          ? t('report.open')
          : '—';
    lines.push(t('report.puzzle', { id, state }));
  }
  const moves = game.moveHistory ?? [];
  lines.push(t('report.moves', { n: moves.length }));
  const recent = formatMoves(moves, game.boardSize || 9);
  if (recent) lines.push(t('report.recentMoves', { moves: recent }));
  lines.push(t('report.position', { fen: formatPosition(game) }));
  return lines;
}

function formatMoves(moves: { from?: IssueSquare; to?: IssueSquare }[], boardSize: number): string {
  const tail = moves.slice(-MAX_MOVES);
  const text = tail
    .map(move => {
      if (!move.from || !move.to) return '';
      return `${algebraic(move.from, boardSize)}–${algebraic(move.to, boardSize)}`;
    })
    .filter(Boolean)
    .join(', ');
  if (!text) return '';
  return moves.length > tail.length ? `… ${text}` : text;
}

function formatPosition(game: IssueGame): string {
  const board = game.board;
  const size = game.boardSize || board?.length || 0;
  if (!board || size === 0) return t('report.unavailable');
  let pieces = 0;
  let encoded = '';
  for (let r = 0; r < size; r++) {
    const row = board[r] || [];
    for (let c = 0; c < size; c++) {
      const piece = row[c];
      if (!piece || !piece.type || !piece.color) {
        encoded += '..';
        continue;
      }
      pieces += 1;
      encoded += `${piece.color[0]}${piece.type}`;
    }
  }
  if (pieces === 0 && (game.moveHistory?.length ?? 0) === 0) return t('report.empty');
  const turn = game.turn ? game.turn[0] : '?';
  return `\`${encoded}${turn}\``;
}

function algebraic(square: IssueSquare, boardSize: number): string {
  const file = String.fromCharCode(97 + square.c);
  const rank = boardSize - square.r;
  return `${file}${rank}`;
}

function errorLines(errors: string[]): string[] {
  if (errors.length === 0) return [t('report.noErrors')];
  return errors.slice(-8).map(line => `- ${clip(clean(line), 400)}`);
}

function actionLine(action: LoggedAction): string {
  const labels: Record<ActionKind, string> = {
    start: t('report.actionStart'),
    click: t('report.actionClick'),
    key: t('report.actionKey'),
    square: t('report.actionSquare'),
    move: t('report.actionMove'),
    hint: t('report.actionHint'),
    dialog: t('report.actionDialog'),
    message: t('report.actionMessage'),
  };
  return `${action.time} ${labels[action.kind]}: ${action.text}`;
}

function logBlock(lines: string[]): string[] {
  if (lines.length === 0) return [t('report.noErrors')];
  // Als Codeblock, damit GitHub nichts davon als Markdown oder @Erwähnung liest.
  return ['```', ...lines.map(line => clean(line).replace(/`/g, "'")), '```'];
}

function clean(value: string): string {
  return (value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
}

function clip(value: string, max: number): string {
  if (!value) return '';
  if (value.length <= max) return value;
  return value.slice(0, max - 1) + '…';
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea path.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}
