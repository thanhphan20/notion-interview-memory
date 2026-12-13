'use client';

import { useCallback, useMemo, useRef } from 'react';
import type { AnswerCritique } from '@/lib/ai';
import type { Card } from '@/lib/database';
import { getPracticeProgress, getRatingAvailability } from '@/lib/practice-session';
import type { Rating } from '@/lib/scheduler';
import Button from './ui/Button';
import { IconCritique, IconEye, IconX } from './ui/Icons';

const ratingLabels = {
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
} satisfies Record<Rating, string>;

const ratings = Object.keys(ratingLabels) as Rating[];

interface OpenRecallViewProps {
  activeCard: Card | null;
  answer: {
    text: string;
    revealed: boolean;
    critique: AnswerCritique | null;
    onChange: (text: string) => void;
    onReveal: () => void;
  };
  session: {
    total: number;
    ratings: Rating[];
    dueCards: Card[];
    topic: string | null;
    onTopicChange: (topic: string | null) => void;
  };
  reviewPending: boolean;
  critiquePending: boolean;
  onCritique: () => void;
  onReview: (rating: Rating) => void;
  onExit: () => void;
}

export default function OpenRecallView({
  activeCard,
  answer,
  session,
  reviewPending,
  critiquePending,
  onCritique,
  onReview,
  onExit,
}: OpenRecallViewProps) {
  const { total, ratings: sessionRatings, dueCards, topic, onTopicChange } = session;
  const topics = useMemo(() => {
    const unique = new Set(dueCards.flatMap(card => card.tags));
    if (topic !== null) unique.add(topic);
    return Array.from(unique).sort();
  }, [dueCards, topic]);
  const { cardNumber, segments } = useMemo(
    () => getPracticeProgress(total, sessionRatings),
    [total, sessionRatings],
  );
  const counterRef = useRef<HTMLSpanElement>(null);
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const focusExpectedAnswer = useCallback((heading: HTMLHeadingElement | null) => {
    heading?.focus();
  }, []);
  const ratingAvailability = getRatingAvailability(answer.revealed, answer.text);

  function handleRating(rating: Rating) {
    if (ratingAvailability === 'needs-answer') {
      answerRef.current?.focus();
    } else {
      counterRef.current?.focus();
    }
    onReview(rating);
  }

  return (
    <article className="practice-window" data-revealed={answer.revealed} aria-label="Practice session">
      <header className="practice-header">
        <Button type="button" variant="ghost" className="btn-sm" onClick={onExit}>
          <IconX /> Exit
        </Button>
        <span ref={counterRef} className="practice-counter" tabIndex={-1} aria-live="polite">
          {cardNumber !== null ? `Card ${cardNumber} of ${total}` : total > 0 ? 'Session complete' : null}
        </span>
        <select
          aria-label="Practice topic"
          value={topic ?? ''}
          onChange={event => onTopicChange(event.target.value || null)}
          disabled={reviewPending}
        >
          <option value="">All topics</option>
          {topics.map(tag => <option key={tag} value={tag}>{tag}</option>)}
        </select>
      </header>

      {segments.length > 0 ? (
        <div
          className="practice-progress"
          role="img"
          aria-label={sessionRatings.length
            ? `Ratings in order: ${sessionRatings.map(rating => ratingLabels[rating]).join(', ')}`
            : 'No cards rated yet'}
        >
          {segments.map((segment, index) => (
            <span
              key={index}
              className="practice-segment"
              data-status={segment}
              title={`Card ${index + 1}: ${segment === 'current' || segment === 'upcoming' ? segment : ratingLabels[segment]}`}
            />
          ))}
        </div>
      ) : null}

      {activeCard ? (
        <>
          <div className="practice-body">
            {activeCard.tags.length > 0 ? (
              <div className="tags">
                {activeCard.tags.map(tag => <span key={tag} className="tag">{tag}</span>)}
              </div>
            ) : null}
            <h2 className="practice-question">{activeCard.question}</h2>

            <div className="practice-answers">
              <div className="practice-response">
                <label className="label-sm" htmlFor="practice-answer">Your answer</label>
                <textarea
                  id="practice-answer"
                  ref={answerRef}
                  placeholder="Answer as if an interviewer asked you this question."
                  value={answer.text}
                  onChange={event => answer.onChange(event.target.value)}
                  readOnly={reviewPending}
                />
              </div>
              {answer.revealed ? (
                <section className="practice-answer-key" aria-labelledby="practice-expected">
                  <div>
                    <h3 id="practice-expected" tabIndex={-1} ref={focusExpectedAnswer}>Expected answer</h3>
                    <p>{activeCard.expectedAnswer}</p>
                  </div>
                  <div>
                    <h3>Rubric</h3>
                    <ul>
                      {activeCard.rubric.map((point, index) => <li key={index}>{point}</li>)}
                    </ul>
                  </div>
                </section>
              ) : null}
            </div>

            <div aria-live="polite" className="practice-feedback">
              {answer.critique ? (
                <section className="practice-critique">
                  <h3>AI critique <span>· Suggested rating: {answer.critique.suggestedRating}</span></h3>
                  <p>{answer.critique.summary}</p>
                  {answer.critique.missingKeyPoints.length > 0 ? (
                    <ul>
                      {answer.critique.missingKeyPoints.map((point, index) => <li key={index}>{point}</li>)}
                    </ul>
                  ) : null}
                </section>
              ) : null}
            </div>
          </div>

          <footer className="practice-actions">
            <Button
              type="button"
              variant="secondary"
              className="btn-lg"
              onClick={onCritique}
              disabled={critiquePending || reviewPending}
            >
              <IconCritique /> {critiquePending ? 'Requesting critique…' : 'AI critique'}
            </Button>
            {ratingAvailability !== 'hidden' ? (
              <div className="practice-ratings" role="group" aria-labelledby="practice-rating-label">
                <span id="practice-rating-label">How well did you recall it?</span>
                {ratings.map(rating => (
                  <Button
                    key={rating}
                    type="button"
                    variant={rating}
                    className="btn-lg"
                    onClick={() => handleRating(rating)}
                    disabled={reviewPending}
                  >
                    {ratingLabels[rating]}
                  </Button>
                ))}
              </div>
            ) : (
              <Button type="button" className="btn-lg practice-reveal" onClick={answer.onReveal}>
                <IconEye /> Show answer
              </Button>
            )}
          </footer>
        </>
      ) : (
        <div className="empty-state">
          <p>No cards are due. Approve drafts or come back when scheduled cards are ready.</p>
        </div>
      )}
    </article>
  );
}
