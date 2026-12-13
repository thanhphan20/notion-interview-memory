import { describe, expect, test } from 'bun:test';
import { createPracticeQueue, getPracticeProgress, getRatingAvailability } from '../src/lib/practice-session';

const cards = [
  { id: 1, tags: ['React'] },
  { id: 2, tags: ['SQL', 'Databases'] },
  { id: 3, tags: ['SQL'] },
  { id: 4, tags: ['React'] },
];

describe('practice session', () => {
  test('selects the topic in due order and keeps an unmatched topic empty', () => {
    expect(createPracticeQueue(cards, null)).toEqual(cards);
    expect(createPracticeQueue(cards, 'SQL')).toEqual([cards[1], cards[2]]);
    expect(createPracticeQueue(cards, 'TypeScript')).toEqual([]);
  });

  test('starts a lapse drill with the requested due card', () => {
    expect(createPracticeQueue(cards, null, 3)).toEqual([cards[2], cards[0], cards[1], cards[3]]);
    expect(createPracticeQueue(cards, null, 99)).toEqual(cards);
  });

  test('keeps the total steady and marks saved ratings, the current card, and upcoming cards', () => {
    expect(getPracticeProgress(4, [])).toEqual({
      cardNumber: 1,
      segments: ['current', 'upcoming', 'upcoming', 'upcoming'],
    });
    expect(getPracticeProgress(4, ['again', 'hard'])).toEqual({
      cardNumber: 3,
      segments: ['again', 'hard', 'current', 'upcoming'],
    });
    expect(getPracticeProgress(4, ['again', 'hard', 'good', 'easy'])).toEqual({
      cardNumber: null,
      segments: ['again', 'hard', 'good', 'easy'],
    });
    expect(getPracticeProgress(0, [])).toEqual({ cardNumber: null, segments: [] });
  });

  test('requires both a revealed answer and a written response before grading', () => {
    expect(getRatingAvailability(false, 'An answer')).toBe('hidden');
    expect(getRatingAvailability(true, ' \n ')).toBe('needs-answer');
    expect(getRatingAvailability(true, 'An answer')).toBe('ready');
  });
});
