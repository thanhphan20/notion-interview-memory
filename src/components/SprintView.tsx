'use client';

import { useMemo, useRef, useState } from 'react';
import type { Rating } from '@/lib/scheduler';
import {
  FocusExit, FocusProgress, FocusScore, FocusTags, FocusTimer, FocusWindow, McqOptions,
  getMcqOutcome, useAnswerAdvance, type MCQ,
} from './MCQPracticeView';
import Button from './ui/Button';
import { IconEye } from './ui/Icons';

interface SprintCard {
  id: number;
  question: string;
  expectedAnswer: string;
  tags: string[];
}

type SprintItem = { kind: 'card'; card: SprintCard } | { kind: 'mcq'; mcq: MCQ };

interface SprintSession {
  sprintId: number;
  cards: SprintCard[];
  mcqs: MCQ[];
}

interface SprintResult {
  score: number;
  tagBreakdown: { tag: string; score: number; total: number }[];
}

interface SprintSubmission {
  ratings: { cardId: number; rating: Rating; elapsedSeconds: number }[];
  mcqAnswers: { mcqId: number; selectedIndex: number; correct: boolean }[];
}

interface SprintViewProps {
  session: SprintSession | null;
  result: SprintResult | null;
  onStart: () => void;
  onComplete: (payload: SprintSubmission) => void;
  onExit: () => void;
}

const ratingLabels = {
  again: 'Again',
  hard: 'Hard',
  good: 'Good',
  easy: 'Easy',
} satisfies Record<Rating, string>;

const ratingOptions = Object.keys(ratingLabels) as Rating[];

function interleave(cards: SprintCard[], mcqs: MCQ[]): SprintItem[] {
  const items: SprintItem[] = [];
  const max = Math.max(cards.length, mcqs.length);
  for (let i = 0; i < max; i++) {
    if (i < cards.length) items.push({ kind: 'card', card: cards[i] });
    if (i < mcqs.length) items.push({ kind: 'mcq', mcq: mcqs[i] });
  }
  return items;
}

