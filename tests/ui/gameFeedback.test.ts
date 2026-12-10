import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('../../js/ui/OverlayManager.js', () => ({ showToast: vi.fn() }));
vi.mock('../../js/ui/issueReporter.js', () => ({
  APP_VERSION: '9.9.9',
  copyText: vi.fn(async () => true),
}));

import {
  FEEDBACK_STORAGE_KEY,
  MAX_FEEDBACK_ENTRIES,
  MAX_NOTE_LENGTH,
  bindGameFeedback,
  formatFeedbackExport,
  loadFeedback,
  prepareGameFeedback,
  saveFeedbackEntry,
  type FeedbackContext,
  type FeedbackEntry,
} from '../../js/ui/gameFeedback.js';
import { copyText } from '../../js/ui/issueReporter.js';
import { showToast } from '../../js/ui/OverlayManager.js';

const context: FeedbackContext = {
  mode: 'classic',
  boardSize: 9,
  isAI: true,
  difficulty: 'medium',
  result: 'win',
  moves: 23,
};

function entry(over: Partial<FeedbackEntry> = {}): FeedbackEntry {
  return {
    ...context,
    id: 'a',
    at: '2026-12-10T14:03:00.000Z',
    version: '2.2.2',
    rating: 4,
    note: '',
    ...over,
  };
}

function mountCard(): void {
  const radios = [1, 2, 3, 4, 5]
    .map(n => `<label><input type="radio" name="game-feedback-rating" value="${n}" /></label>`)
    .join('');
  document.body.innerHTML = `
    <section id="game-feedback" hidden>
      <fieldset>${radios}</fieldset>
      <textarea id="game-feedback-note"></textarea>
      <p id="game-feedback-status"></p>
      <button id="game-feedback-copy" hidden></button>
    </section>`;
}

function pick(value: number): void {
  const radio = document.querySelector<HTMLInputElement>(
    `input[name="game-feedback-rating"][value="${value}"]`
  )!;
  radio.checked = true;
  radio.dispatchEvent(new Event('change'));
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

describe('feedback storage', () => {
  it('returns an empty list for missing, broken or foreign data', () => {
    expect(loadFeedback()).toEqual([]);
    localStorage.setItem(FEEDBACK_STORAGE_KEY, '{not json');
    expect(loadFeedback()).toEqual([]);
    localStorage.setItem(FEEDBACK_STORAGE_KEY, '{"a":1}');
    expect(loadFeedback()).toEqual([]);
    localStorage.setItem(
      FEEDBACK_STORAGE_KEY,
      JSON.stringify([entry(), { id: 'x', at: 'y', rating: 9 }, null])
    );
    expect(loadFeedback()).toHaveLength(1);
  });

  it('upserts by id, clips the note and keeps the newest entries', () => {
    saveFeedbackEntry(entry({ rating: 2 }));
    saveFeedbackEntry(entry({ rating: 5, note: 'x'.repeat(MAX_NOTE_LENGTH + 50) }));
    const [only] = loadFeedback();
    expect(loadFeedback()).toHaveLength(1);
    expect(only.rating).toBe(5);
    expect(only.note).toHaveLength(MAX_NOTE_LENGTH);

    for (let i = 0; i < MAX_FEEDBACK_ENTRIES + 5; i++) saveFeedbackEntry(entry({ id: `n${i}` }));
    const all = loadFeedback();
    expect(all).toHaveLength(MAX_FEEDBACK_ENTRIES);
    expect(all.at(-1)!.id).toBe(`n${MAX_FEEDBACK_ENTRIES + 4}`);
  });

  it('survives a storage that refuses writes', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    expect(() => saveFeedbackEntry(entry())).not.toThrow();
    spy.mockRestore();
  });
});

describe('formatFeedbackExport', () => {
  it('prints one readable line per game, with the note below', () => {
    const text = formatFeedbackExport(
      [
        entry({ note: 'Der Shop\nwar unklar' }),
        entry({ id: 'b', result: 'loss', isAI: false, rating: 2, levelId: 'chapter_19' }),
        entry({ id: 'c', result: 'draw', difficulty: undefined, rating: 3 }),
      ],
      '2.2.2'
    );
    const lines = text.split('\n');
    expect(lines[0]).toContain('v2.2.2');
    expect(lines[0]).toContain('3');
    expect(lines[2]).toBe(
      '1) 2026-12-10 14:03 · classic 9×9 · KI medium · Sieg nach 23 Zügen · ★★★★☆'
    );
    expect(lines[3]).toBe('   „Der Shop war unklar“');
    expect(lines[4]).toContain('Level chapter_19');
    expect(lines[4]).toContain('zu zweit');
    expect(lines[4]).toContain('Niederlage');
    expect(lines[4]).toContain('★★☆☆☆');
    expect(lines[5]).toContain('KI —');
    expect(lines[5]).toContain('Remis');
  });
});

describe('feedback card', () => {
  it('ignores a star before any game has ended', async () => {
    vi.resetModules();
    const fresh = await import('../../js/ui/gameFeedback.js');
    mountCard();
    fresh.bindGameFeedback();
    pick(3);
    expect(fresh.loadFeedback()).toEqual([]);
  });

  it('does nothing without its markup', () => {
    document.body.innerHTML = '';
    expect(() => bindGameFeedback()).not.toThrow();
    expect(() => prepareGameFeedback(context)).not.toThrow();
  });

  it('saves on the first star, updates rating and note, and resets per game', () => {
    mountCard();
    bindGameFeedback();
    bindGameFeedback(); // idempotent
    const note = document.getElementById('game-feedback-note') as HTMLTextAreaElement;
    const status = document.getElementById('game-feedback-status')!;
    const copy = document.getElementById('game-feedback-copy')!;

    prepareGameFeedback(context);
    expect(document.getElementById('game-feedback')!.hidden).toBe(false);
    expect(copy.hidden).toBe(true);
    expect(status.textContent).toBe('');

    // Text alone does not create an entry.
    note.value = 'vorher';
    note.dispatchEvent(new Event('input'));
    expect(loadFeedback()).toEqual([]);

    pick(4);
    expect(loadFeedback()).toMatchObject([
      { rating: 4, note: 'vorher', version: '9.9.9', moves: 23 },
    ]);
    expect(status.textContent).toContain('1');
    expect(copy.hidden).toBe(false);

    pick(2);
    note.value = '  Shop unklar ';
    note.dispatchEvent(new Event('input'));
    expect(loadFeedback()).toHaveLength(1);
    expect(loadFeedback()[0]).toMatchObject({ rating: 2, note: 'Shop unklar' });

    prepareGameFeedback({ ...context, result: 'loss' });
    expect(note.value).toBe('');
    expect(document.querySelectorAll('input[name="game-feedback-rating"]:checked')).toHaveLength(0);
    pick(5);
    expect(loadFeedback()).toHaveLength(2);
    expect(loadFeedback()[1].result).toBe('loss');
  });

  it('copies all responses and reports failure', async () => {
    mountCard();
    bindGameFeedback();
    const copy = document.getElementById('game-feedback-copy')!;

    copy.click();
    await Promise.resolve();
    expect(copyText).not.toHaveBeenCalled();

    saveFeedbackEntry(entry());
    copy.click();
    await vi.waitFor(() => expect(showToast).toHaveBeenCalledWith(expect.any(String), 'success'));
    expect(vi.mocked(copyText).mock.calls[0][0]).toContain('★★★★☆');

    vi.mocked(copyText).mockResolvedValueOnce(false);
    copy.click();
    await vi.waitFor(() => expect(showToast).toHaveBeenLastCalledWith(expect.any(String), 'error'));
  });
});
