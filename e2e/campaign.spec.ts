import { test, expect } from '@playwright/test';
import { E2EHelper } from './helpers/E2EHelper.js';

test.describe('Campaign Mode', () => {
  let helper: E2EHelper;

  test.beforeEach(async ({ page }) => {
    helper = new E2EHelper(page);
    await helper.goto();
  });

  test('should open campaign menu and display levels', async ({ page }) => {
    // Click campaign card
    const card = page.locator('.gamemode-card').filter({ hasText: 'Kampagne' });
    await expect(card).toBeVisible();
    await card.click();

    // Verify Campaign Overlay
    const overlay = page.locator('#campaign-overlay');
    await expect(overlay).toBeVisible({ timeout: 5000 });

    // Verify Levels are listed
    const levelCards = page.locator('.campaign-level-card');
    await expect(levelCards).not.toHaveCount(0);

    await expect(page.locator('#campaign-gold-display')).toBeVisible();
    await page.click('#campaign-army-toggle');
    await expect(page.locator('#campaign-army-view')).toBeVisible();
    await expect(page.locator('#campaign-army-view')).toContainText('Deine Armee');
    await expect(page.locator('#campaign-army-view')).toContainText('Erzbischof');
    await expect(page.locator('#campaign-army-view')).toContainText('Kanzler');
    await expect(page.locator('#campaign-army-view')).toContainText('Engel');
    await expect(page.locator('#campaign-army-view')).toContainText('Nachtreiter');
    await page.click('#campaign-army-back');
    await expect(levelCards.first()).toBeVisible();

    await page.click('#campaign-shop-toggle');
    await expect(page.locator('#campaign-shop-view')).toBeVisible();
    await expect(page.locator('#campaign-shop-view')).toContainText('Söldner-Shop');
    await expect(page.locator('#campaign-shop-view')).toContainText(
      'Zeigt zu Beginn der Mission einmal den besten Zug.'
    );
    await expect(page.locator('#campaign-shop-view')).toContainText(
      'Auf den Anwerbe-Kapiteln 4, 6, 12 und 18 startest du mit +10 Budget.'
    );
    await page.click('#campaign-shop-back');
    await expect(levelCards.first()).toBeVisible();
  });

  test('Sterne-Ziele stehen vor dem Start und nach dem Sieg da', async ({ page }) => {
    await page.evaluate(() => (window as any).app.startCampaignLevel('archbishop_fork'));
    const goals = page.locator('#generic-modal .campaign-goal-list li');
    await expect(goals).toHaveCount(3);
    await expect(goals.nth(1)).toContainText('In höchstens');
    await expect(page.locator('.goal-state')).toHaveCount(0);
    await page.getByRole('button', { name: 'Mission starten' }).click();

    // Matt in 1: Erzbischof e6-c7
    for (const [r, c] of [
      [3, 4],
      [2, 2],
    ]) {
      await page.locator(`.cell[data-r="${r}"][data-c="${c}"]`).click();
    }
    await expect(page.locator('.victory-stars-container')).toBeVisible({ timeout: 10000 });
    await expect(goals).toHaveCount(3);
    await expect(page.locator('.goal-state')).toHaveText(['✓', '✓', '✓']);
  });

  test('kein Remisangebot, und ein Patt bringt nur einen Stern', async ({ page }) => {
    await page.evaluate(() => (window as any).app.startCampaignLevel('archbishop_gabel'));
    await page.getByRole('button', { name: 'Mission starten' }).click();
    await expect(page.locator('#draw-offer-btn')).toHaveClass(/\bhidden\b/);

    // Dame h7-b7 setzt den König auf a9 patt
    await page.evaluate(() => {
      const game = (window as any).game;
      for (const row of game.board) row.fill(null);
      game.board[0][0] = { type: 'k', color: 'black', hasMoved: true };
      game.board[8][8] = { type: 'k', color: 'white', hasMoved: true };
      game.board[2][7] = { type: 'q', color: 'white', hasMoved: true };
      return game.executeMove({ r: 2, c: 7 }, { r: 2, c: 1 });
    });
    await expect(page.locator('.victory-stars-container')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.goal-state')).toHaveText(['✓', '✗', '✗']);
    await expect(page.locator('.victory-star-anim:not(.empty)')).toHaveCount(1);
  });

  test('pawn talent tiers ask for level 5 and 7', async ({ page }) => {
    await page.click('#campaign-start-btn');
    await page.click('#campaign-army-toggle');
    await page
      .locator('.army-unit-card')
      .filter({ hasText: 'Infanterie' })
      .locator('.talents-btn')
      .click();
    await expect(page.getByRole('button', { name: 'Marsch (Tier 2, Level 5)' })).toBeVisible();
    const veteran = page.locator('.talent-node[data-id="p_veteran"]');
    await expect(veteran).toBeVisible();
    await veteran.dispatchEvent('click');
    await expect(page.locator('.talent-desc')).toHaveText('Bauern-Schläge geben +5 XP.');
  });

  test('a learned talent is marked on the piece', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'peasant_revolt',
          unlockedLevels: ['peasant_revolt'],
          completedLevels: [],
          unlockedRewards: [],
          gold: 150,
          unlockedPerks: [],
          levelStars: {},
          unlockedTalentIds: ['p_scavenger'],
          championType: null,
        })
      );
    });
    await page.reload();
    // The app wires the menu after the first paint (js/utils/afterFirstPaint.ts).
    await page.waitForFunction(() => document.body.classList.contains('app-ready'));
    await page.click('#campaign-start-btn');
    await page.locator('.campaign-level-card').first().click();
    const marked = page.locator('.cell.piece-talented').first();
    await expect(marked).toBeVisible();
    await expect(marked).toHaveAttribute('data-talents', 'Plünderer');
    await expect(marked).toHaveAttribute('data-color', 'white');
  });

  test('should start the first campaign level "Der Aufstand"', async ({ page }) => {
    // 1. Open Campaign Menu
    await page.click('#campaign-start-btn');

    // 2. Select first level
    const firstLevelBtn = page.locator('.campaign-level-card').first();
    await expect(firstLevelBtn).toBeVisible();
    await firstLevelBtn.click();

    // 3. Verify Game Board loads
    await expect(page.locator('#board')).toBeVisible();

    // 5. Verify Campaign UI elements (Budget/Gold should NOT be visible for fixed setup, but maybe generic UI)
    // Check if opponent name is displayed
    await expect(page.locator('#opponent-name')).toContainText('Bauernführer Hans');
  });

  test('should win a campaign level and receive rewards (XP & Gold)', async ({ page }) => {
    // 1. Go through UI

    // Go through UI
    await page.click('#campaign-start-btn');
    await page.locator('.campaign-level-card').first().click();
    await expect(page.locator('#board')).toBeVisible();

    // 2. Mock a Win State
    await page.waitForFunction(() => (window as any).game !== undefined);

    await page.evaluate(() => {
      const game = (window as any).game;
      if (!game) throw new Error('Game not found');
      const controller = (window as any).gameController;

      // Force conditions for win processing
      game.campaignMode = true;
      game.currentLevelId = 'peasant_revolt';
      game.playerColor = 'white';
      // Mock stats
      game.stats.totalMoves = 10;

      // Trigger win handler directly
      controller.handleGameEnd('win', 'white');
    });

    // 3. Check for Rewards via Toast Notifications (Check immediately as they expire)
    const toast = page.locator('.toast-notification.toast-success');
    await expect(toast.first()).toBeVisible({ timeout: 5000 });

    // 4. Verify Victory Modal (Appears after delay)
    const victoryModal = page.locator('#generic-modal');
    await expect(victoryModal).toBeVisible({ timeout: 15000 }); // Increase timeout for analysis
    await expect(page.locator('#modal-title')).toHaveText('Sieg!');

    // 5. Verify Persistence (Gold increased)
    // We get the stored state
    const gold = await page.evaluate(() => {
      const state = localStorage.getItem('schach_campaign_state');
      if (!state) return 0;
      return JSON.parse(state).gold;
    });

    expect(gold).toBeGreaterThan(0);
  });
});

