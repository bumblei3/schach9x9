/**
 * Status des Tagespuzzles im Menü: „Heute gelöst“ und Siegesserie. Der Platz
 * der Karte steht fest in index.html, hinter Klassisch 9×9.
 */

import { dailyPuzzle } from '../dailyPuzzle.js';

export function syncDailyPuzzleMenu(): void {
  if (typeof document.querySelector !== 'function') return;

  const card = document.querySelector<HTMLElement>('.gamemode-card[data-mode="daily-puzzle"]');
  if (!card) return;

  const solved = dailyPuzzle.isSolvedToday();
  const badge = document.getElementById('daily-puzzle-badge');
  if (badge) badge.style.display = solved ? 'inline-block' : 'none';

  const streakEl = document.getElementById('daily-puzzle-streak');
  if (streakEl) {
    const label = dailyPuzzle.formatStreakLabel();
    streakEl.textContent = label;
    streakEl.style.display = label ? 'inline-block' : 'none';
  }
}