function ActiveSprint({ session, onComplete, onExit }: {
  session: SprintSession;
  onComplete: SprintViewProps['onComplete'];
  onExit: () => void;
}) {
  const items = useMemo(() => interleave(session.cards, session.mcqs), [session.cards, session.mcqs]);
  const [index, setIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<number, Rating>>({});
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, number>>({});
  const [showKey, setShowKey] = useState(false);
  const counter = useRef<HTMLSpanElement>(null);
  const advanceAfterFeedback = useAnswerAdvance();

  const item = items[index];
  if (!item) {
    return (
      <FocusWindow title="Sprint" header={<FocusExit onExit={onExit} />}>
        <div className="empty-state"><p>No questions are available for this sprint.</p></div>
      </FocusWindow>
    );
  }

  const currentCard = item.kind === 'card' ? item.card : null;
  const currentMCQ = item.kind === 'mcq' ? item.mcq : null;
  const question = item.kind === 'card' ? item.card : item.mcq;
  const selected = currentMCQ ? mcqAnswers[currentMCQ.id] : undefined;
  const outcome = currentMCQ ? getMcqOutcome(currentMCQ, selected) : undefined;
  const isLast = index === items.length - 1;
  const finalItemAnswered = isLast && (currentCard ? ratings[currentCard.id] !== undefined : selected !== undefined);

  function submit(finalRatings: Record<number, Rating>, finalMCQAnswers: Record<number, number>) {
    const ratingsPayload = Object.entries(finalRatings).map(([cardId, rating]) => ({
      cardId: Number(cardId),
      rating,
      elapsedSeconds: 0,
    }));
    const mcqPayload = Object.entries(finalMCQAnswers).map(([mcqId, selectedIndex]) => {
      const mcq = session.mcqs.find(question => question.id === Number(mcqId));
      return {
        mcqId: Number(mcqId),
        selectedIndex,
        correct: mcq?.correctIndex === selectedIndex,
      };
    });
    onComplete({ ratings: ratingsPayload, mcqAnswers: mcqPayload });
  }

  function rateCard(rating: Rating) {
    if (!currentCard) return;
    const nextRatings = { ...ratings, [currentCard.id]: rating };
    setRatings(nextRatings);
    setShowKey(false);
    counter.current?.focus();
    if (isLast) {
      submit(nextRatings, mcqAnswers);
    } else {
      setIndex(i => i + 1);
    }
  }

  function answerMCQ(optionIdx: number) {
    if (!currentMCQ || selected !== undefined) return;
    const nextAnswers = { ...mcqAnswers, [currentMCQ.id]: optionIdx };
    setMcqAnswers(nextAnswers);
    counter.current?.focus();
    if (isLast) {
      submit(ratings, nextAnswers);
    } else {
      advanceAfterFeedback(() => setIndex(i => i + 1));
    }
  }

  return (
    <FocusWindow title="Sprint" header={
      <>
        <FocusExit onExit={onExit} label="Abandon" />
        <span ref={counter} tabIndex={-1} className="practice-counter" aria-live="polite">
          Question {index + 1} of {items.length}
        </span>
        <FocusTimer running={!finalItemAnswered} />
      </>
    }>
      <FocusProgress index={index} outcomes={items.map(entry => entry.kind === 'card'
        ? ratings[entry.card.id] : getMcqOutcome(entry.mcq, mcqAnswers[entry.mcq.id]))} />
      <div className="practice-body">
        <p className="label-sm muted">{currentCard ? 'Open recall' : 'Multiple choice'}</p>
        <FocusTags tags={question.tags} />
        <h2 className="practice-question">{question.question}</h2>
        {currentCard && showKey ? (
          <section className="practice-answer-key" aria-labelledby="sprint-expected">
            <div>
              <h3 id="sprint-expected">Expected answer</h3>
              <p>{currentCard.expectedAnswer}</p>
            </div>
          </section>
        ) : null}
        {currentMCQ ? <McqOptions mcq={currentMCQ} selected={selected} onAnswer={answerMCQ} /> : null}
      </div>
      <footer className="practice-actions">
        {currentCard ? (
          <>
            <Button type="button" variant="secondary" className="btn-lg" aria-expanded={showKey}
              onClick={() => setShowKey(shown => !shown)}>
              <IconEye /> {showKey ? 'Hide answer' : 'Show answer'}
            </Button>
            <div className="practice-ratings" role="group" aria-labelledby="sprint-rating-label">
              <span id="sprint-rating-label">How well did you recall it?</span>
              {ratingOptions.map(rating => (
                <Button key={rating} type="button" variant={rating} className="btn-lg" onClick={() => rateCard(rating)}>
                  {ratingLabels[rating]}
                </Button>
              ))}
            </div>
          </>
        ) : (
          <p className="focus-instruction" role="status">
            {outcome === 'correct' ? 'Correct.' : outcome === 'incorrect' ? 'Incorrect.' : 'Pick the best option.'}
          </p>
        )}
      </footer>
    </FocusWindow>
  );
}

export default function SprintView({ session, result, onStart, onComplete, onExit }: SprintViewProps) {
  if (result) {
    return (
      <FocusWindow title="Sprint">
        <div className="practice-body">
          <h2 className="practice-question">Sprint complete</h2>
          <FocusScore score={result.score} total={20} />
          <section className="focus-breakdown" aria-label="Results by tag">
            <h3>By tag</h3>
            <ul>
              {result.tagBreakdown.map(row => (
                <li key={row.tag}>
                  <span>{row.tag}</span>
                  <span className="focus-breakdown-count">{row.score}/{row.total}</span>
                </li>
              ))}
            </ul>
          </section>
          <p className="focus-description">Your ratings updated the review schedule. This score counts toward your sprint average.</p>
        </div>
        <footer className="practice-actions">
          <Button type="button" variant="ghost" className="btn-lg" onClick={onExit}>Back to dashboard</Button>
          <Button type="button" className="btn-lg" onClick={onStart}>Run another sprint</Button>
        </footer>
      </FocusWindow>
    );
  }

  if (session) {
    return <ActiveSprint key={session.sprintId} session={session} onComplete={onComplete} onExit={onExit} />;
  }

  return (
    <FocusWindow title="Sprint" header={<FocusExit onExit={onExit} />}>
      <div className="practice-body">
        <h2 className="practice-question">Run a timed benchmark</h2>
        <p className="focus-description">
          Answer 20 questions split evenly between open recall and multiple choice, weighted toward weak and shaky topics.
          Your ratings update the review schedule.
        </p>
      </div>
      <footer className="practice-actions focus-actions-end">
        <Button type="button" className="btn-lg" onClick={onStart}>Start sprint</Button>
      </footer>
    </FocusWindow>
  );
}
