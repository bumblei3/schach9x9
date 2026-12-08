import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { CampaignUI } from '../../js/ui/CampaignUI.js';
import { campaignManager } from '../../js/campaign/CampaignManager.js';
import { showToast } from '../../js/ui/OverlayManager.js';
import { t } from '../../js/i18n.js';

// Same mock harness as CampaignUI_coverage.test.ts.
vi.mock('../../js/ui/OverlayManager.js', () => ({
  showToast: vi.fn(),
}));

vi.mock('../../js/campaign/CampaignManager.js', () => ({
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
    getUnits: vi.fn(() => []),
  },
}));

vi.mock('../../js/ui/TalentTreeUI.js', () => ({
  talentTreeUI: { show: vi.fn() },
}));

vi.mock('../../js/campaign/campaignData.js', async importOriginal => {
  const actual = await importOriginal<any>();
  return {
    ...actual,
    CAMPAIGN_PERKS: [
      { id: 'double_gold', name: 'Double Gold', cost: 100, description: 'Earn 2x gold' },
      { id: 'extra_hp', name: 'Extra HP', cost: 200, description: '+10 HP' },
    ],
  };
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
