import { describe, expect, test } from 'vitest';
import { withHalo } from '../js/assets/pieces/halo.js';
import { PIECE_SETS } from '../js/assets/pieces/index.js';

describe('withHalo', () => {
  test('legt die Kontur einfarbig hinter die Originalform', () => {
    const shape = '<circle r="8" fill="none" stroke="#000" stroke-width="2"/>';
    const { p } = withHalo({ p: `<svg viewBox="0 0 45 45">${shape}</svg>` }, '#fff');
    expect(p.startsWith('<svg viewBox="0 0 45 45"><g fill="#fff" stroke="#fff"')).toBe(true);
    expect(p.endsWith(`</g>${shape}</svg>`)).toBe(true);
    expect(p.slice(0, p.indexOf('</g>'))).not.toContain('#000');
  });

  test.each(['minimalist', 'wood'])('%s: alle schwarzen Figuren sind gültiges SVG', skin => {
    const pieces = Object.values(PIECE_SETS[skin].black);
    expect(pieces).toHaveLength(10);
    for (const svg of pieces) {
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      expect(doc.querySelector('parsererror')).toBeNull();
      expect(doc.querySelectorAll('svg > g').length).toBeGreaterThan(0);
    }
  });
});
