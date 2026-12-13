import { describe, expect, test } from 'bun:test';
import { formatShortDate, previewDue, splitTopics, topicStatus, trendOf } from '../src/lib/dashboard';
import type { HeatmapTile } from '../src/lib/heatmap';

function tile(tag: string, retentionRate: number | null, status: HeatmapTile['status']): HeatmapTile {
  return {
    tag,
    retentionRate,
    status,
    isColdTag: status === 'grey',
    ratingAverageTrend: null,
    cardCount: 1,
    measuredCardCount: status === 'grey' ? 0 : 1,
    totalReviews: status === 'grey' ? 1 : 3,
  };
}

describe('dashboard view logic', () => {
  test('maps heatmap status to the design labels', () => {
    expect(topicStatus('red')).toEqual({ tone: 'weak', label: 'Weak' });
    expect(topicStatus('yellow')).toEqual({ tone: 'shaky', label: 'Shaky' });
    expect(topicStatus('green')).toEqual({ tone: 'strong', label: 'Strong' });
  });

  test('sorts measured topics weakest first and collapses cold ones', () => {
    const tiles = [
      tile('c', 0.9, 'green'),
      tile('new', null, 'grey'),
      tile('a', 0.2, 'red'),
      tile('b', 0.6, 'yellow'),
      tile('d', 0.4, 'red'),
    ];
    const { measured, cold, counts } = splitTopics(tiles);
    expect(measured.map((t) => t.tag)).toEqual(['a', 'd', 'b', 'c']);
    expect(cold.map((t) => t.tag)).toEqual(['new']);
    expect(counts).toEqual({ weak: 2, shaky: 1, strong: 1 });
    expect(tiles[0].tag).toBe('c'); // input untouched
  });

  test('previews only the first 3 due questions', () => {
    expect(previewDue([1, 2, 3, 4, 5])).toEqual([1, 2, 3]);
    expect(previewDue([1])).toEqual([1]);
  });

  test('describes the trend in words', () => {
    expect(trendOf(0.5)).toEqual({ glyph: '↑', word: 'improving' });
    expect(trendOf(-0.5)).toEqual({ glyph: '↓', word: 'declining' });
    expect(trendOf(0.05)).toEqual({ glyph: '→', word: 'stable' });
    expect(trendOf(null)).toBeNull();
  });

  test('formats the interview date without timezone drift', () => {
    expect(formatShortDate('2026-12-31')).toBe('Dec 31');
    expect(formatShortDate('2027-01-01')).toBe('Jan 1');
  });
});
