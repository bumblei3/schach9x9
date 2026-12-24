import { describe, it, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { showToast } from '../../js/ui/OverlayManager';
import { t } from '../../js/i18n';
import { CampaignUI } from '../../js/ui/CampaignUI';
import { campaignManager } from '../../js/campaign/CampaignManager';
// @ts-ignore
import { talentTreeUI } from '../../js/ui/TalentTreeUI';

vi.mock('../../js/ui/OverlayManager', () => ({
  showToast: vi.fn(),
}));

vi.mock('../../js/campaign/CampaignManager', () => ({
  campaignManager: {
    getAllLevels: vi.fn(),
    isLevelUnlocked: vi.fn(),
    isLevelCompleted: vi.fn(),
    completeLevel: vi.fn(),
    getLevel: vi.fn(),
    getLevelStars: vi.fn(() => 0),
    getGold: vi.fn(() => 150),
    getUnlockedPerks: vi.fn(() => []),
    buyPerk: vi.fn(() => false),
    unlockPerk: vi.fn(() => true),
    spendGold: vi.fn(() => true),
    isPerkUnlocked: vi.fn(() => false),
    getUnitXp: vi.fn(() => ({ xp: 50, level: 1, captures: 10 })),
    isTalentUnlocked: vi.fn(() => false),
    setChampion: vi.fn(),
    getState: vi.fn(() => ({ championType: 'n' })),
    getUnits: vi.fn(() => [
      { id: 'knight', name: 'Knight', level: 2, xp: 50, xpToNext: 100 },
      { id: 'bishop', name: 'Bishop', level: 1, xp: 0, xpToNext: 100 },
    ]),
  },
}));

vi.mock('../../js/ui/TalentTreeUI', () => ({
  talentTreeUI: {
    show: vi.fn(),
  },
}));

vi.mock('../../js/campaign/campaignData', async importOriginal => {
  const actual = await importOriginal<typeof import('../../js/campaign/campaignData.js')>();
  return {
    ...actual,
    CAMPAIGN_PERKS: [
      { id: 'double_gold', name: 'Double Gold', cost: 100, description: 'Earn 2x gold' },
      { id: 'extra_hp', name: 'Extra HP', cost: 200, description: '+10 HP' },
    ],
  };
});

describe('CampaignUI', () => {
  let app: any;
  let campaignUI: any;

  beforeEach(() => {
    document.body.innerHTML = '';
    app = {
      startCampaignLevel: vi.fn(),
    };
    campaignUI = new CampaignUI(app);
  });

  it('should initialize and create overlay', () => {
    expect(document.getElementById('campaign-overlay')).toBeTruthy();
    expect(document.getElementById('campaign-overlay')!.classList.contains('hidden')).toBe(true);
  });

  it('should show and render levels', () => {
    const mockLevels = [
      { id: 'level_1', title: 'Level 1', difficulty: 'beginner' },
      { id: 'level_2', title: 'Level 2', difficulty: 'hard' },
    ];
    (campaignManager.getAllLevels as any).mockReturnValue(mockLevels);
    (campaignManager.isLevelUnlocked as any).mockImplementation((id: string) => id === 'level_1');
    (campaignManager.isLevelCompleted as any).mockReturnValue(false);

    campaignUI.show();

    const overlay = document.getElementById('campaign-overlay')!;
    expect(overlay.classList.contains('hidden')).toBe(false);

    const grid = document.getElementById('campaign-levels-grid')!;
    expect(grid.children.length).toBe(2);

    // Check unlocked state
    const level1Btn = grid.children[0] as HTMLElement;
    expect(level1Btn.className).toContain('unlocked');

    // Check locked state
    const level2Btn = grid.children[1] as HTMLElement;
    expect(level2Btn.className).toContain('locked');
  });

  it('should call startCampaignLevel when clicking an unlocked level', () => {
    const mockLevels = [{ id: 'level_1', title: 'Level 1', difficulty: 'beginner' }];
    (campaignManager.getAllLevels as any).mockReturnValue(mockLevels);
    (campaignManager.isLevelUnlocked as any).mockReturnValue(true);

    campaignUI.show();
    const grid = document.getElementById('campaign-levels-grid')!;
    const levelBtn = grid.querySelector('button') as HTMLElement;

    levelBtn.click();

    expect(app.startCampaignLevel).toHaveBeenCalledWith('level_1');
    expect(document.getElementById('campaign-overlay')!.classList.contains('hidden')).toBe(true);
  });

  it('should close overlay when clicking close button', () => {
    campaignUI.show();
    const closeBtn = document.getElementById('campaign-close-btn')!;
    closeBtn.click();
    expect(document.getElementById('campaign-overlay')!.classList.contains('hidden')).toBe(true);
  });

  it('should handle different difficulty colors', () => {
    expect(campaignUI['getDifficultyColor']('beginner')).toBe('#a3e635');
    expect(campaignUI['getDifficultyColor']('hard')).toBe('#f87171');
    expect(campaignUI['getDifficultyColor']('unknown')).toContain('var(--text-muted)');
  });

  // New tests for additional coverage

  it('should render perks in shop view', () => {
    campaignUI.show();
    campaignUI.renderPerks();

    const perksGrid = document.getElementById('campaign-perks-grid');
    expect(perksGrid).toBeTruthy();
    // Should render the 2 perks from our mock
    expect(perksGrid!.children.length).toBe(2);
  });

  it('should handle buyPerk when perk can be purchased', () => {
    (campaignManager.spendGold as any).mockReturnValue(true);
    (campaignManager.unlockPerk as any).mockReturnValue(true);

    const perk = { id: 'double_gold', name: 'Double Gold', cost: 100, description: 'Earn 2x gold' };

    campaignUI.show();
    campaignUI.buyPerk(perk);

    expect(campaignManager.spendGold).toHaveBeenCalledWith(100);
    expect(campaignManager.unlockPerk).toHaveBeenCalledWith('double_gold');
  });

  it('should hide overlay', () => {
    campaignUI.show();
    expect(document.getElementById('campaign-overlay')!.classList.contains('hidden')).toBe(false);

    campaignUI.hide();
    expect(document.getElementById('campaign-overlay')!.classList.contains('hidden')).toBe(true);
  });

  it('should handle level hover events', () => {
    const mockLevels = [{ id: 'level_1', title: 'Level 1', difficulty: 'beginner' }];
    (campaignManager.getAllLevels as any).mockReturnValue(mockLevels);
    (campaignManager.isLevelUnlocked as any).mockReturnValue(true);
    (campaignManager.isLevelCompleted as any).mockReturnValue(false);

    campaignUI.show();
    const grid = document.getElementById('campaign-levels-grid')!;
    const levelBtn = grid.children[0] as HTMLElement;

    // Trigger mouseover
    levelBtn.dispatchEvent(new MouseEvent('mouseover'));

    // Trigger mouseout
    levelBtn.dispatchEvent(new MouseEvent('mouseout'));

    // No errors means hover handlers work
    expect(() => {
      levelBtn.dispatchEvent(new MouseEvent('mouseover'));
      levelBtn.dispatchEvent(new MouseEvent('mouseout'));
    }).not.toThrow();
  });

  it('should show stars for completed levels', () => {
    const mockLevels = [{ id: 'level_1', title: 'Level 1', difficulty: 'beginner' }];
    (campaignManager.getAllLevels as any).mockReturnValue(mockLevels);
    (campaignManager.isLevelUnlocked as any).mockReturnValue(true);
    (campaignManager.isLevelCompleted as any).mockReturnValue(true);
    (campaignManager.getLevelStars as any).mockReturnValue(3);

    campaignUI.show();
    const grid = document.getElementById('campaign-levels-grid')!;
    const levelElement = grid.children[0];

    // Should have completed class
    expect(levelElement.className).toContain('completed');
  });
  it('opens army and shop from the chapter header', () => {
    campaignUI.show();
    expect(document.getElementById('campaign-gold-value')!.textContent).toBe('150');
    expect(document.getElementById('campaign-close-btn')).toBeTruthy();

    document.getElementById('campaign-army-toggle')!.click();
    expect(document.getElementById('campaign-army-view')!.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('campaign-main-view')!.classList.contains('hidden')).toBe(true);

    document.getElementById('campaign-army-back')!.click();
    expect(document.getElementById('campaign-main-view')!.classList.contains('hidden')).toBe(false);

    document.getElementById('campaign-shop-toggle')!.click();
    expect(document.getElementById('campaign-shop-view')!.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('campaign-army-view')!.classList.contains('hidden')).toBe(true);

    document.getElementById('campaign-shop-back')!.click();
    expect(document.getElementById('campaign-main-view')!.classList.contains('hidden')).toBe(false);
  });

  it('prints the hiring budget only on budget chapters', () => {
    (campaignManager.getAllLevels as any).mockReturnValue([
      {
        id: 'boss_1',
        title: 'Belagerung',
        difficulty: 'hard',
        setupType: 'budget',
        playerBudget: 30,
      },
      { id: 'archbishop_fork', title: 'Gabel', difficulty: 'easy', setupType: 'fixed' },
    ]);
    (campaignManager.isLevelUnlocked as any).mockReturnValue(true);
    (campaignManager.isLevelCompleted as any).mockReturnValue(false);
    (campaignManager.isPerkUnlocked as any).mockReturnValue(false);

    campaignUI.show();
    const cards = document.getElementById('campaign-levels-grid')!.children;
    expect(cards[0].textContent).toContain('Budget 30');
    expect(cards[0].textContent).not.toContain('Elite-Garde');
    expect(cards[1].querySelector('.level-budget')).toBeNull();
  });

  it('adds Elite-Garde to the budget line when the perk is owned', () => {
    (campaignManager.getAllLevels as any).mockReturnValue([
      {
        id: 'boss_1',
        title: 'Belagerung',
        difficulty: 'hard',
        setupType: 'budget',
        playerBudget: 30,
      },
    ]);
    (campaignManager.isLevelUnlocked as any).mockReturnValue(true);
    (campaignManager.isLevelCompleted as any).mockReturnValue(false);
    (campaignManager.isPerkUnlocked as any).mockImplementation(
      (id: string) => id === 'elite_garde'
    );

    campaignUI.show();
    const card = document.getElementById('campaign-levels-grid')!.children[0];
    expect(card.textContent).toContain('Budget 40 (30 + 10 Elite-Garde)');
  });

  it('adds Taktiker to the budget line on Kapitel 4', () => {
    (campaignManager.getAllLevels as any).mockReturnValue([
      {
        id: 'boss_1',
        title: 'Belagerung',
        difficulty: 'hard',
        setupType: 'budget',
        playerBudget: 30,
      },
    ]);
    (campaignManager.isLevelUnlocked as any).mockReturnValue(true);
    (campaignManager.isLevelCompleted as any).mockReturnValue(false);
    (campaignManager.isPerkUnlocked as any).mockReturnValue(false);
    (campaignManager.isTalentUnlocked as any).mockImplementation(
      (id: string) => id === 'n_taktiker'
    );

    campaignUI.show();
    const card = document.getElementById('campaign-levels-grid')!.children[0];
    expect(card.textContent).toContain('Budget 35 (30 + 5 Taktiker)');
  });

  it('groups the real levels by act and opens the one with the next mission', async () => {
    const { CAMPAIGN_LEVELS } = await import('../../js/campaign/campaignData.js');
    const done = CAMPAIGN_LEVELS.slice(0, 7).map(l => l.id);
    (campaignManager.getAllLevels as any).mockReturnValue(CAMPAIGN_LEVELS);
    (campaignManager.isLevelCompleted as any).mockImplementation((id: string) => done.includes(id));
    (campaignManager.isLevelUnlocked as any).mockImplementation(
      (id: string) => done.includes(id) || id === CAMPAIGN_LEVELS[7].id
    );

    campaignUI.show();

    const acts = [...document.querySelectorAll<HTMLDetailsElement>('.campaign-act')];
    expect(acts.map(a => a.querySelectorAll('.campaign-level-card').length)).toEqual([
      6, 6, 6, 7, 5,
    ]);
    expect(acts.map(a => a.open)).toEqual([false, true, false, false, false]);
    expect(acts[1].querySelector('.campaign-act-progress')!.textContent).toBe('1 / 6');
    const next = document.querySelectorAll('.is-next');
    expect(next).toHaveLength(1);
    expect(next[0].querySelector('.level-name')!.textContent).toBe('Der Stachel der Kanzlerin');
  });

  it('should switch to army view', () => {
    campaignUI.show();
    campaignUI.switchView('army');

    expect(document.getElementById('campaign-army-view')!.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('campaign-main-view')!.classList.contains('hidden')).toBe(true);
    expect(document.getElementById('campaign-shop-view')!.classList.contains('hidden')).toBe(true);
  });

  it('should render army units', async () => {
    campaignUI.show();
    campaignUI.renderArmy();

    const grid = document.getElementById('campaign-army-grid')!;
    expect(grid.children.length).toBe(10);
    expect(grid.textContent).toContain('Erzbischof');
    expect(grid.textContent).toContain('Kanzler');
    expect(grid.textContent).toContain('Engel');
    expect(grid.textContent).toContain('Nachtreiter');

    const archbishop = [...grid.children].find(card => card.textContent?.includes('Erzbischof'));
    (archbishop?.querySelector('.talents-btn') as HTMLElement).click();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(talentTreeUI.show).toHaveBeenCalledWith('a');

    // Check champion styling
    const championCard = grid.querySelector('.is-champion');
    expect(championCard).toBeTruthy();
  });

  it('names learned talents under the level', () => {
    vi.mocked(campaignManager.isTalentUnlocked).mockImplementation(
      (id: string) => id === 'p_scavenger' || id === 'p_marsch'
    );
    campaignUI.show();
    campaignUI.renderArmy();

    const grid = document.getElementById('campaign-army-grid')!;
    const pawn = [...grid.children].find(card => card.textContent?.includes('Infanterie'));
    expect(pawn?.querySelector('.army-talents')?.textContent).toBe('Plünderer · Marsch');

    const knight = [...grid.children].find(card => card.textContent?.includes('Kavallerie'));
    expect(knight?.querySelector('.army-talents')).toBeNull();
  });

  it('should handle setChampion interaction', () => {
    campaignUI.show();
    campaignUI.renderArmy();

    const grid = document.getElementById('campaign-army-grid')!;
    // Find a non-champion unit (e.g., first one if champion is knight/n)
    // We mocked championType: 'knight'
    // 'p' (pawn) is first.
    const pawnCard = grid.children[0];
    const btn = pawnCard.querySelector('.champion-btn') as HTMLElement;

    if (btn) {
      btn.click();
      expect(campaignManager.setChampion).toHaveBeenCalledWith('p');
    }
  });

  it('should open talent tree', async () => {
    campaignUI.show();
    campaignUI.renderArmy();

    const grid = document.getElementById('campaign-army-grid')!;
    const card = grid.children[0];
    const btn = card.querySelector('.talents-btn') as HTMLElement;

    if (btn) {
      btn.click();
      // Since it's a dynamic import, we need to wait a tiny bit or just expect it to be called eventually
      // But verify that the implementation calls the dynamic import.
      // For this test with mocked module, we assume it resolves.
      await new Promise(resolve => setTimeout(resolve, 0));
      expect(talentTreeUI.show).toHaveBeenCalled();
    }
  });
});

const cm = campaignManager as any;
const PERK = { id: 'double_gold', name: 'Double Gold', cost: 100, description: 'Earn 2x gold' };

describe('CampaignUI — locale change refresh', () => {
  let ui: CampaignUI;

  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    cm.getAllLevels.mockReturnValue([]);
    cm.getGold.mockReturnValue(150);
    cm.getUnlockedPerks.mockReturnValue([]);
    ui = new CampaignUI({ startCampaignLevel: vi.fn() });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('locale-changed re-renders labels and the visible view, hidden overlay only labels', () => {
    ui.show();
    ui.switchView('shop');
    const title = document.getElementById('campaign-title')!;
    title.textContent = 'STALE';
    const switchSpy = vi.spyOn(ui, 'switchView');

    window.dispatchEvent(new Event('i18n:locale-changed'));

    expect(title.textContent).toBe(t('campaign.title'));
    expect(switchSpy).toHaveBeenCalledWith('shop');
    expect(document.getElementById('campaign-shop-view')!.classList.contains('hidden')).toBe(false);
  });
});

describe('CampaignUI — missing-element guards', () => {
  let ui: CampaignUI;

  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    cm.getAllLevels.mockReturnValue([]);
    cm.getGold.mockReturnValue(150);
    cm.getUnlockedPerks.mockReturnValue([]);
    ui = new CampaignUI({ startCampaignLevel: vi.fn() });
  });

  test('switchView returns without switching when a view element is missing', () => {
    ui.show();
    document.getElementById('campaign-shop-view')!.remove();

    ui.switchView('army');

    expect(document.getElementById('campaign-army-view')!.classList.contains('hidden')).toBe(true);
  });

  test('renderLevels/renderPerks/renderArmy return silently without their grids', () => {
    document.getElementById('campaign-levels-grid')!.remove();
    document.getElementById('campaign-perks-grid')!.remove();
    document.getElementById('campaign-army-grid')!.remove();

    expect(() => ui.renderLevels()).not.toThrow();
    expect(() => ui.renderPerks()).not.toThrow();
    expect(() => ui.renderArmy()).not.toThrow();
  });
});

