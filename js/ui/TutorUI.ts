/**
 * Modul für das Tutor-System UI.
 * @module TutorUI
 */
import { PHASES } from '../config.js';
import { updateShopUI } from './ShopUI.js';
import { showToast, showModal } from '../ui.js';
import { t } from '../i18n.js';
import type { Game } from '../gameEngine.js';
import type { MoveExplanation } from '../tutor/MoveAnalyzer.js';
import type { MoveResult } from '../aiEngine.js';

export interface TutorHint {
  move: MoveResult | { from: { r: number; c: number }; to: { r: number; c: number } } | null;
  score: number;
  notation: string;
  analysis: MoveExplanation;
  tacticsHighlight: string[];
  pv: string | MoveResult[] | unknown[] | null;
}

interface SetupTemplate {
  id: string;
  name: string;
  description: string;
  pieces: string[];
  cost: number;
  isRecommended?: boolean;
}

interface ScoreDescription {
  label: string;
  color: string;
  emoji: string;
}

interface GameExtensions {
  executeMove: (_from: { r: number; c: number }, _to: { r: number; c: number }) => void;
  getTutorHints: () => Promise<TutorHint[]>;
  analyzeMoveWithExplanation: (_move: unknown, _score: number) => MoveExplanation;
  getScoreDescription: (_score: number) => ScoreDescription | null;
}

type GameWithExtensions = Game & Partial<GameExtensions> & Record<string, unknown>;

/**
 * Aktualisiert die Tutor-Empfehlungen für die Aufstellungsphase.
 * @param game - Die Game-Instanz
 */
export function updateTutorRecommendations(game: Game): void {
  const toggleBtn = document.getElementById('toggle-tutor-recommendations');
  const container = document.getElementById('tutor-recommendations-container');

  if (!toggleBtn || !container) {
    return;
  }

  const g = game as GameWithExtensions;
  // Vorlagen brauchen einen gesetzten König und den Laden, nicht das Aufwerten.
  const inSetupPhase =
    g.phase === PHASES.SETUP_WHITE_PIECES || g.phase === PHASES.SETUP_BLACK_PIECES;
  const tutorSection = document.getElementById('tutor-recommendations-section');

  if (!inSetupPhase || !g.tutorController || !g.tutorController.getSetupTemplates) {
    if (tutorSection) tutorSection.classList.add('hidden');
    return;
  }

  if (tutorSection) tutorSection.classList.remove('hidden');

  if (!toggleBtn.dataset.initialized) {
    toggleBtn.addEventListener('click', () => {
      const isHidden = container.classList.contains('hidden');
      container.classList.toggle('hidden');
      toggleBtn.textContent = isHidden ? t('analysis.hideAiHints') : t('analysis.showAiHints');
    });
    toggleBtn.dataset.initialized = 'true';
  }

  if (container.children.length === 0 || container.dataset.points !== String(g.initialPoints)) {
    const templates = g.tutorController.getSetupTemplates();
    container.innerHTML = '';
    container.dataset.points = String(g.initialPoints);

    (templates as SetupTemplate[]).forEach((template: SetupTemplate) => {
      const card = document.createElement('div');
      card.className = 'setup-template-card';
      if (template.isRecommended) card.classList.add('recommended');

      const color = g.phase === PHASES.SETUP_WHITE_PIECES ? 'white' : 'black';
      const svgs =
        ((window as unknown as Record<string, unknown>).PIECE_SVGS as Record<
          string,
          Record<string, string>
        >) || {};

      const piecesPreview = template.pieces
        .map((pieceType: string) => {
          if (svgs[color] && svgs[color][pieceType]) {
            return `<span class="template-piece-icon">${svgs[color][pieceType]}</span>`;
          } else {
            const symbols: Record<string, string> = {
              p: '♟',
              n: '♞',
              b: '♝',
              r: '♜',
              q: '♛',
              k: '♚',
              a: '🏰',
              c: '⚖️',
              e: '👼',
            };
            return `<span class="template-piece-icon">${symbols[pieceType] || pieceType}</span>`;
          }
        })
        .join('');

      card.innerHTML = `
        ${
          template.isRecommended
            ? `<div class="recommended-badge">${t('tutor.recommendedBadge')}</div>`
            : ''
        }
        <div class="template-name">${template.name}</div>
        <div class="template-description">${template.description}</div>
        <div class="template-pieces">
          <span>${t('tutor.contains')}</span>
          ${piecesPreview}
        </div>
      `;

      card.addEventListener('click', () => {
        g.tutorController!.applySetupTemplate(template.id);
        updateShopUI(game);
        // Wieder einklappen, damit Figuren und „Fertig“ sichtbar sind.
        container.classList.add('hidden');
        toggleBtn.textContent = t('analysis.showAiHints');
      });
      container.appendChild(card);
    });
  }
}

