import type { Rating } from './scheduler';

type PracticeSegment = Rating | 'current' | 'upcoming';

export function createPracticeQueue<T extends { id: number; tags: string[] }>(
  dueCards: readonly T[],
  topic: string | null,
  firstCardId?: number,
): T[] {
  const queue = dueCards.filter(card => topic === null || card.tags.includes(topic));
  const firstIndex = queue.findIndex(card => card.id === firstCardId);
  if (firstIndex > 0) {
    const [firstCard] = queue.splice(firstIndex, 1);
    queue.unshift(firstCard);
  }
  return queue;
}

export function getPracticeProgress(total: number, ratings: readonly Rating[]) {
  const cardNumber = ratings.length < total ? ratings.length + 1 : null;
  const segments = Array.from({ length: total }, (_, index): PracticeSegment =>
    ratings[index] ?? (index + 1 === cardNumber ? 'current' : 'upcoming'),
  );
  return { cardNumber, segments };
}

export function getRatingAvailability(answerRevealed: boolean, answer: string) {
  if (!answerRevealed) return 'hidden';
  return answer.trim() ? 'ready' : 'needs-answer';
}
