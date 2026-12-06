/**
 * UIEffects.startFloatingPieces laeuft bei jedem Spielstart aus App.init —
 * spawnete aber nie eine Figur: Das Gate hing an `#points-selection-overlay`,
 * einer ID, die weder im Markup steht noch je erzeugt wird (die
 * Punkte-Auswahl laeuft seit langem ueber die Karten mit `data-init-mode`
 * bzw. `#generic-modal`). Damit war der fuer das Hauptmenue gedachte
 * Hintergrund-Effekt in Produktion still tot; Tests, die das Overlay im
 * Mock-DOM erfanden, hielten ihn gruen.
 */
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { UIEffects } from '../../js/ui/ui_effects.js';

describe('UIEffects.startFloatingPieces', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(() => {
    document.querySelectorAll('.floating-bg-piece').forEach(p => p.remove());
  });

  it('spawnt Figuren auch ohne #points-selection-overlay im DOM', () => {
    // Kein Overlay-Element im DOM — genau der Produktionszustand.
    expect(document.getElementById('points-selection-overlay')).toBeNull();

    new UIEffects().startFloatingPieces();

    const pieces = document.querySelectorAll('.floating-bg-piece');
    expect(pieces).toHaveLength(15);
    // Dekorativ: aria-hidden, sonst Axe-`region`-Verstoss (Body-Kinder ohne Landmarke).
    expect(pieces[0].getAttribute('aria-hidden')).toBe('true');
  });

  it('stackt bei erneutem Aufruf nicht (bestehende Figuren werden ersetzt)', () => {
    const effects = new UIEffects();
    effects.startFloatingPieces();
    effects.startFloatingPieces();

    expect(document.querySelectorAll('.floating-bg-piece')).toHaveLength(15);
  });
});
