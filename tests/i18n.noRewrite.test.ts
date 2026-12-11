import { afterEach, describe, expect, it } from 'vitest';
import { initI18n, setLocale } from '../js/i18n.js';

/**
 * Die Wörterbücher laden seit 2026-12-11 erst nach dem ersten Paint. Schreibt
 * `initI18n` dann das schon deutsche Markup zurück, ersetzt es Textknoten, und
 * Lighthouse zählt sie als neues LCP-Element (gemessen 2,6 → 5,3 s). Gleicher
 * Text muss deshalb unangetastet bleiben.
 */
describe('i18n schreibt gleichen Text nicht neu', () => {
  afterEach(() => {
    localStorage.clear();
    document.body.innerHTML = '';
  });

  it('lässt Textknoten und Attribute unter de unverändert', () => {
    document.body.innerHTML =
      '<button id="b" data-i18n="action.exportPgn" data-i18n-title="action.exportPgn" title="PGN exportieren">PGN exportieren</button>' +
      '<button id="m" data-i18n="action.exportPgn"><span>📄</span> PGN exportieren</button>';
    const plain = document.getElementById('b')!;
    const mixed = document.getElementById('m')!;
    const plainNode = plain.firstChild;
    const mixedNode = mixed.lastChild;
    const titleAttr = plain.getAttributeNode('title');

    initI18n();

    expect(plain.firstChild).toBe(plainNode);
    expect(mixed.lastChild).toBe(mixedNode);
    expect(plain.getAttributeNode('title')).toBe(titleAttr);
    expect(plain.textContent).toBe('PGN exportieren');
  });

  it('schreibt weiterhin um, wenn sich der Text ändert', () => {
    document.body.innerHTML =
      '<button id="b" data-i18n="action.exportPgn" data-i18n-title="action.exportPgn" title="PGN exportieren">PGN exportieren</button>' +
      '<button id="m" data-i18n="action.exportPgn"><span>📄</span> PGN exportieren</button>';
    setLocale('en');
    expect(document.getElementById('b')!.textContent).toBe('Export PGN');
    expect(document.getElementById('b')!.getAttribute('title')).toBe('Export PGN');
    expect(document.getElementById('m')!.lastChild!.textContent).toBe('Export PGN');
    setLocale('de');
    expect(document.getElementById('b')!.textContent).toBe('PGN exportieren');
  });
});