test.describe('Army talents', () => {
  test('shows a learned talent on the unit card', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'peasant_revolt',
          unlockedLevels: ['peasant_revolt'],
          completedLevels: [],
          unlockedRewards: [],
          gold: 150,
          unlockedPerks: [],
          levelStars: {},
          unlockedTalentIds: ['p_scavenger'],
          championType: null,
        })
      );
    });

    const helper = new E2EHelper(page);
    await helper.goto();
    await page.click('#campaign-start-btn');
    await page.click('#campaign-army-toggle');
    const pawn = page.locator('.army-unit-card').filter({ hasText: 'Infanterie' });
    await expect(pawn.locator('.army-talents')).toHaveText('Plünderer');
  });
});

test.describe('Plünderer', () => {
  test('puts a free pawn on the next hiring chapter', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'boss_1',
          unlockedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge', 'boss_1'],
          completedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge'],
          unlockedRewards: [],
          gold: 150,
          unlockedPerks: [],
          levelStars: {},
          unlockedTalentIds: ['p_scavenger'],
          championType: null,
        })
      );
    });

    const helper = new E2EHelper(page);
    await helper.goto();
    await page.click('#campaign-start-btn');
    await page.locator('.campaign-level-card', { hasText: 'Kapitel 4' }).click();
    await expect(page.locator('.plunderer-note')).toContainText('Extra-Bauern');
    const gifted = page.locator('.cell[data-piece="p"][data-color="white"]');
    await expect(gifted).toHaveCount(1);

    await page
      .locator('#modal-actions')
      .getByRole('button', { name: 'Mission starten', exact: true })
      .click();
    await page.locator('.cell[data-r="7"][data-c="4"]').click();
    await expect(page.locator('.cell[data-r="7"][data-c="4"]')).toHaveAttribute('data-piece', 'k');
    await expect(page.locator('.cell[data-r="7"][data-c="3"]')).toHaveAttribute('data-piece', 'p');
    await expect(page.locator('.cell[data-r="7"][data-c="3"]')).toHaveAttribute(
      'data-color',
      'white'
    );
  });
});

