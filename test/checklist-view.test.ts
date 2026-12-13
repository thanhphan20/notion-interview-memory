import { expect, test } from 'bun:test';
import type { ChecklistItem } from '../src/lib/database';
import { groupItems, groupLabels, partTitle, searchItems, summarizeParts } from '../src/lib/checklist-view';

function item(patch: Partial<ChecklistItem>): ChecklistItem {
  return {
    id: 1,
    itemKey: 'k',
    partKey: 'part-1',
    partTitle: 'PART 1 — Core (full syllabus)',
    sectionTitle: '1. Java Core',
    category: 'Collections',
    ordinal: 1,
    sourceText: 'HashMap internals',
    sourceStatus: null,
    claimFlags: [],
    done: false,
    takeaway: '',
    importedAt: '',
    updatedAt: '',
    archivedAt: null,
    ...patch,
  };
}

test('parts are ordered by number with done and total counts', () => {
  const parts = summarizeParts([
    item({ partKey: 'part-10' }),
    item({ partKey: 'part-2', done: true }),
    item({ partKey: 'part-2' }),
  ]);
  expect(parts.map(({ key, done, total }) => [key, done, total])).toEqual([['part-2', 1, 2], ['part-10', 0, 1]]);
});

test('groups split by part, section and category, counting done and Still open items', () => {
  const groups = groupItems([
    item({ id: 1, done: true, sourceStatus: '🔴' }),
    item({ id: 2, sourceStatus: '🔴' }),
    item({ id: 3, sourceStatus: '🟡' }),
    item({ id: 4, category: 'Generics' }),
    item({ id: 5, category: null }),
  ]);
  expect(groups.map((group) => [group.items.map((entry) => entry.id), group.done, group.open])).toEqual([
    [[1, 2, 3], 1, 2],
    [[4], 0, 0],
    [[5], 0, 0],
  ]);
  expect(new Set(groups.map((group) => group.key)).size).toBe(3);
});

test('search covers text, titles, category and claim flags, ignoring case and outer spaces', () => {
  const items = [
    item({ id: 1 }),
    item({ id: 2, sourceText: 'Event loop', sectionTitle: '3. Node.js Core', category: null, claimFlags: ['JD'] }),
  ];
  const ids = (query: string) => searchItems(items, query).map((entry) => entry.id);
  expect(ids('  hashMAP ')).toEqual([1]);
  expect(ids('node.js')).toEqual([2]);
  expect(ids('collections')).toEqual([1]);
  expect(ids('jd')).toEqual([2]);
  expect(ids('full syllabus')).toEqual([1, 2]);
  expect(ids('zzz')).toEqual([]);
});

test('labels drop part prefixes, trailing notes and backticks, and never repeat themselves', () => {
  expect(partTitle('PART 2 — Weak spots (status from `question-bank.md`)')).toBe('Weak spots');
  expect(groupLabels(item({}))).toEqual({ title: 'Collections', section: '1. Java Core' });
  expect(groupLabels(item({ category: null }))).toEqual({ title: '1. Java Core', section: null });
  const flat = 'PART 3 — Pipeline items (from JDs)';
  expect(groupLabels(item({ partTitle: flat, sectionTitle: flat, category: 'Decisions' })))
    .toEqual({ title: 'Decisions', section: null });
  expect(groupLabels(item({ partTitle: flat, sectionTitle: flat, category: null })))
    .toEqual({ title: 'Pipeline items', section: null });
});
