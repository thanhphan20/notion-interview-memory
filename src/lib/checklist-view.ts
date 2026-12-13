import type { ChecklistItem } from './database';

export interface ChecklistPart {
  key: string;
  title: string;
  done: number;
  total: number;
}

export interface ChecklistGroup {
  key: string;
  items: ChecklistItem[];
  done: number;
  /** Items the source marks as Still open. */
  open: number;
}

function cleanTitle(title: string): string {
  return title.replace(/\s*\([^)]*\)\s*$/, '').replace(/`([^`]+)`/g, '$1');
}

export function partTitle(title: string): string {
  return cleanTitle(title).replace(/^PART\s+\d+\s*[—-]\s*/i, '');
}

export function groupLabels(item: ChecklistItem): { title: string; section: string | null } {
  return {
    title: item.category ?? partTitle(item.sectionTitle),
    // Parts without sections repeat the part title as their section.
    section: item.category && item.sectionTitle !== item.partTitle ? item.sectionTitle : null,
  };
}

function partNumber(partKey: string): number {
  return Number(partKey.replace(/^part-/, '')) || Number.MAX_SAFE_INTEGER;
}

export function summarizeParts(items: ChecklistItem[]): ChecklistPart[] {
  const parts = new Map<string, ChecklistPart>();
  for (const item of items) {
    let part = parts.get(item.partKey);
    if (!part) {
      part = { key: item.partKey, title: partTitle(item.partTitle), done: 0, total: 0 };
      parts.set(item.partKey, part);
    }
    part.total++;
    if (item.done) part.done++;
  }
  return [...parts.values()].sort((a, b) => partNumber(a.key) - partNumber(b.key));
}

export function groupItems(items: ChecklistItem[]): ChecklistGroup[] {
  const groups = new Map<string, ChecklistGroup>();
  for (const item of items) {
    const key = [item.partKey, item.sectionTitle, item.category ?? ''].join('\u001f');
    let group = groups.get(key);
    if (!group) {
      group = { key, items: [], done: 0, open: 0 };
      groups.set(key, group);
    }
    group.items.push(item);
    if (item.done) group.done++;
    if (item.sourceStatus === '🔴') group.open++;
  }
  return [...groups.values()];
}

export function searchItems(items: ChecklistItem[], query: string): ChecklistItem[] {
  const needle = query.trim().toLowerCase();
  return items.filter((item) =>
    [item.sourceText, item.partTitle, item.sectionTitle, item.category ?? '', ...item.claimFlags]
      .join(' ')
      .toLowerCase()
      .includes(needle),
  );
}