/** Fenster für Vorlagen und Tipps; der Titel gilt immer für den aktuellen Inhalt. */
function openTutorOverlay(title: string, icon = ''): HTMLElement {
  let overlay = document.getElementById('tutor-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'tutor-overlay';
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
      <div class="modal-content tutor-dialog">
        <div class="menu-header">
          <h2></h2>
          <button id="close-tutor-btn" class="close-icon-btn">×</button>
        </div>
        <div id="tutor-hints-body"></div>
      </div>`;
    document.body.appendChild(overlay);
    const created = overlay;
    overlay
      .querySelector('#close-tutor-btn')!
      .addEventListener('click', () => created.classList.add('hidden'));
  }
  overlay.setAttribute('aria-label', title);
  const heading = overlay.querySelector('h2');
  if (heading) heading.textContent = icon + title;
  return overlay;
}

const HINT_CATEGORIES = [
  'brilliant',
  'best',
  'excellent',
  'good',
  'inaccuracy',
  'mistake',
  'blunder',
];

/** Ein Tipp: Zug, Güte und höchstens zwei Gründe, jeder nur einmal. */
function hintButton(
  { move, notation, analysis, tacticsHighlight }: TutorHint,
  rank: number,
  play: (_move: NonNullable<TutorHint['move']>) => void
): HTMLElement {
  const known = HINT_CATEGORIES.includes(analysis.category);
  const reasons = [
    ...new Set([
      ...(tacticsHighlight || []),
      ...(analysis.tacticalExplanations || []),
      ...(analysis.strategicExplanations || []),
    ]),
  ].slice(0, 2);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tutor-hint-item';
  const line = (className: string, text: string): HTMLElement => {
    const span = document.createElement('span');
    span.className = className;
    span.textContent = text;
    return span;
  };
  button.append(
    line('tutor-hint-move', `${rank}. ${notation}`),
    line(
      `tutor-hint-badge ${known ? analysis.category : ''}`,
      t(`tutor.shortLabel.${known ? analysis.category : 'normal'}` as Parameters<typeof t>[0])
    ),
    ...reasons.map(reason => line('tutor-hint-reason', reason))
  );
  button.addEventListener('click', () => play(move!));
  return button;
}

function hintNote(): HTMLElement {
  const note = document.createElement('p');
  note.className = 'tutor-hint-note';
  note.textContent = t('tutor.hintClickPlays');
  return note;
}

/**
 * Zeigt Tutor-Vorschläge an.
 * @param game - Die Game-Instanz
 * @param providedHints - Optional bereits berechnete Hints
 */
export async function showTutorSuggestions(
  game: Game,
  providedHints: TutorHint[] | null = null
): Promise<void> {
  // Der Debounce-Timer aus `TutorController` ueberlebt den Test-Aufbau: ist
  // jsdom bereits abgerissen, ist `document` weg und der Aufruf wuerde als
  // Unhandled Rejection den vitest-Lauf rot machen — alle Tests grün, aber
  // `Errors 1 error`. Gleiches Muster wie in `MoveAnalyzer`.
  if (typeof document === 'undefined') return;
  const g = game as GameWithExtensions;

  const currentPhase = String(g.phase || '');
  const inSetup = currentPhase.startsWith('SETUP');

  if (
    !g.tutorController ||
    (inSetup ? !g.tutorController.getSetupTemplates : !g.tutorController.getTutorHints)
  ) {
    showToast(t('toast.tutorUnavailable'), 'error');
    return;
  }

  if (inSetup) {
    const templates = g.tutorController.getSetupTemplates();
    const overlay = openTutorOverlay(t('tutor.setupTemplatesTitle'), '🏗️ ');

    const body = document.getElementById('tutor-hints-body');
    if (body) {
      body.innerHTML = '';
      body.className = 'templates-overlay-grid';

      const isWhite = currentPhase.includes('WHITE');
      const color = isWhite ? 'white' : 'black';
      const svgs =
        ((window as unknown as Record<string, unknown>).PIECE_SVGS as Record<
          string,
          Record<string, string>
        >) || {};

      (templates as SetupTemplate[]).forEach((template: SetupTemplate) => {
        const div = document.createElement('div');
        div.className = 'setup-template-card' + (template.isRecommended ? ' recommended' : '');

        const piecesPreview = template.pieces
          .map((p: string) => {
            if (svgs[color] && svgs[color][p])
              return `<span class="template-piece-icon">${svgs[color][p]}</span>`;
            return p;
          })
          .join('');

        div.innerHTML = `
            ${template.isRecommended ? `<div class="recommended-badge">${t('tutor.aiTipBadge')}</div>` : ''}
            <div class="template-name">${template.name}</div>
            <div class="template-description" style="font-size: 0.85rem; color: #cbd5e1;">${template.description}</div>
            <div style="margin-top: 10px; display: flex; gap: 4px;">${piecesPreview}</div>
          `;
        div.addEventListener('click', () => {
          // Kein natives `confirm()`: die App hat ein eigenes Modal, und
          // `#generic-modal` ist E2E-klickbar, ein OS-Dialog nicht.
          showModal(t('tutor.applySetupTitle', { name: template.name }), '', [
            {
              text: t('tutor.applySetup'),
              class: 'btn-primary',
              callback: () => {
                g.tutorController!.applySetupTemplate(template.id);
                overlay.classList.add('hidden');
                updateShopUI(game);
              },
            },
            { text: t('tutor.cancel'), class: 'btn-secondary' },
          ]);
        });
        body.appendChild(div);
      });
    }
    overlay.classList.remove('hidden');
  } else {
    const hints = providedHints || (await g.tutorController.getTutorHints());
    if (!hints || hints.length === 0) {
      showToast(t('toast.tutorNoHints'), 'info');
      return;
    }

    const overlay = openTutorOverlay(t('tutor.hintsTitle'));
    const play = (move: NonNullable<TutorHint['move']>): void => {
      overlay.classList.add('hidden');
      g.executeMove(move.from, move.to);
    };

    const body = document.getElementById('tutor-hints-body');
    if (body) {
      body.className = 'tutor-hints';
      body.replaceChildren(
        ...(hints as TutorHint[])
          .filter(hint => hint.move)
          .map((hint, i) => hintButton(hint, i + 1, play)),
        hintNote()
      );
    }
    overlay.classList.remove('hidden');
  }
}
