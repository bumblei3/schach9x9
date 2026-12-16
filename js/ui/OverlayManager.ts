/**
 * Modul zur Verwaltung von Overlays, Modals und Toasts.
 * @module OverlayManager
 */
import { logAction } from '../utils/actionLog.js';
import { renderBoard } from './BoardRenderer.js';
import { soundManager } from '../sounds.js';
import { notificationUI } from './NotificationUI.js';
import type { Player, Piece } from '../types/core.js';
import type { GameLike, MoveRecord, Puzzle, ModalAction } from '../types/core.js';
import { t } from '../i18n.js';
import { puzzleTitle, puzzleDescription, puzzleDifficultyText } from '../puzzleManager.js';
import { afterDom } from '../domTimer.js';

/**
 * Zeigt ein modales Dialogfenster an.
 * @param {string} title - Der Titel des Modals
 * @param {string} message - Die Nachricht
 * @param {Array<{text: string, class?: string, callback?: Function}>} actions - Buttons
 */
let _prevFocus: HTMLElement | null = null;

export function showModal(
  title: string,
  message: string,
  actions: Array<{ text: string; class?: string; callback?: () => void }> = []
): void {
  const modal = document.getElementById('generic-modal');
  const titleEl = document.getElementById('modal-title');
  const messageEl = document.getElementById('modal-message');
  const actionsEl = document.getElementById('modal-actions');

  if (!modal || !titleEl || !messageEl || !actionsEl) {
    console.log('[OverlayManager] Missing elements:', {
      modal: !!modal,
      titleEl: !!titleEl,
      messageEl: !!messageEl,
      actionsEl: !!actionsEl,
    });
    return;
  }
  console.log('[OverlayManager] Showing modal:', title);
  logAction('dialog', title);

  titleEl.textContent = title;
  messageEl.innerHTML = message;
  actionsEl.innerHTML = '';

  actions.forEach(action => {
    const btn = document.createElement('button');
    btn.textContent = action.text;
    btn.className = action.class || 'btn-secondary';
    btn.onclick = () => {
      if (action.callback) action.callback();
      closeModal();
    };
    actionsEl.appendChild(btn);
  });

  _prevFocus = (document.activeElement as HTMLElement) || null;
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
  const firstBtn = actionsEl.querySelector('button') as HTMLButtonElement | null;
  if (firstBtn) firstBtn.focus();
  console.log('[OverlayManager] Modal visibility set to flex');
}

/**
 * Schließt das aktive Modal.
 */
export function closeModal(): void {
  const modal = document.getElementById('generic-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.style.display = 'none';
    if (_prevFocus && typeof _prevFocus.focus === 'function') _prevFocus.focus();
    _prevFocus = null;
    console.log('[OverlayManager] Modal closed');
  }
}

/**
 * Zeigt das Overlay für die Bauernbeförderung an.
 * Nutzt ein 4-Spalten Grid mit empfohlenen Figuren, Sound und Keyboard-Support.
 */
export function showPromotionUI(
  game: GameLike,
  r: number,
  c: number,
  color: Player,
  moveRecord: MoveRecord,
  callback?: () => void
): void {
  const overlay = document.getElementById('promotion-overlay');
  const optionsContainer = document.getElementById('promotion-options');
  if (!overlay || !optionsContainer) {
    console.error('[OverlayManager] Error: Promotion overlay or options container not found!');
    return;
  }

  optionsContainer.innerHTML = '';
  optionsContainer.className = 'promotion-grid';

  // Sort by value descending, mark top 2 as recommended
  // Figurenname ueber die zentrale piece.*-Map, nicht lokal hart kodiert.
  const allOptions = [
    { type: 'q', key: 'piece.q' as const, cost: 9 },
    { type: 'e', key: 'piece.e' as const, cost: 14 },
    { type: 'c', key: 'piece.c' as const, cost: 8 },
    { type: 'a', key: 'piece.a' as const, cost: 7 },
    { type: 'r', key: 'piece.r' as const, cost: 5 },
    { type: 'b', key: 'piece.b' as const, cost: 3 },
    { type: 'n', key: 'piece.n' as const, cost: 3 },
  ].sort((a, b) => b.cost - a.cost);
  // Normales Schach kennt keine Feenfiguren. Im 8×8 mit Upgrades bleiben sie.
  const options =
    game.mode === 'standard8x8'
      ? allOptions.filter(opt => ['q', 'r', 'b', 'n'].includes(opt.type))
      : allOptions;

  const recommended = new Set([options[0].type, options[1].type]);

  const selectPiece = (opt: (typeof options)[0]) => {
    const piece = game.board[r][c];
    if (piece) {
      piece.type = opt.type as Piece['type'];
      if (moveRecord) moveRecord.specialMove = { type: 'promotion', promotedTo: opt.type };
      if (game.log) {
        game.log(
          t('promotion.log', {
            color: t(color === 'white' ? 'piece.colorWhite' : 'piece.colorBlack'),
            name: t(opt.key),
          })
        );
      }
      soundManager.playPromotion();
      overlay.classList.add('hidden');
      renderBoard(game);
      if (callback) callback();
    }
  };

  try {
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'promotion-option';
      btn.dataset.piece = opt.type;

      if (recommended.has(opt.type)) {
        btn.classList.add('recommended');
      }

      const svgs = window.PIECE_SVGS as Record<string, Record<string, string>> | undefined;
      if (!svgs || !svgs[color] || !svgs[color][opt.type]) {
        console.error(`[OverlayManager] Missing SVG for ${color} ${opt.type}`);
      }

      btn.innerHTML = `
        ${recommended.has(opt.type) ? '<div class="promo-badge" aria-hidden="true">★</div>' : ''}
        <div class="piece-svg">${svgs ? svgs[color][opt.type] : '?'}</div>
        <div class="piece-name">${t(opt.key)}</div>
        <div class="piece-cost">${opt.cost} ${t('promotion.points')}</div>
      `;

      btn.onclick = () => selectPiece(opt);

      optionsContainer.appendChild(btn);
    });
    overlay.classList.remove('hidden');
    overlay.classList.add('show');

    // Focus first recommended option
    const firstRec = optionsContainer.querySelector('.promotion-option.recommended') as HTMLElement;
    if (firstRec) firstRec.focus();
  } catch (e) {
    console.error('[OverlayManager] Error showing promotion UI:', e);
  }
}

