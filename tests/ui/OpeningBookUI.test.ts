import { describe, test, expect, beforeEach, vi } from 'vitest';

// Mock the OpeningBook so updateBookMoves() doesn't need a real book lookup.
vi.mock('../../js/ai/OpeningBook.js', () => ({
  openingBook: {
    getMove: vi.fn(() => null),
  },
}));

// Mock the database lookup so the UI test is independent of the engine's
// exact board-hash format (which need not match the static DB keys).
// vi.hoisted lifts mockEntry above the hoisted vi.mock factories (avoids TDZ).
const { mockEntry } = vi.hoisted(() => ({
  mockEntry: {
    name: 'Test Eröffnung',
    eco: 'T00',
    category: 'Test Category',
    popularity: 50,
    whiteWinRate: 40,
    blackWinRate: 30,
    drawRate: 30,
    avgElo: 2000,
    moves: ['1. e4', '1. d4'],
    description: 'Eine Test-Eröffnung für die UI.',
  },
}));
vi.mock('../../js/ai/OpeningDatabase.js', () => ({
  getOpeningEntry: vi.fn((hash: string) => (hash === 'KNOWN_HASH' ? mockEntry : null)),
  getOpeningsByCategory: vi.fn(() => [mockEntry]),
  getTopOpenings: vi.fn(() => Array(15).fill(mockEntry)),
  openingEntryName: (e: any) => e.name,
  openingEntryDescription: (e: any) => e.description,
  searchOpenings: vi.fn(() => [mockEntry]),
  OPENING_DATABASE: { KNOWN_HASH: mockEntry },
}));
vi.mock('../../js/move/MoveValidator.js', () => ({
  getBoardHash: vi.fn(() => 'KNOWN_HASH'),
}));

const { OpeningBookUI } = await import('../../js/ui/OpeningBookUI.js');

const PANEL_HTML = `
  <div id="opening-book-panel" class="hidden">
    <div id="current-opening-display" class="current-opening-section hidden">
      <div id="current-opening-name"></div>
      <div id="current-opening-eco"></div>
      <div id="current-opening-category"></div>
      <div id="current-opening-stats"></div>
      <div id="current-opening-moves"></div>
      <div id="current-opening-description"></div>
    </div>
    <div id="book-moves-list"></div>
    <div id="top-openings-list"></div>
    <div id="opening-search-results"></div>
    <input id="opening-search" />
    <select id="opening-category-filter"></select>
  </div>
`;

function makeGame(overrides: Partial<any> = {}): any {
  return {
    phase: 'PLAY',
    turn: 'white',
    board: Array(9)
      .fill(null)
      .map(() => Array(9).fill(null)),
    ...overrides,
  };
}

