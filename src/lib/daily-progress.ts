/** Cards finished today (local time) out of those plus what is still due. */
export function dailyProgress(
  reviews: { cardId: number; reviewedAt: string }[],
  dueCards: { id: number }[],
  now = new Date(),
) {
  const today = now.toDateString();
  const due = new Set(dueCards.map((card) => card.id));
  const done = new Set(
    reviews
      .filter((r) => !due.has(r.cardId) && new Date(r.reviewedAt).toDateString() === today)
      .map((r) => r.cardId),
  ).size;
  return { done, total: done + due.size };
}