/**
 * Zeigt das Overlay für Puzzles an.
 */
export function showPuzzleOverlay(puzzle: Puzzle): void {
  const overlay = document.getElementById('puzzle-overlay');
  if (!overlay) return;
  const titleEl = document.getElementById('puzzle-title');
  const descEl = document.getElementById('puzzle-description');
  if (titleEl) titleEl.textContent = puzzleTitle(puzzle);
  if (descEl) descEl.textContent = puzzleDescription(puzzle);

  const diffEl = document.getElementById('puzzle-difficulty');
  if (diffEl) {
    diffEl.textContent = t('puzzle.difficultyLabel', { difficulty: puzzleDifficultyText(puzzle.difficulty) });
  }

  const statusEl = document.getElementById('puzzle-status');
  if (statusEl) {
    statusEl.textContent = t('board.whiteToMove');
    statusEl.className = 'puzzle-status';
  }

  const nextBtn = document.getElementById('puzzle-next-btn');
  const exitBtn = document.getElementById('puzzle-exit-btn');
  if (nextBtn) nextBtn.classList.add('hidden');
  if (exitBtn) exitBtn.classList.remove('hidden');

  overlay.classList.remove('hidden');
}

/**
 * Verbirgt das Puzzle-Overlay.
 */
export function hidePuzzleOverlay(): void {
  const overlay = document.getElementById('puzzle-overlay');
  if (overlay) overlay.classList.add('hidden');
}

/**
 * Aktualisiert den Status im Puzzle-Overlay.
 */
export function updatePuzzleStatus(status: string, message: string, showNext = true): void {
  const statusEl = document.getElementById('puzzle-status');
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = `puzzle-status ${status}`;
  if (status === 'success') {
    const nextBtn = document.getElementById('puzzle-next-btn');
    if (nextBtn) nextBtn.classList.toggle('hidden', !showNext);
  }
}

/**
 * Zeigt eine Toast-Nachricht an.
 * Delegates to the shared NotificationUI so all toasts share one
 * XSS-safe, accessible, stacked implementation (see NotificationUI.show).
 */
export function showToast(message: string, type: string = 'neutral'): void {
  // Map the legacy 'neutral' (and any unknown) type to 'info'.
  const mapped: 'success' | 'error' | 'warning' | 'info' =
    type === 'success' || type === 'error' || type === 'warning' ? type : 'info';
  notificationUI.show(message, mapped);
}

/**
 * Zeigt einen speziellen Sieg-Bildschirm für die Kampagne.
 * @param {string} title - Level Titel
 * @param {number} stars - Anzahl der verdienten Sterne (1-3)
 * @param {ModalAction[]} actions - Button-Aktionen
 */
export async function showCampaignVictoryModal(
  title: string,
  stars: number,
  actions: ModalAction[] = [],
  analysis?: { accuracy: number; advice: string }
): Promise<void> {
  let analysisHtml = '';
  if (analysis) {
    analysisHtml = `
            <div class="analysis-summary" style="background: rgba(255, 255, 255, 0.05); padding: 1rem; border-radius: 8px; margin-top: 1rem; border-left: 4px solid gold;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
                    <span style="color: var(--text-muted);">${t('campaign.accuracy')}</span>
                    <span style="color: gold; font-weight: bold;">${analysis.accuracy}%</span>
                </div>
                <p style="margin: 0; font-style: italic; color: var(--text-muted); font-size: 0.9rem;">"${analysis.advice}"</p>
            </div>
        `;
  }

  const content = `
        <div class="campaign-victory-content" style="text-align: center;">
            <p style="font-size: 1.2rem; color: var(--text-muted); margin-bottom: 0.5rem;">${t('campaign.missionComplete')}</p>
            <h2 style="color: gold; margin-bottom: 1rem; text-shadow: 0 0 15px rgba(255, 215, 0, 0.3);">${title}</h2>
            
            <div class="victory-stars-container">
                <!-- Stars will be animated here by UIEffects -->
                <div class="victory-star-anim empty">☆</div>
                <div class="victory-star-anim empty">☆</div>
                <div class="victory-star-anim empty">☆</div>
            </div>
 
            <div style="background: rgba(255, 255, 255, 0.05); padding: 1rem; border-radius: 8px; margin-top: 1rem;">
                <p style="margin: 0; color: var(--accent-success);">${t('campaign.excellentPerformance')}</p>
            </div>

            ${analysisHtml}
        </div>
    `;

  showModal(t('campaign.victoryTitle'), content, actions);

  // Trigger star animation after a short delay to let modal open
  afterDom(async () => {
    const { UIEffects } = await import('./ui_effects.js');
    const effects = new UIEffects();
    effects.animateStars(stars);
  }, 100);
}