test.describe('Sprungfeder', () => {
  test('puts a free knight on the next hiring chapter', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'boss_1',
          unlockedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge', 'boss_1'],
          completedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge'],
          unlockedRewards: [],
          gold: 150,
          unlockedPerks: [],
          levelStars: {},
          unlockedTalentIds: ['n_sprungfeder'],
          championType: null,
        })
      );
    });

    const helper = new E2EHelper(page);
    await helper.goto();
    await page.click('#campaign-start-btn');
    await page.locator('.campaign-level-card', { hasText: 'Kapitel 4' }).click();
    await expect(page.locator('.sprungfeder-note')).toContainText('Extra-Springer');
    await expect(page.locator('.cell[data-r="8"][data-c="4"]')).toHaveAttribute('data-piece', 'n');
    await expect(page.locator('.cell[data-r="8"][data-c="4"]')).toHaveAttribute(
      'data-color',
      'white'
    );
  });
});

test.describe('Taktiker', () => {
  test('raises the Kapitel 4 purse by 5 before the shop opens', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'boss_1',
          unlockedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge', 'boss_1'],
          completedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge'],
          unlockedRewards: [],
          gold: 150,
          unlockedPerks: [],
          levelStars: {},
          unlockedTalentIds: ['n_taktiker'],
          championType: null,
        })
      );
    });

    const helper = new E2EHelper(page);
    await helper.goto();
    await page.click('#campaign-start-btn');
    const chapter = page.locator('.campaign-level-card', { hasText: 'Kapitel 4' });
    await expect(chapter).toContainText('Budget 35 (30 + 5 Taktiker)');
    await chapter.click();
    await expect(page.locator('.campaign-budget')).toHaveText('Budget 35 (30 + 5 Taktiker)');
    await page
      .locator('#modal-actions')
      .getByRole('button', { name: 'Mission starten', exact: true })
      .click();
    await expect(page.locator('#points-display')).toHaveText('35');
  });
});

test.describe('Pfeilschnell', () => {
  test('prices the hiring bishop at 2 before the purchase', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'boss_1',
          unlockedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge', 'boss_1'],
          completedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge'],
          unlockedRewards: [],
          gold: 150,
          unlockedPerks: [],
          levelStars: {},
          unlockedTalentIds: ['b_pfeilschnell'],
          championType: null,
        })
      );
    });

    const helper = new E2EHelper(page);
    await helper.goto();
    await page.click('#campaign-start-btn');
    await page.locator('.campaign-level-card', { hasText: 'Kapitel 4' }).click();
    const bishop = page.locator('.shop-item[data-piece="b"]');
    await expect(bishop.locator('.shop-cost')).toHaveText('2');
    await expect(bishop).toHaveAttribute('data-cost', '2');
    await expect(page.locator('.shop-item[data-piece="n"] .shop-cost')).toHaveText('3');

    await page
      .locator('#modal-actions')
      .getByRole('button', { name: 'Mission starten', exact: true })
      .click();
    await page.locator('.cell[data-r="7"][data-c="4"]').click();
    await expect(page.locator('#points-display')).toHaveText('30');
    await bishop.click();
    await page.locator('.cell[data-r="6"][data-c="4"]').click();
    await expect(page.locator('.cell[data-r="6"][data-c="4"]')).toHaveAttribute('data-piece', 'b');
    await expect(page.locator('#points-display')).toHaveText('28');
    await page.locator('.cell[data-r="6"][data-c="4"]').click();
    await expect(page.locator('#points-display')).toHaveText('30');
  });
});

