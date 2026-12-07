import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { TalentTreeUI } from '../../js/ui/TalentTreeUI';
import { campaignManager } from '../../js/campaign/CampaignManager';
import { de } from '../../js/i18n.js';
import { UNIT_TALENT_TREES, talentName } from '../../js/campaign/talents.js';
// @ts-ignore
import { showModal, showToast } from '../../js/ui/OverlayManager';

// Mock dependencies
vi.mock('../../js/campaign/CampaignManager', () => ({
  campaignManager: {
    getGold: vi.fn(() => 1000),
    getUnitXp: vi.fn(() => ({ level: 5, xp: 0, captures: 10 })),
    isTalentUnlocked: vi.fn(() => false),
    unlockTalent: vi.fn(() => true),
  },
}));

vi.mock('../../js/ui/OverlayManager', () => ({
  showModal: vi.fn(),
  showToast: vi.fn(),
}));

// Mock talents data if needed, or rely on real data if stable.
// Relying on real data (UNIT_TALENT_TREES) is better for integration-like unit test,
// ensuring we test against actual structure.

describe('TalentTreeUI', () => {
  let talentTreeUI: TalentTreeUI;

  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    // Reset singleton or new instance if exported class is not singleton-only
    // The module exports a singleton instance `talentTreeUI` but also the class.
    // We can instantiate the class to test isolation.
    talentTreeUI = new TalentTreeUI();

    // Clear mocks
    vi.clearAllMocks();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('should show modal with tabs and content', () => {
    talentTreeUI.show();
    expect(showModal).toHaveBeenCalled();
    const modalContent = (showModal as any).mock.calls[0][1];
    expect(modalContent).toContain('id="talent-ui-root"');
  });

  it('should render correct unit tabs', () => {
    // Inject container
    document.body.innerHTML = `
      <div id="talent-tabs"></div>
      <div id="talent-tree-view"></div>
      <div id="talent-info"></div>
      <div id="talent-gold"></div>
      <div id="unit-title"></div>
    `;

    (talentTreeUI as any).renderTabs();

    const tabs = document.querySelectorAll('.talent-tab');
    expect(tabs.length).toBeGreaterThan(0);
    expect(tabs[0].textContent).toContain('Bauer');
  });

  it('should render talent tree nodes', () => {
    document.body.innerHTML = `
      <div id="talent-tabs"></div>
      <div id="talent-tree-view"></div>
      <div id="talent-info"></div>
      <div id="talent-gold"></div>
      <div id="unit-title"></div>
    `;

    (talentTreeUI as any).currentUnitType = 'p';
    (talentTreeUI as any).renderTree();

    const treeContainer = document.getElementById('talent-tree-view');
    const nodes = treeContainer?.querySelectorAll('.talent-node');

    expect(nodes?.length).toBeGreaterThan(0);
    expect(treeContainer?.innerHTML).toContain('Tier 1');
  });

  it('should select talent and show info', () => {
    document.body.innerHTML = `
      <div id="talent-tabs"></div>
      <div id="talent-tree-view"></div>
      <div id="talent-info"></div>
      <div id="talent-gold"></div>
      <div id="unit-title"></div>
    `;

    (talentTreeUI as any).currentUnitType = 'p';
    // Use a talent that exists in the tree for 'p'
    const talentId = 'p_scavenger';

    (talentTreeUI as any).selectTalent(talentId);

    const infoPanel = document.getElementById('talent-info');
    expect(infoPanel?.innerHTML).toContain('Plünderer');
    expect(infoPanel?.innerHTML).toContain('Lernen');
  });

  it('should handle talent purchase', () => {
    document.body.innerHTML = `
      <div id="talent-info"></div>
      <div id="talent-tree-view"></div>
    `;

    (talentTreeUI as any).currentUnitType = 'p';
    const talentId = 'p_scavenger';

    (talentTreeUI as any).selectTalent(talentId);

    const buyBtn = document.querySelector('.buy-talent-btn') as HTMLElement;
    expect(buyBtn).toBeTruthy();

    buyBtn.click();

    expect(campaignManager.unlockTalent).toHaveBeenCalledWith('p', talentId, 50);
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('erlernt'), 'success');
  });

  it('should switch unit tabs', () => {
    document.body.innerHTML = `
      <div id="talent-tabs"></div>
      <div id="talent-tree-view"></div>
      <div id="talent-info"></div>
      <div id="talent-gold"></div>
      <div id="unit-title"></div>
    `;

    (talentTreeUI as any).renderTabs();

    const knightTab = document.querySelector('[data-unit="n"]') as HTMLElement;
    expect(knightTab).toBeTruthy();

    knightTab.click();

    expect((talentTreeUI as any).currentUnitType).toBe('n');
    const title = document.getElementById('unit-title');
    expect(title?.textContent).toContain('Talente');
  });

  const FIXTURE = `
      <div id="talent-tabs"></div>
      <div id="talent-tree-view"></div>
      <div id="talent-info"></div>
      <div id="talent-gold"></div>
      <div id="unit-title"></div>
    `;

  function resetCampaignMocks() {
    (campaignManager.getUnitXp as any).mockReturnValue({ level: 5, xp: 0, captures: 10 });
    (campaignManager.isTalentUnlocked as any).mockReturnValue(false);
    (campaignManager.getGold as any).mockReturnValue(1000);
    (campaignManager.unlockTalent as any).mockReturnValue(true);
  }

  it('show(unitType) switches the current unit', () => {
    talentTreeUI.show('n');
    expect((talentTreeUI as any).currentUnitType).toBe('n');
    expect(showModal).toHaveBeenCalled();
  });

  it('renderTree shows noneAvailable for an unknown unit', () => {
    resetCampaignMocks();
    document.body.innerHTML = FIXTURE;
    (talentTreeUI as any).currentUnitType = 'invalid';
    (talentTreeUI as any).renderTree();
    expect(document.getElementById('talent-tree-view')!.innerHTML).toContain(
      de['talent.noneAvailable'] as string
    );
  });

  it('renderTree marks unlocked talents', () => {
    resetCampaignMocks();
    (campaignManager.isTalentUnlocked as any).mockReturnValue(true);
    document.body.innerHTML = FIXTURE;
    (talentTreeUI as any).currentUnitType = 'p';
    (talentTreeUI as any).renderTree();
    expect(document.querySelector('.talent-node')!.classList.contains('unlocked')).toBe(true);
  });

  it('clicking a node selects it; Enter selects, other keys do not', () => {
    resetCampaignMocks();
    document.body.innerHTML = FIXTURE;
    (talentTreeUI as any).currentUnitType = 'p';
    (talentTreeUI as any).renderTree();

    const node = document.querySelector('.talent-node') as HTMLElement;
    const info = document.getElementById('talent-info')!;

    node.click();
    expect(info.innerHTML).toContain('Plünderer');

    info.innerHTML = 'SENTINEL';
    node.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }));
    expect(info.innerHTML).toBe('SENTINEL');

    node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(info.innerHTML).toContain('Plünderer');
  });

  it('selectTalent with unknown id leaves the info panel untouched', () => {
    resetCampaignMocks();
    document.body.innerHTML = FIXTURE;
    document.getElementById('talent-info')!.innerHTML = 'SENTINEL';
    (talentTreeUI as any).currentUnitType = 'p';

    (talentTreeUI as any).selectTalent('nope');

    expect(document.getElementById('talent-info')!.innerHTML).toBe('SENTINEL');
  });

  it('selectTalent shows already-learned for unlocked talents', () => {
    resetCampaignMocks();
    (campaignManager.isTalentUnlocked as any).mockReturnValue(true);
    document.body.innerHTML = FIXTURE;
    (talentTreeUI as any).currentUnitType = 'p';

    (talentTreeUI as any).selectTalent('p_scavenger');

    expect(document.getElementById('talent-info')!.innerHTML).toContain(
      de['talent.alreadyLearned'] as string
    );
  });

  it('selectTalent shows the level requirement below the required level', () => {
    resetCampaignMocks();
    (campaignManager.getUnitXp as any).mockReturnValue({ level: 1, xp: 0, captures: 0 });
    document.body.innerHTML = FIXTURE;
    (talentTreeUI as any).currentUnitType = 'p';

    (talentTreeUI as any).selectTalent('p_scavenger');

    const expected = (de['talent.requiresLevel'] as string).replace('{level}', '3');
    expect(document.getElementById('talent-info')!.innerHTML).toContain(expected);
  });

  it('selectTalent shows the prerequisite requirement for tier 2', () => {
    resetCampaignMocks();
    document.body.innerHTML = FIXTURE;
    (talentTreeUI as any).currentUnitType = 'p';
    const tier2 = UNIT_TALENT_TREES.p.talents.find(t => t.tier === 2)!;
    const prereq = UNIT_TALENT_TREES.p.talents.find(t => t.tier === 1)!;

    (talentTreeUI as any).selectTalent(tier2.id);

    const expected = (de['talent.requiresTalent'] as string).replace(
      '{name}',
      talentName(prereq)
    );
    expect(document.getElementById('talent-info')!.innerHTML).toContain(expected);
  });

  it('buy failure toasts notEnoughGold; disabled button does not buy', () => {
    resetCampaignMocks();
    document.body.innerHTML = FIXTURE;
    (talentTreeUI as any).currentUnitType = 'p';

    (campaignManager.unlockTalent as any).mockReturnValue(false);
    (talentTreeUI as any).selectTalent('p_scavenger');
    const buyBtn = document.querySelector('.buy-talent-btn') as HTMLElement;
    expect(buyBtn).toBeTruthy();
    buyBtn.click();
    expect(campaignManager.unlockTalent).toHaveBeenCalledWith('p', 'p_scavenger', 50);
    expect(showToast).toHaveBeenCalledWith(de['toast.notEnoughGold'], 'error');

    (campaignManager.getGold as any).mockReturnValue(0);
    (campaignManager.unlockTalent as any).mockClear();
    (talentTreeUI as any).selectTalent('p_scavenger');
    const disabledBtn = document.querySelector('.buy-talent-btn') as HTMLElement;
    expect(disabledBtn.hasAttribute('disabled')).toBe(true);
    disabledBtn.click();
    expect(campaignManager.unlockTalent).not.toHaveBeenCalled();
  });
});