describe('OpeningBookUI', () => {
  let ui: InstanceType<typeof OpeningBookUI>;

  beforeEach(() => {
    document.body.innerHTML = PANEL_HTML;
    ui = new OpeningBookUI();
  });

  test('constructor caches DOM elements without throwing', () => {
    expect(ui).toBeDefined();
    expect(ui.visible).toBe(false);
  });

  test('show() reveals the panel and renders top openings + category filter', () => {
    ui.show();
    expect(ui.visible).toBe(true);
    const panel = document.getElementById('opening-book-panel')!;
    expect(panel.classList.contains('hidden')).toBe(false);
    // Top openings list should be populated with entries.
    const top = document.getElementById('top-openings-list')!;
    expect(top.innerHTML).toContain('opening-entry');
    // Category filter should have an "all" option plus real categories.
    const filter = document.getElementById('opening-category-filter') as HTMLSelectElement;
    expect(filter.innerHTML).toContain('Alle Kategorien');
    expect(filter.options.length).toBeGreaterThan(1);
  });

  test('hide() hides the panel and updates visible flag', () => {
    ui.show();
    ui.hide();
    expect(ui.visible).toBe(false);
    const panel = document.getElementById('opening-book-panel')!;
    expect(panel.classList.contains('hidden')).toBe(true);
  });

  test('toggle() flips visibility', () => {
    expect(ui.visible).toBe(false);
    ui.toggle();
    expect(ui.visible).toBe(true);
    ui.toggle();
    expect(ui.visible).toBe(false);
  });

  test('updateCurrentOpening hides the section (not the panel) when phase is not PLAY', () => {
    ui.show();
    const game = makeGame({ phase: 'SETUP' });
    ui.setGame(game as any);
    ui.updateCurrentOpening();
    expect(ui.visible).toBe(true);
    const panel = document.getElementById('opening-book-panel')!;
    expect(panel.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('current-opening-display')!.classList.contains('hidden')).toBe(
      true
    );
  });

  test('updateCurrentOpening renders the matched opening into the visible section', () => {
    const game = makeGame({ turn: 'white' });
    ui.setGame(game as any);
    ui.updateCurrentOpening();
    const section = document.getElementById('current-opening-display')!;
    expect(section.classList.contains('hidden')).toBe(false);
    // Panel visibility is owned by show()/hide()/toggle(): a matched opening
    // must not pop the whole panel open on its own.
    expect(ui.visible).toBe(false);
    expect(document.getElementById('opening-book-panel')!.classList.contains('hidden')).toBe(true);
    expect(document.getElementById('current-opening-name')!.textContent).toBe('Test Eröffnung');
    expect(document.getElementById('current-opening-eco')!.textContent).toContain('T00');
    expect(document.getElementById('current-opening-category')!.textContent).toBe('Test Category');
    // Stats and moves should be rendered (textContent — XSS-safe).
    expect(document.getElementById('current-opening-stats')!.textContent).toContain('Beliebtheit');
    expect(
      document.getElementById('current-opening-moves')!.querySelector('.opening-move')
    ).not.toBeNull();
  });

  test('XSS: malicious opening fields are not interpreted as HTML', async () => {
    const { getOpeningEntry } = await import('../../js/ai/OpeningDatabase.js');
    const { getBoardHash } = await import('../../js/move/MoveValidator.js');
    const evil = {
      name: '<img src=x onerror=window.__xss=1>',
      eco: '<script>window.__xss=1</script>',
      category: '"><img src=x onerror=window.__xss=1>',
      popularity: 1,
      whiteWinRate: 1,
      blackWinRate: 1,
      drawRate: 1,
      avgElo: 1000,
      moves: ['<b>evil</b>', '1. e4<img src=x onerror=window.__xss=1>'],
      description: '<script>window.__xss=1</script>desc',
    };
    (getOpeningEntry as any).mockReturnValueOnce(evil);
    (getBoardHash as any).mockReturnValue('KNOWN_HASH');
    (window as any).__xss = 0;
    const game = makeGame({ turn: 'white' });
    ui.setGame(game as any);
    ui.updateCurrentOpening();
    expect((window as any).__xss).toBe(0);
    // Raw text is visible; no img/script nodes from the payload.
    expect(document.getElementById('current-opening-name')!.textContent).toContain('onerror');
    expect(document.getElementById('current-opening-name')!.querySelector('img')).toBeNull();
    expect(document.getElementById('current-opening-moves')!.querySelector('img')).toBeNull();
    expect(
      document.getElementById('current-opening-description')!.querySelector('script')
    ).toBeNull();
  });

  test('updateCurrentOpening hides the section (not the panel) when no opening matches', async () => {
    // Force a non-matching hash by overriding the mocked getBoardHash.
    const { getBoardHash } = await import('../../js/move/MoveValidator.js');
    (getBoardHash as any).mockReturnValue('UNKNOWN_HASH');
    ui.show();
    const game = makeGame({ turn: 'white' });
    ui.setGame(game as any);
    ui.updateCurrentOpening();
    expect(ui.visible).toBe(true);
    expect(document.getElementById('opening-book-panel')!.classList.contains('hidden')).toBe(false);
    expect(document.getElementById('current-opening-display')!.classList.contains('hidden')).toBe(
      true
    );
  });

  test('handleSearch filters openings by query', () => {
    ui.show();
    // Empty query re-renders top openings into the top-openings list.
    (ui as any).handleSearch('');
    expect(document.getElementById('top-openings-list')!.innerHTML).toContain('opening-entry');
    // A real query filters into the search results area.
    (ui as any).handleSearch('test');
    expect(document.getElementById('opening-search-results')!.innerHTML).toContain('opening-entry');
  });

  test('handleCategoryFilter shows only that category', () => {
    ui.show();
    (ui as any).handleCategoryFilter('Test Category');
    const results = document.getElementById('opening-search-results')!;
    expect(results.innerHTML).toContain('opening-entry');
    expect(results.innerHTML).toContain('Test Category');
  });

  test('squareToAlgebraic renders files a-i and ranks 1-9', () => {
    const fn = (ui as any).squareToAlgebraic.bind(ui);
    expect(fn({ r: 8, c: 0 })).toBe('a1');
    expect(fn({ r: 0, c: 8 })).toBe('i9');
  });

  describe('event listeners + branch coverage', () => {
    test('search input event triggers handleSearch', () => {
      ui.show();
      const input = document.getElementById('opening-search') as HTMLInputElement;
      input.value = 'test';
      input.dispatchEvent(new Event('input'));
      expect(document.getElementById('opening-search-results')!.innerHTML).toContain(
        'opening-entry'
      );
    });

    test('category filter change event triggers handleCategoryFilter', () => {
      ui.show();
      const filter = document.getElementById('opening-category-filter') as HTMLSelectElement;
      filter.innerHTML = '<option value="Test Category">Test Category</option>';
      filter.value = 'Test Category';
      filter.dispatchEvent(new Event('change'));
      expect(document.getElementById('opening-search-results')!.innerHTML).toContain(
        'Test Category'
      );
    });

    test('updateCurrentOpening returns early when no game is set', () => {
      // ui has no game -> should not throw and not reveal the panel
      expect(() => ui.updateCurrentOpening()).not.toThrow();
      expect(ui.visible).toBe(false);
    });

    test('updateBookMoves renders a book move when one exists', async () => {
      const { openingBook } = await import('../../js/ai/OpeningBook.js');
      const { getBoardHash } = await import('../../js/move/MoveValidator.js');
      (getBoardHash as any).mockReturnValue('KNOWN_HASH');
      (openingBook.getMove as any).mockReturnValueOnce({
        from: { r: 6, c: 4 },
        to: { r: 4, c: 4 },
      });
      const game = makeGame({ turn: 'white' });
      ui.setGame(game as any);
      ui.updateCurrentOpening(); // calls showCurrentOpening -> updateBookMoves
      const list = document.getElementById('book-moves-list')!;
      expect(list.innerHTML).toContain('Buchzug');
      expect(list.innerHTML).toContain('e3e5');
    });

    test('handleCategoryFilter with "all" renders top openings', () => {
      ui.show();
      const top = document.getElementById('top-openings-list')!;
      top.innerHTML = '';
      (ui as any).handleCategoryFilter('all');
      expect(top.innerHTML).toContain('opening-entry');
    });

    test('renderSearchResults shows a no-results message for empty results', async () => {
      const { searchOpenings } = await import('../../js/ai/OpeningDatabase.js');
      (searchOpenings as any).mockReturnValueOnce([]);
      ui.show();
      (ui as any).handleSearch('nonexistent');
      expect(document.getElementById('opening-search-results')!.innerHTML).toContain(
        'Keine Eröffnungen gefunden'
      );
    });

    test('methods return early when their DOM elements are missing', () => {
      document.body.innerHTML = ''; // no panel elements at all
      const bare = new OpeningBookUI();
      bare.setGame(makeGame() as any);
      // None of these should throw despite missing elements
      expect(() => bare.updateCurrentOpening()).not.toThrow();
      expect(() => (bare as any).handleSearch('x')).not.toThrow();
      expect(() => (bare as any).handleCategoryFilter('Cat')).not.toThrow();
      expect(() => (bare as any).renderTopOpenings()).not.toThrow();
      expect(() => (bare as any).populateCategoryFilter()).not.toThrow();
      expect(() => bare.show()).not.toThrow();
    });
  });
});
