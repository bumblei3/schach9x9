import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { AI_PIECE_VALUES, PIECE_VALUES, SHOP_PIECES } from '../js/config.js';
import { EVAL_VALUES } from '../js/evaluate.js';
import { PIECE_TYPE_CODE } from '../js/pieceCodes.js';
import { getSetupTemplates } from '../js/tutor/HintGenerator.js';
import { Tutorial } from '../js/tutorial.js';
import { t, type I18nKey } from '../js/i18n.js';

/** Die Preise stehen an mehreren Stellen. Sie müssen überall gleich sein. */
describe('Figurenpreise', () => {
  const shop = Object.fromEntries(
    Object.values(SHOP_PIECES).map(piece => [piece.symbol, piece.points])
  );

  test('Shop und Figurenwerte stimmen überein', () => {
    for (const [symbol, points] of Object.entries(shop)) {
      expect(PIECE_VALUES[symbol], symbol).toBe(points);
    }
  });

  test('die Karten in index.html zeigen den Preis und sind danach sortiert', () => {
    const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
    const cards = [...page.querySelectorAll<HTMLElement>('.shop-item[data-piece]')];
    expect(cards).toHaveLength(Object.keys(shop).length);
    for (const card of cards) {
      const price = String(shop[card.dataset.piece!]);
      expect(card.dataset.cost, card.dataset.piece).toBe(price);
      expect(card.querySelector('.shop-cost')!.textContent).toBe(price);
    }
    const costs = cards.map(card => Number(card.dataset.cost));
    expect(costs).toEqual([...costs].sort((a, b) => a - b));
  });

  test.each([12, 15, 18, 20, 25, 30, 50])('Vorlagen für %i Punkte gehen genau auf', points => {
    for (const template of getSetupTemplates({ initialPoints: points } as any)) {
      expect(template.cost, template.id).toBe(points);
      expect(template.pieces.length, template.id).toBeLessThanOrEqual(8);
    }
  });

  test('die Engine kennt den Wert jeder Figur, auch des Nachtreiters', () => {
    for (const [symbol, code] of Object.entries(PIECE_TYPE_CODE)) {
      expect(EVAL_VALUES[code], symbol).toBe(AI_PIECE_VALUES[symbol]);
    }
  });

  test('das Tutorial nennt dieselben Preise wie der Shop', () => {
    const doc = new DOMParser().parseFromString(
      Tutorial.prototype.createShopDemo.call({}),
      'text/html'
    );
    const rows = [...doc.querySelectorAll('tr')].slice(1);
    expect(rows).toHaveLength(8);
    for (const row of rows) {
      const [name, cost] = row.querySelectorAll('td');
      const symbol = Object.keys(shop).find(s =>
        name.textContent!.includes(t(`piece.${s}` as I18nKey))
      )!;
      expect(symbol, name.textContent!).toBeDefined();
      expect(cost.textContent, symbol).toBe(String(shop[symbol]));
    }
    const upgrade = Tutorial.prototype.createUpgradeDemo.call({});
    for (const symbol of ['r', 'c', 'n', 'j']) {
      expect(upgrade, symbol).toContain(`${t(`piece.${symbol}` as I18nKey)} (${shop[symbol]})`);
    }
  });
});
