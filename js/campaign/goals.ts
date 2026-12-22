import { t, type I18nKey } from '../i18n.js';
import type { CampaignGoal, Level } from './types.js';

/** Was am Ende einer Mission für die Sterne zählt. */
export interface GoalStats {
  moves?: number;
  materialDiff?: number;
  /** Figuren, in die der Spieler Bauern umgewandelt hat. */
  promotedTo?: string[];
  /** Remis statt Matt: bringt höchstens den ersten Stern. */
  draw?: boolean;
}

export function goalMet(goal: CampaignGoal, stats: GoalStats): boolean {
  if (stats.draw) return false;
  switch (goal.type) {
    case 'moves':
      return (stats.moves ?? 0) <= goal.value;
    case 'material':
      return (stats.materialDiff ?? 0) >= goal.value;
    case 'promotion':
      return (stats.promotedTo ?? []).filter(p => p === goal.piece).length >= goal.value;
    default:
      return false;
  }
}

/** Den 3. Stern gibt es nur zusammen mit dem 2. */
export function starsFor(level: Pick<Level, 'goals'>, stats: GoalStats): number {
  const { 2: second, 3: third } = level.goals ?? {};
  if (!second || !goalMet(second, stats)) return 1;
  return third && goalMet(third, stats) ? 3 : 2;
}

export function goalText(goal: CampaignGoal): string {
  if (goal.type === 'promotion') {
    return t('campaign.goal.promotion', { piece: t(`piece.${goal.piece}` as I18nKey) });
  }
  if (goal.type === 'moves' && goal.value === 1) return t('campaign.goal.oneMove');
  return t(goal.type === 'moves' ? 'campaign.goal.moves' : 'campaign.goal.material', {
    value: goal.value,
  });
}

/** Die drei Sterne-Ziele als Liste. Mit `stats` steht dabei, welche geschafft sind. */
export function goalListHtml(level: Level, stats?: GoalStats): string {
  const row = (stars: number, text: string, met: boolean) => {
    const mark = stats
      ? `<span class="goal-state" role="img" aria-label="${t(met ? 'campaign.goal.met' : 'campaign.goal.missed')}" style="margin-left: auto; font-weight: bold; color: ${met ? 'var(--accent-success)' : 'var(--text-muted)'};">${met ? '✓' : '✗'}</span>`
      : '';
    return `<li data-stars="${stars}" style="display: flex; align-items: center; gap: 10px; text-align: left;">
      <span aria-hidden="true" style="color: gold; min-width: 3.4em;">${'★'.repeat(stars)}</span> <span>${text}</span>${mark}
    </li>`;
  };
  const { type, drawCountsAsWin } = level.winCondition;
  const mate = drawCountsAsWin ? 'checkmateOrDraw' : 'checkmate';
  const win = type === 'checkmate' ? mate : 'defeat';
  const rows = [row(1, t(`campaign.intro.${win}` as I18nKey), true)];
  for (const stars of [2, 3]) {
    const goal = level.goals?.[stars];
    if (goal) rows.push(row(stars, goalText(goal), !!stats && goalMet(goal, stats)));
  }
  const second = level.goals?.[2];
  const third = level.goals?.[3];
  let hint: I18nKey | null = null;
  if (stats?.draw) hint = 'campaign.goal.needsMate';
  else if (stats && second && third && !goalMet(second, stats) && goalMet(third, stats)) {
    hint = 'campaign.goal.needsSecond';
  }
  const note = hint
    ? `<p class="goal-note" style="margin: 0.75rem 0 0; font-size: 0.95rem;">${t(hint)}</p>`
    : '';
  return `<ul class="campaign-goal-list" style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem;">${rows.join('')}</ul>${note}`;
}
