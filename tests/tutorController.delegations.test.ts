/**
 * TutorController coverage — the delegation pass-throughs and the
 * 300-ms debounce callback. The delegate modules are mocked with an
 * importOriginal spread (only the functions under test are stubbed),
 * so the real module graphs still load.
 */
import { describe, test, expect, vi, afterEach } from 'vitest';

vi.mock('../js/ui.js', () => ({
  showToast: vi.fn(),
  showModal: vi.fn(),
  renderBoard: vi.fn(),
  getPieceText: vi.fn(() => 'P'),
  showMoveQuality: vi.fn(),
  updateStatus: vi.fn(),
  closeModal: vi.fn(),
  updateMoveHistoryUI: vi.fn(),
}));

vi.mock('../js/tutor/HintGenerator.js', async io => ({
  ...(await io()),
  getTutorHints: vi.fn().mockResolvedValue([]),
  showTutorSuggestions: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../js/tutor/MoveAnalyzer.js', async io => ({
  ...(await io()),
  buildTutorSummary: vi.fn(() => 'SUMMARY'),
  showTutorMoveFeedback: vi.fn(),
  analyzePlayerMovePreExecution: vi.fn().mockResolvedValue(null),
}));

const { TutorController } = await import('../js/tutorController.js');
const { getTutorHints, showTutorSuggestions } = await import('../js/tutor/HintGenerator.js');
const { buildTutorSummary, showTutorMoveFeedback, analyzePlayerMovePreExecution } =
  await import('../js/tutor/MoveAnalyzer.js');

function makeTutor() {
  const game: any = {
    board: Array(9)
      .fill(null)
      .map(() => Array(9).fill(null)),
    bestMoves: [],
  };
  return { game, tutor: new TutorController(game) };
}

describe('TutorController delegations + debounce', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  test('buildTutorSummary delegiert an MoveAnalyzer', () => {
    const { tutor } = makeTutor();
    const analysis: any = { category: 'good' };
    expect(tutor.buildTutorSummary(analysis)).toBe('SUMMARY');
    expect(buildTutorSummary).toHaveBeenCalledWith(analysis);
  });

  test('showTutorMoveFeedback delegiert an MoveAnalyzer', () => {
    const { tutor } = makeTutor();
    const analysis: any = { category: 'blunder' };
    tutor.showTutorMoveFeedback(analysis);
    expect(showTutorMoveFeedback).toHaveBeenCalledWith(analysis);
  });

  test('analyzePlayerMovePreExecution delegiert mit game', async () => {
    const { game, tutor } = makeTutor();
    const move = { from: { r: 6, c: 4 }, to: { r: 4, c: 4 } };
    await expect(tutor.analyzePlayerMovePreExecution(move)).resolves.toBeNull();
    expect(analyzePlayerMovePreExecution).toHaveBeenCalledWith(game, move);
  });

  test('debouncedGetTutorHints lädt Hints und zeigt Vorschläge', async () => {
    vi.useFakeTimers();
    const { game, tutor } = makeTutor();

    tutor.debouncedGetTutorHints();
    await vi.advanceTimersByTimeAsync(300);

    expect(getTutorHints).toHaveBeenCalledWith(game, tutor);
    expect(showTutorSuggestions).toHaveBeenCalledWith(game);
  });
});
