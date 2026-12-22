/**
 * Heatmap UI — renders the move-activity heatmap into #move-heatmap-panel.
 *
 * Uses the pure computeHeatmap() from js/analyze/heatmap.ts. No engine
 * dependency; purely visualizes the played move history so a solo player can
 * see which squares they fought over.
 */
import { computeHeatmap, cellIntensity, BOARD_SIZE } from '../analyze/heatmap.js';
import type { MoveHistoryEntry } from '../gameEngine.js';
import { t } from '../i18n.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];

export class HeatmapUI {
  private grid: HTMLElement | null;
  private hottestLabel: HTMLElement | null;
  private panel: HTMLElement | null;

  constructor() {
    this.grid = document.getElementById('heatmap-grid');
    this.hottestLabel = document.getElementById('heatmap-hottest');
    this.panel = document.getElementById('move-heatmap-panel');
    const closeBtn = document.getElementById('close-heatmap-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.hide());
    }
  }

  show(): void {
    if (this.panel) this.panel.classList.remove('hidden');
  }

  hide(): void {
    if (this.panel) this.panel.classList.add('hidden');
  }

  /**
   * Render the heatmap for a move history, oriented like the main board:
   * row 0 is the top rank, `flipped` turns the board for a player with Black.
   */
  render(history: MoveHistoryEntry[], flipped = false, size = BOARD_SIZE): void {
    if (!this.grid) return;
    const { grid, hottest, maxCount } = computeHeatmap(history);

    this.grid.innerHTML = '';
    this.grid.style.setProperty('--grid-size', String(size));

    for (let r = 0; r < size; r++) {
      const displayR = flipped ? size - 1 - r : r;
      // Reihen-Wrapper wie auf dem Hauptbrett: role="row" + display:contents,
      // damit die gridcells der Grid-Struktur zugeordnet sind (axe aria-required-*).
      const rowEl = document.createElement('div');
      rowEl.setAttribute('role', 'row');
      rowEl.style.display = 'contents';
      this.grid.appendChild(rowEl);
      for (let col = 0; col < size; col++) {
        const c = flipped ? size - 1 - col : col;
        const cell = grid[displayR][c];
        const intensity = cellIntensity(cell, maxCount);
        const el = document.createElement('div');
        el.className = 'heatmap-cell';
        el.style.setProperty('--intensity', intensity.toFixed(3));
        // Fokussierbare gridcell (tabindex=-1 wie die Brett-Zellen) — nur so
        // darf sie ein aria-label tragen; der Text kommt aus der i18n-Map.
        el.setAttribute('role', 'gridcell');
        el.setAttribute('tabindex', '-1');
        el.setAttribute(
          'aria-label',
          t('heatmap.cellTitle', {
            file: FILES[c],
            rank: size - displayR,
            from: cell.from,
            to: cell.to,
          })
        );
        el.title = t('heatmap.cellTitle', {
          file: FILES[c],
          rank: size - displayR,
          from: cell.from,
          to: cell.to,
        });
        rowEl.appendChild(el);
      }
    }

    if (this.hottestLabel) {
      if (hottest && hottest.count > 0) {
        this.hottestLabel.textContent = t('heatmap.hottest', {
          square: `${FILES[hottest.c]}${size - hottest.r}`,
          count: hottest.count,
        });
      } else {
        this.hottestLabel.textContent = t('heatmap.empty');
      }
    }
  }
}

// Singleton accessor (constructed after DOM ready by ui.js)
let instance: HeatmapUI | null = null;
export function getHeatmapUI(): HeatmapUI {
  if (!instance) instance = new HeatmapUI();
  return instance;
}