test.describe('Festung', () => {
  test('prices the hiring rook at 3 before the purchase', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'boss_1',
          unlockedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge', 'boss_1'],
          completedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge'],
          unlockedRewards: [],
          gold: 150,
          unlockedPerks: [],
          levelStars: {},
          unlockedTalentIds: ['r_festung'],
          championType: null,
        })
      );
    });

    const helper = new E2EHelper(page);
    await helper.goto();
    await page.click('#campaign-start-btn');
    await page.locator('.campaign-level-card', { hasText: 'Kapitel 4' }).click();
    await expect(page.locator('.festung-note')).toHaveText('Festung: der Turm kostet 3 Punkte.');
    const rook = page.locator('.shop-item[data-piece="r"]');
    await expect(rook.locator('.shop-cost')).toHaveText('3');
    await expect(rook).toHaveAttribute('data-cost', '3');
    await expect(page.locator('.shop-item[data-piece="b"] .shop-cost')).toHaveText('3');

    await page
      .locator('#modal-actions')
      .getByRole('button', { name: 'Mission starten', exact: true })
      .click();
    await page.locator('.cell[data-r="7"][data-c="4"]').click();
    await expect(page.locator('#points-display')).toHaveText('30');
    await rook.click();
    await page.locator('.cell[data-r="6"][data-c="4"]').click();
    await expect(page.locator('.cell[data-r="6"][data-c="4"]')).toHaveAttribute('data-piece', 'r');
    await expect(page.locator('#points-display')).toHaveText('27');
    await page.locator('.cell[data-r="6"][data-c="4"]').click();
    await expect(page.locator('#points-display')).toHaveText('30');
  });
});

test.describe('Majestät', () => {
  test('prices the hiring queen at 7 before the purchase', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'boss_1',
          unlockedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge', 'boss_1'],
          completedLevels: ['peasant_revolt', 'bandit_ambush', 'skirmish_bridge'],
          unlockedRewards: [],
          gold: 150,
          unlockedPerks: [],
          levelStars: {},
          unlockedTalentIds: ['q_majestaet'],
          championType: null,
        })
      );
    });

    const helper = new E2EHelper(page);
    await helper.goto();
    await page.click('#campaign-start-btn');
    await page.locator('.campaign-level-card', { hasText: 'Kapitel 4' }).click();
    await expect(page.locator('.majestaet-note')).toHaveText('Majestät: die Dame kostet 7 Punkte.');
    const queen = page.locator('.shop-item[data-piece="q"]');
    await expect(queen.locator('.shop-cost')).toHaveText('7');
    await expect(queen).toHaveAttribute('data-cost', '7');
    await expect(page.locator('.shop-item[data-piece="r"] .shop-cost')).toHaveText('5');

    await page
      .locator('#modal-actions')
      .getByRole('button', { name: 'Mission starten', exact: true })
      .click();
    await page.locator('.cell[data-r="7"][data-c="4"]').click();
    await expect(page.locator('#points-display')).toHaveText('30');
    await queen.click();
    await page.locator('.cell[data-r="6"][data-c="4"]').click();
    await expect(page.locator('.cell[data-r="6"][data-c="4"]')).toHaveAttribute('data-piece', 'q');
    await expect(page.locator('#points-display')).toHaveText('23');
    await page.locator('.cell[data-r="6"][data-c="4"]').click();
    await expect(page.locator('#points-display')).toHaveText('30');
  });
});

test.describe('Taktik-Genie', () => {
  test('opens one tip when the mission starts', async ({ page }) => {
    test.setTimeout(60000);
    await page.addInitScript(() => {
      localStorage.setItem(
        'schach_campaign_state',
        JSON.stringify({
          currentLevelId: 'peasant_revolt',
          unlockedLevels: ['peasant_revolt'],
          completedLevels: [],
          unlockedRewards: [],
          gold: 500,
          unlockedPerks: ['taktik_genie'],
          levelStars: {},
          unlockedTalentIds: [],
          championType: null,
        })
      );
    });

    const helper = new E2EHelper(page);
    await helper.goto('e2e');
    await page.click('#campaign-start-btn');
    await page.locator('.campaign-level-card').first().click();

    const start = page.getByRole('button', { name: 'Mission starten' });
    await expect(start).toBeVisible();
    await expect(page.locator('.taktik-genie-note')).toBeVisible();
    await start.click();

    const tutorOverlay = page.locator('#tutor-overlay');
    await expect(tutorOverlay).toBeVisible({ timeout: 30000 });
    await expect(tutorOverlay).not.toHaveClass(/hidden/);
  });
});
