import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { LOCALE_STORAGE_KEY, readInitialLocale } from '../js/i18nLocale.js';

const guard = readFileSync('public/lang-guard.js', 'utf8');

describe('lang-guard.js entscheidet wie readInitialLocale()', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove('i18n-pending');
  });

  test.each([
    [null, 'de-DE'],
    [null, 'de'],
    [null, 'en-US'],
    [null, 'den'],
    ['de', 'en-US'],
    ['en', 'de-DE'],
    ['fr', 'de-DE'],
    ['fr', 'en-US'],
  ])('gespeichert %s, Browser %s', (saved, language) => {
    if (saved) localStorage.setItem(LOCALE_STORAGE_KEY, saved);
    vi.spyOn(navigator, 'language', 'get').mockReturnValue(language);
    new Function(guard)();
    const hidden = document.documentElement.classList.contains('i18n-pending');
    expect(hidden).toBe(readInitialLocale() !== 'de');
  });

  test('steht als blockierendes Skript im head', () => {
    const head = readFileSync('index.html', 'utf8').split('</head>')[0];
    expect(head).toContain('<script src="lang-guard.js"></script>');
  });
});
