import { beforeEach, describe, expect, test, vi } from 'vitest';
import { AIController } from '../js/aiController.js';
import { Game } from '../js/gameEngine.js';
import { SetupModeStrategy } from '../js/modes/strategies/SetupMode.js';
import { ShopManager } from '../js/shop/ShopManager.js';
import * as UI from '../js/ui.js';

vi.mock('../js/ui.js', () => ({
  updateShopUI: vi.fn(),
  renderBoard: vi.fn(),
  showModal: vi.fn(),
  closeModal: vi.fn(),
  showToast: vi.fn(),
  updateStatus: vi.fn(),
}));

type Placed = { r: number; c: number; type: string };

function setupGame(mode: 'setup' | 'cross', white: Placed[], black: Placed[]) {
  const game = new Game(0, mode as any) as any;
  game.board = game.board.map((row: unknown[]) => row.map(() => null));
  game.blackCorridor = 3;
  for (const p of white) game.board[p.r][p.c] = { type: p.type, color: 'white', hasMoved: false };
  for (const p of black) game.board[p.r][p.c] = { type: p.type, color: 'black', hasMoved: false };
  game.points = 0;
  game.gameController = { finishSetupPhase: vi.fn(), placeShopPiece: vi.fn() };
  return game;
}

const black = (game: any) =>
  game.board
    .flatMap((row: any[], r: number) => row.map((p, c) => ({ p, r, c })))
    .filter((x: any) => x.p?.color === 'black');

describe('König steht beim Start nicht im Schach', () => {
  beforeEach(() => vi.clearAllMocks());

  test.each(['setup', 'cross'] as const)('%s: eine Figur stellt sich in die Linie', mode => {
    const game = setupGame(
      mode,
      [
        { r: 7, c: 3, type: 'k' },
        { r: 6, c: 4, type: 'q' },
      ],
      [
        { r: 1, c: 4, type: 'k' },
        { r: 2, c: 3, type: 'p' },
        { r: 0, c: 4, type: 'r' },
      ]
    );
    expect(game.isInCheck('black')).toBe(true);

    new AIController(game).aiSetupPieces();

    expect(game.isInCheck('black')).toBe(false);
    expect(game.board[1][4]?.type).toBe('k');
    expect(
      black(game)
        .map((x: any) => x.p.type)
        .sort()
    ).toEqual(['k', 'p', 'r']);
    expect(black(game).some((x: any) => x.p.type === 'p' && x.r === 0)).toBe(false);
    expect(game.gameController.finishSetupPhase).toHaveBeenCalledTimes(1);
  });

  test('ohne Schach bleibt die Aufstellung, wie sie ist', () => {
    const game = setupGame(
      'setup',
      [{ r: 7, c: 4, type: 'k' }],
      [
        { r: 1, c: 4, type: 'k' },
        { r: 0, c: 3, type: 'r' },
      ]
    );
    const before = JSON.stringify(game.board);
    new AIController(game).aiSetupPieces();
    expect(JSON.stringify(game.board)).toBe(before);
  });

  test('8×8 Upgrade: Nachtreiter mit sofortigem Schach ist gesperrt, sonst erlaubt', () => {
    const game = new Game(15, 'upgrade8x8' as any) as any;
    const shop = new ShopManager(game);
    const button = (c: number) => {
      vi.mocked(UI.showModal).mockClear();
      shop.showUpgradeOptions(6, c);
      const div = document.createElement('div');
      div.innerHTML = vi.mocked(UI.showModal).mock.calls[0][1] as string;
      return div.querySelector<HTMLButtonElement>('[data-symbol="j"]')!;
    };
    expect(button(1).disabled).toBe(true);
    expect(button(1).textContent).toContain('Sofort Schach');
    expect(button(7).disabled).toBe(true);
    expect(button(3).disabled).toBe(false);
    expect(game.board[6][1].type).toBe('p');
  });

  test('8×8 Upgrade: auch der Computer startet nicht mit Schach', () => {
    for (let i = 0; i < 200; i++) {
      const game = new Game(4, 'upgrade8x8' as any) as any;
      new ShopManager(game).aiPerformUpgrades();
      expect(game.isInCheck('white')).toBe(false);
    }
  });

  test('Kampagne: Start ist gesperrt, solange der gegnerische König im Schach steht', () => {
    const game = setupGame(
      'setup',
      [
        { r: 7, c: 4, type: 'k' },
        { r: 6, c: 3, type: 'n' },
      ],
      [{ r: 4, c: 4, type: 'k' }]
    );
    Object.assign(game, { campaignMode: true, phase: 'SETUP_WHITE_PIECES', log: vi.fn() });
    const strategy = new SetupModeStrategy();
    const controller = { updateShopUI: vi.fn() } as any;

    strategy.onPhaseEnd(game, controller);
    expect(game.phase).toBe('SETUP_WHITE_PIECES');
    expect(UI.showToast).toHaveBeenCalledTimes(1);

    game.board[8][3] = game.board[6][3];
    game.board[6][3] = null;
    strategy.onPhaseEnd(game, controller);
    expect(game.phase).toBe('SETUP_WHITE_UPGRADES');
  });
});
