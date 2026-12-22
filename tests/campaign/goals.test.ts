import { afterEach, describe, expect, test } from 'vitest';
import { CAMPAIGN_LEVELS } from '../../js/campaign/campaignData.js';
import { goalListHtml, goalMet, goalText, starsFor } from '../../js/campaign/goals.js';
import { setLocale } from '../../js/i18n.js';

const level = (id: string) => CAMPAIGN_LEVELS.find(l => l.id === id)!;
const list = (html: string) => {
  const el = document.createElement('div');
  el.innerHTML = html;
  return el;
};

describe('Sterne-Ziele', () => {
  afterEach(() => setLocale('de'));

  test('bei einer Umwandlung zählt nur die genannte Figur', () => {
    const angel = level('boss_1').goals[3];
    expect(angel).toMatchObject({ type: 'promotion', piece: 'e' });
    expect(goalMet(angel, { promotedTo: ['q'] })).toBe(false);
    expect(goalMet(angel, { promotedTo: ['q', 'e'] })).toBe(true);
    expect(goalMet(angel, {})).toBe(false);
  });

  test('Material zählt ab dem Grenzwert, unbekannte Ziele nie', () => {
    expect(goalMet({ type: 'material', value: 5 }, { materialDiff: 5 })).toBe(true);
    expect(goalMet({ type: 'material', value: 5 }, { materialDiff: 3 })).toBe(false);
    expect(goalMet({ type: 'unknown', value: 10 } as never, { moves: 5 })).toBe(false);
  });

  test('jedes Umwandlungsziel nennt eine Figur', () => {
    const goals = CAMPAIGN_LEVELS.flatMap(l => Object.values(l.goals));
    const promotions = goals.filter(g => g.type === 'promotion');
    expect(promotions).toHaveLength(4);
    for (const g of promotions) expect(g.piece).toBeTruthy();
  });

  test('der 3. Stern zählt nur zusammen mit dem 2.', () => {
    const goals = { 2: { type: 'moves', value: 20 }, 3: { type: 'material', value: 4 } } as const;
    expect(starsFor({ goals }, { moves: 21, materialDiff: 9 })).toBe(1);
    expect(starsFor({ goals }, { moves: 20, materialDiff: 3 })).toBe(2);
    expect(starsFor({ goals }, { moves: 20, materialDiff: 4 })).toBe(3);
  });

  test.each(['de', 'en'] as const)('jedes Level zeigt drei Ziele mit Text (%s)', locale => {
    setLocale(locale);
    for (const l of CAMPAIGN_LEVELS) {
      const el = list(goalListHtml(l));
      expect(el.querySelectorAll('li'), l.id).toHaveLength(3);
      expect(el.querySelector('.goal-state')).toBeNull();
      expect(el.textContent).not.toMatch(/[{}]|undefined|campaign\.|piece\./);
    }
  });

  test('die Texte sagen genau, was gezählt wird', () => {
    expect(goalText({ type: 'moves', value: 28 })).toBe('In höchstens 28 Zügen');
    expect(goalText({ type: 'moves', value: 1 })).toBe('In einem Zug');
    expect(goalText({ type: 'promotion', value: 1, piece: 'e' })).toBe('Ein Bauer wird Engel');
  });

  test('ein Remis bringt nur den ersten Stern', () => {
    const chapter = level('archbishop_gabel');
    const stats = { moves: 1, materialDiff: 99, draw: true };
    expect(starsFor(chapter, stats)).toBe(1);
    const el = list(goalListHtml(chapter, stats));
    expect(el.querySelector('li')?.textContent).toContain('Matt oder Remis');
    expect([...el.querySelectorAll('.goal-state')].map(s => s.textContent)).toEqual([
      '✓',
      '✗',
      '✗',
    ]);
    expect(el.querySelector('.goal-note')?.textContent).toContain('mattsetzen');
    expect(list(goalListHtml(level('endgame_rook'))).textContent).not.toContain('Remis');
  });

  test('nach dem Sieg steht dabei, was geschafft ist und was fehlt', () => {
    const el = list(goalListHtml(level('boss_1'), { moves: 999, promotedTo: ['e'] }));
    expect([...el.querySelectorAll('.goal-state')].map(s => s.textContent)).toEqual([
      '✓',
      '✗',
      '✓',
    ]);
    expect(el.querySelector('.goal-note')?.textContent).toContain('3. Stern');
  });
});
