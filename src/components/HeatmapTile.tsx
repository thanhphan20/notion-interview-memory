'use client';

import { topicStatus, trendOf } from '@/lib/dashboard';
import type { HeatmapTile as Topic } from '@/lib/heatmap';
import Button from './ui/Button';

interface TopicProps {
  tile: Topic;
  onClick: (tag: string) => void;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** One measured topic as a table row. */
export default function HeatmapTile({ tile, onClick }: TopicProps) {
  const { tag, retentionRate, ratingAverageTrend, cardCount, measuredCardCount, status } = tile;
  if (retentionRate === null || status === 'grey') return null;
  const pct = Math.round(retentionRate * 100);
  const { tone, label } = topicStatus(status);
  const trend = trendOf(ratingAverageTrend);
  const explanation = `${tag}: ${pct}% retention — how often your last 3 reviews of a measured card came back "good" or "easy". Based on ${measuredCardCount} of ${plural(cardCount, 'card')} with enough review history.`;

  return (
    <tr className={`topic-row tone-${tone}`} title={explanation}>
      <th scope="row">{tag}</th>
      <td>
        <div className="topic-retention">
          <span className="topic-pct">{pct}%</span>
          <span className="topic-bar" aria-hidden="true">
            <span className="topic-bar-fill" style={{ width: `${pct}%` }} />
          </span>
          <span className="status-badge">{label}</span>
        </div>
      </td>
      <td className="topic-trend">{trend ? `${trend.glyph} ${trend.word}` : '—'}</td>
      <td className="topic-count">{cardCount}</td>
      <td className="topic-action">
        <Button variant="ghost" onClick={() => onClick(tag)} aria-label={`Practice ${tag}`}>
          Practice <span aria-hidden="true">→</span>
        </Button>
      </td>
    </tr>
  );
}

/** A New or In progress topic inside the collapsed line. */
export function ColdTopic({ tile, onClick }: TopicProps) {
  const { tag, totalReviews, cardCount } = tile;
  const state = totalReviews > 0 ? `In progress · ${plural(totalReviews, 'review')}` : 'New';
  return (
    <Button
      variant="secondary"
      className="btn-sm"
      onClick={() => onClick(tag)}
      title={`${tag}: ${plural(cardCount, 'card')}. A card counts once you've reviewed it 3+ times in Practice. Click to practice this topic now.`}
    >
      {tag}
      <span className="cold-state">{state}</span>
    </Button>
  );
}