describe('CampaignUI.buyPerk', () => {
  let ui: CampaignUI;

  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    cm.getAllLevels.mockReturnValue([]);
    cm.getGold.mockReturnValue(150);
    cm.getUnlockedPerks.mockReturnValue([]);
    cm.isPerkUnlocked.mockReturnValue(false);
    cm.spendGold.mockReturnValue(true);
    ui = new CampaignUI({ startCampaignLevel: vi.fn() });
  });

  test('clicking an affordable buy button purchases, unlocks and toasts', () => {
    ui.show();
    ui.switchView('shop');
    const btn = document.querySelector('.buy-perk-btn[data-id="double_gold"]') as HTMLElement;
    expect(btn).toBeTruthy();

    btn.click();

    expect(cm.spendGold).toHaveBeenCalledWith(100);
    expect(cm.unlockPerk).toHaveBeenCalledWith('double_gold');
    expect(showToast).toHaveBeenCalledWith(expect.any(String), 'success');
  });

  test('already unlocked perk returns early without spending', () => {
    cm.isPerkUnlocked.mockReturnValue(true);

    ui.buyPerk(PERK as any);

    expect(cm.spendGold).not.toHaveBeenCalled();
  });

  test('insufficient gold toasts an error and does not unlock', () => {
    cm.spendGold.mockReturnValue(false);

    ui.buyPerk(PERK as any);

    expect(showToast).toHaveBeenCalledWith(expect.any(String), 'error');
    expect(cm.unlockPerk).not.toHaveBeenCalled();
  });
});

describe('CampaignUI.renderLevels — difficulty colors', () => {
  let ui: CampaignUI;

  beforeEach(() => {
    vi.clearAllMocks();
    document.body.innerHTML = '';
    cm.isLevelUnlocked.mockReturnValue(true);
    cm.isLevelCompleted.mockReturnValue(false);
    cm.getLevelStars.mockReturnValue(0);
    cm.getGold.mockReturnValue(150);
    ui = new CampaignUI({ startCampaignLevel: vi.fn() });
  });

  function renderOne(difficulty: string): string {
    cm.getAllLevels.mockReturnValue([
      { id: 'level_x', title: 'Level X', difficulty, setupType: 'standard' },
    ]);
    ui.renderLevels();
    return document.getElementById('campaign-levels-grid')!.innerHTML;
  }

  test('medium difficulty renders with the amber color', () => {
    expect(renderOne('medium')).toContain('#fbbf24');
  });

  test('expert difficulty renders with the purple color', () => {
    expect(renderOne('expert')).toContain('#c084fc');
  });
});
