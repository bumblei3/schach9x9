// @vitest-environment node
/**
 * Tutor-Meldungen in echten Stellungen. Früher standen in Tipps und Warnfenster
 * Sätze, die auf dem Brett nicht stimmten: Schach durch die eigene Figur hindurch,
 * Fesselungen ohne Fesselung, und jeder Schlagzug galt als vorteilhaft.
 */
import { describe, expect, test } from 'vitest';
import { Game } from '../../js/gameEngine.js';
import { t } from '../../js/i18n.js';
import {
  countDefenders,
  detectTacticalPatterns,
  detectThreatsAfterMove,
} from '../../js/tutor/TacticsDetector.js';

const analyzer: any = { getPieceName: (type: string) => type };
const at = (square: string) => ({
  r: 9 - Number(square[1]),
  c: 'abcdefghi'.indexOf(square[0]),
});

/** `Ra1` = weißer Turm, `ra1` = schwarzer; Buchstaben wie im Code. */
function position(...pieces: string[]): any {
  const game: any = new Game(15, 'classic');
  for (const row of game.board) row.fill(null);
  for (const p of pieces) {
    const { r, c } = at(p.slice(1));
    const color = p[0] === p[0].toUpperCase() ? 'white' : 'black';
    game.board[r][c] = { type: p[0].toLowerCase(), color, hasMoved: true };
  }
  return game;
}
const warnings = (game: any, from: string, to: string) =>
  detectThreatsAfterMove(game, analyzer, { from: at(from), to: at(to) }).map(w => w.warning);
const patterns = (game: any, from: string, to: string) =>
  detectTacticalPatterns(game, analyzer, { from: at(from), to: at(to) });

describe('Warnungen', () => {
  test('Gegner verstellt sich selbst die Linie: kein Schach, aber Abzugsschach droht', () => {
    const list = warnings(position('Ke1', 'Pa2', 're9', 'ne5', 'ki9'), 'a2', 'a3');
    expect(list).not.toContain(t('tactic.kingInCheck'));
    expect(list).toContain(t('tactic.discoveredCheck'));
  });

  test('zwei Figuren dazwischen: gar keine Warnung', () => {
    expect(warnings(position('Ke1', 'Pa2', 're9', 'ne5', 'pe7', 'ki9'), 'a2', 'a3')).toEqual([]);
  });

  test('gefesselt heißt: Ohne die Figur stünde der König im Schach', () => {
    const list = warnings(position('Ke1', 'Ne3', 'Pa2', 're9', 'ki9'), 'a2', 'a3');
    expect(list).toEqual([
      t('tactic.pinnedTo', { piece: 'n', target: t('piece.k') }) + t('tactic.directPinned'),
    ]);
  });

  test('angegriffene Dame ist nicht „an die Dame gefesselt“', () => {
    const list = warnings(position('Ka1', 'Qe3', 'Pb2', 're9', 'ki9'), 'b2', 'b3');
    expect(list).toEqual([t('tactic.hanging', { piece: 'q' })]);
  });

  test('gedeckte Dame gegen Turm: Verlust, aber nicht ungeschützt', () => {
    const list = warnings(position('Ka1', 'Qe3', 'Re1', 'Pb2', 're9', 'ki9'), 'b2', 'b3');
    expect(list).toEqual([t('tactic.losing', { piece: 'q' })]);
  });

  test('Abzugsangriff auf die Dame wird genannt, auf einen Bauern nicht', () => {
    const board = ['Ka1', 'Pb2', 're9', 'ne6', 'ki9'];
    expect(warnings(position(...board, 'Qe3'), 'b2', 'b3')).toEqual([
      t('tactic.discoveredThreat', { piece: 'q' }),
    ]);
    expect(warnings(position(...board, 'Pe3'), 'b2', 'b3')).toEqual([]);
  });
});

describe('Taktik', () => {
  test.each([
    ['Dame schlägt gedeckten Bauern', ['Qe3', 'pe6', 'pd7'], 'e3', 'e6', 'captureRisky'],
    ['Dame schlägt freien Bauern', ['Qe3', 'pe6'], 'e3', 'e6', 'captureGood'],
  ] as const)('%s', (_name, pieces, from, to, key) => {
    const found = patterns(position('Ka1', 'ki9', ...pieces), from, to);
    expect(found.find(p => p.type === 'capture')?.explanation).toBe(
      t(`tactic.${key}`, { piece: 'p' })
    );
  });

  test('Rückzug auf derselben Linie ist kein Abzugsangriff', () => {
    const found = patterns(position('Ka1', 'ki9', 'Re4', 'ne7'), 'e4', 'e2');
    expect(found.map(p => p.type)).not.toContain('discovered');
  });

  test('neue Deckung wird gemeldet, bestehende nicht', () => {
    const board = ['Ka1', 'ki9', 'Nd4', 'rd8'];
    const types = (rook: string, to: string) =>
      patterns(position(...board, rook), rook.slice(1), to).map(p => p.type);
    expect(types('Rg1', 'd1')).toContain('defense');
    expect(types('Rd1', 'd2')).not.toContain('defense');
  });

  test('Verteidiger weg: nur wenn wirklich keiner mehr deckt', () => {
    // Weiß schlägt den Springer d7, der den Turm f8 deckt.
    const board = ['Ka1', 'ki1', 'Rd2', 'nd7', 'rf8', 'Bc5'];
    expect(patterns(position(...board), 'd2', 'd7').map(p => p.type)).toContain('removing_guard');
    expect(patterns(position(...board, 'ea8'), 'd2', 'd7').map(p => p.type)).not.toContain(
      'removing_guard'
    );
  });

  test.each([
    ['e', 'a4'],
    ['e', 'f6'],
    ['j', 'c8'],
    ['j', 'i2'],
    ['a', 'c2'],
    ['c', 'e9'],
  ])('%s auf %s deckt den Bauern e4', (type, square) => {
    const game = position(`${type.toUpperCase()}${square}`, 'Pe4', 'Ki9', 'ka9');
    const { r, c } = at('e4');
    expect(countDefenders(game, r, c, 'white')).toBe(1);
  });
});
