import { describe, expect, test } from 'bun:test';
import { THEME_KEY, themeScript } from '../src/lib/theme';

// Runs the real pre-paint script against fake browser globals.
function boot(saved: string | null, osDark: boolean, storageThrows = false) {
  const root = { dataset: {} as Record<string, string> };
  const localStorage = {
    getItem: (key: string) => {
      if (storageThrows) throw new Error('blocked');
      return key === THEME_KEY ? saved : null;
    },
  };
  const matchMedia = () => ({ matches: osDark });
  new Function('document', 'localStorage', 'matchMedia', themeScript)({ documentElement: root }, localStorage, matchMedia);
  return root.dataset.theme;
}

describe('theme boot script', () => {
  test('first run follows the OS setting', () => {
    expect(boot(null, true)).toBe('dark');
    expect(boot(null, false)).toBe('light');
  });

  test('a remembered choice beats the OS setting', () => {
    expect(boot('light', true)).toBe('light');
    expect(boot('dark', false)).toBe('dark');
  });

  test('ignores junk values and blocked storage', () => {
    expect(boot('blue', false)).toBe('light');
    expect(boot('light', true, true)).toBe('dark');
  });
});
