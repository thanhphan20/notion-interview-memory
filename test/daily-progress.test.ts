import { expect, test } from 'bun:test';
import { dailyProgress } from '../src/lib/daily-progress';

test('counts each card reviewed today once, and not while it is due again', () => {
  const now = new Date(2026, 11, 13, 18, 0);
  const at = (day: number) => new Date(2026, 11, day, 9, 0).toISOString();
  const reviews = [
    { cardId: 1, reviewedAt: at(13) },
    { cardId: 1, reviewedAt: at(13) },
    { cardId: 2, reviewedAt: at(12) }, // yesterday
    { cardId: 3, reviewedAt: at(13) }, // rated Again, due again
  ];
  expect(dailyProgress(reviews, [{ id: 3 }, { id: 4 }], now)).toEqual({ done: 1, total: 3 });
});
