'use client';

import TagFilter from './ui/TagFilter';
import { useMemo, useState } from 'react';
import HistorySummary from './HistorySummary';
import { IconCheck, IconX } from './ui/Icons';

interface Review {
  id: number;
  rating: string;
  userAnswer: string;
  aiFeedback?: { summary: string };
  reviewedAt: string;
  tags?: string[];
}

interface MCQReview {
  id: number;
  mcqId: number;
  question: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number;
  correct: boolean;
  reviewedAt: string;
  tags?: string[];
}

interface HistoryViewProps {
  reviews: Review[];
  mcqReviews?: MCQReview[];
}

type ReviewType = 'all' | 'card' | 'mcq';

const TYPE_FILTERS: [ReviewType, string][] = [
  ['all', 'All'],
  ['card', 'Open Recall'],
  ['mcq', 'Multiple Choice'],
];

export default function HistoryView({ reviews, mcqReviews = [] }: HistoryViewProps) {
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<ReviewType>('all');

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const r of reviews) {
      for (const t of (r.tags || [])) set.add(t);
    }
    for (const m of mcqReviews) {
      for (const t of (m.tags || [])) set.add(t);
    }
    return Array.from(set).sort();
  }, [reviews, mcqReviews]);

  const filtered = useMemo(() => {
    let entries: { type: 'card' | 'mcq'; reviewedAt: string; data: any }[] = [
      ...reviews.map((r) => ({ type: 'card' as const, reviewedAt: r.reviewedAt, data: r })),
      ...mcqReviews.map((r) => ({ type: 'mcq' as const, reviewedAt: r.reviewedAt, data: r })),
    ];
    if (filterType !== 'all') {
      entries = entries.filter((e) => e.type === filterType);
    }
    if (filterTag) {
      entries = entries.filter((e) => {
        const tags = e.type === 'card' ? (e.data as Review).tags : (e.data as MCQReview).tags;
        return tags && tags.includes(filterTag);
      });
    }
    entries.sort((a, b) => new Date(b.reviewedAt).getTime() - new Date(a.reviewedAt).getTime());
    return entries;
  }, [reviews, mcqReviews, filterType, filterTag]);

  return (
    <section className="view view-enter">
      <div className="section-heading">
        <div>
          <h2>Review History</h2>
          <p className="muted">Recent answers, ratings, and feedback.</p>
        </div>
      </div>

      <HistorySummary reviews={reviews} mcqReviews={mcqReviews} />

      <div className="tags lib-filters">
        {TYPE_FILTERS.map(([type, label]) => (
          <button
            key={type}
            className={`tag-filter ${filterType === type ? 'active' : ''}`}
            aria-pressed={filterType === type}
            onClick={() => setFilterType(type)}
          >
            {label}
          </button>
        ))}
      </div>
      <TagFilter tags={allTags} value={filterTag} onChange={setFilterTag} />

      {filtered.length > 0 ? (
        <div className="lib-panel">
          <table className="lib-table">
            <thead>
              <tr>
                <th scope="col">Result</th>
                <th scope="col">Answer</th>
                <th scope="col">Reviewed</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => {
                if (entry.type === 'mcq') {
                  const m = entry.data as MCQReview;
                  return (
                    <tr key={`mcq-${m.id}`}>
                      <td>
                        <span className={`rating-badge ${m.correct ? 'good' : 'again'}`}>
                          {m.correct ? 'Correct' : 'Incorrect'}
                        </span>
                      </td>
                      <td>
                        <p className="history-question">{m.question}</p>
                        {m.options.map((opt: string, idx: number) => {
                          let cls = '';
                          if (idx === m.correctIndex) cls = 'mcq-opt-history-correct';
                          else if (idx === m.selectedIndex) cls = 'mcq-opt-history-wrong';
                          return (
                            <p key={idx} className={`mcq-opt-history ${cls}`}>
                              {idx === m.correctIndex ? <IconCheck /> : idx === m.selectedIndex ? <IconX /> : <span className="mcq-letter-history">{String.fromCharCode(65 + idx)}</span>}
                              {' '}{opt}
                            </p>
                          );
                        })}
                      </td>
                      <td className="history-date">{new Date(m.reviewedAt).toLocaleString()}</td>
                    </tr>
                  );
                }
                const review = entry.data as Review;
                return (
                  <tr key={review.id}>
                    <td>
                      <span className={`rating-badge ${review.rating}`}>
                        {review.rating}
                      </span>
                    </td>
                    <td>
                      <p>{review.userAnswer}</p>
                      {review.aiFeedback && (
                        <p className="muted">AI: {review.aiFeedback.summary}</p>
                      )}
                    </td>
                    <td className="history-date">{new Date(review.reviewedAt).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="lib-panel empty-state">
          <p>No reviews yet. Practice cards to see your history here.</p>
        </div>
      )}
    </section>
  );
}
