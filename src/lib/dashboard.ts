import type { HeatmapTile } from './heatmap';

export type Tone = 'weak' | 'shaky' | 'strong';

const STATUS = {
  red: { tone: 'weak', label: 'Weak' },
  yellow: { tone: 'shaky', label: 'Shaky' },
  green: { tone: 'strong', label: 'Strong' },
} as const;

export function topicStatus(status: keyof typeof STATUS) {
  return STATUS[status];
}

/** Measured topics weakest first; cold (New and In progress) topics set aside. */
export function splitTopics(tiles: HeatmapTile[]) {
  const measured: HeatmapTile[] = [];
  const cold: HeatmapTile[] = [];
  const counts: Record<Tone, number> = { weak: 0, shaky: 0, strong: 0 };
  for (const tile of tiles) {
    if (tile.isColdTag || tile.status === 'grey') {
      cold.push(tile);
    } else {
      measured.push(tile);
      counts[STATUS[tile.status].tone] += 1;
    }
  }
  measured.sort((a, b) => a.retentionRate! - b.retentionRate!);
  return { measured, cold, counts };
}

export function previewDue<T>(queue: T[]): T[] {
  return queue.slice(0, 3);
}

export function trendOf(trend: number | null) {
  if (trend === null) return null;
  if (trend > 0.05) return { glyph: '↑', word: 'improving' };
  if (trend < -0.05) return { glyph: '↓', word: 'declining' };
  return { glyph: '→', word: 'stable' };
}

/** "2026-12-31" -> "Dec 31". */
export function formatShortDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
