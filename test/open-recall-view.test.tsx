import { expect, test } from 'bun:test';
import type { ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import OpenRecallView from '../src/components/OpenRecallView';

const card = {
  id: 2,
  noteId: 1,
  sourceDraftId: null,
  question: 'What is an index?',
  expectedAnswer: 'A structure for finding rows efficiently.',
  rubric: ['Explain the write overhead.'],
  tags: ['SQL', 'Databases'],
  createdAt: '2026-12-13',
};
const noop = () => {};
const props: ComponentProps<typeof OpenRecallView> = {
  activeCard: card,
  answer: { text: '', revealed: false, critique: null, onChange: noop, onReveal: noop },
  session: { total: 3, ratings: ['again'], dueCards: [card], topic: null, onTopicChange: noop },
  reviewPending: false,
  critiquePending: false,
  onCritique: noop,
  onReview: noop,
  onExit: noop,
};

test('closed practice shows the topic picker and progress without rating controls', () => {
  const markup = renderToStaticMarkup(<OpenRecallView {...props} />);
  expect(markup).toContain('Card 2 of 3');
  expect(markup).toContain('<select aria-label="Practice topic">');
  expect(markup).toContain('All topics');
  expect(markup).toContain('data-status="again"');
  expect(markup).toContain('data-status="current"');
  expect(markup).toContain('data-status="upcoming"');
  expect(markup).toContain('Show answer');
  expect(markup).not.toContain('How well did you recall it?');
  expect(markup).not.toContain(card.expectedAnswer);
});

test('revealed practice replaces Show answer with ratings and keeps the rubric and critique', () => {
  const markup = renderToStaticMarkup(
    <OpenRecallView
      {...props}
      answer={{
        ...props.answer,
        revealed: true,
        critique: {
          summary: 'The definition is correct.',
          suggestedRating: 'hard',
          missingKeyPoints: ['Mention maintenance costs.'],
        },
      }}
    />,
  );
  expect(markup).not.toContain('Show answer');
  expect(markup).toContain('How well did you recall it?');
  for (const rating of ['again', 'hard', 'good', 'easy']) {
    expect(markup).toContain(`btn-${rating}`);
  }
  expect(markup).toContain(card.expectedAnswer);
  expect(markup).toContain(card.rubric[0]);
  expect(markup).toContain('Suggested rating: hard');
  expect(markup).toContain('Mention maintenance costs.');
});
