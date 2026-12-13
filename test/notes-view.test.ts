import { expect, test } from 'bun:test';
import { countQuestions, filterNotes, generateEach, isTicked } from '../src/lib/notes-view';

const notes = [
  { id: 1, title: 'HashMap internals', tags: ['Java'] },
  { id: 2, title: 'Event loop', tags: ['Node'] },
];

test('counts questions per note', () => {
  expect(countQuestions([{ noteId: 1 }, { noteId: 1 }])).toEqual(new Map([[1, 2]]));
});

test('filters by topic chip and by title or topic search', () => {
  expect(filterNotes(notes, 'Node', '').map((n) => n.id)).toEqual([2]);
  expect(filterNotes(notes, null, ' hashmap').map((n) => n.id)).toEqual([1]);
  expect(filterNotes(notes, null, 'node').map((n) => n.id)).toEqual([2]);
  expect(filterNotes(notes, 'Java', 'loop')).toEqual([]);
});

test('no note is ticked until the user ticks it', () => {
  const choices = new Set([2]);
  expect([1, 2].map((id) => isTicked(id, choices))).toEqual([false, true]);
});

test('generates one note at a time and carries on after a failure', async () => {
  const log: string[] = [];
  const result = await generateEach([1, 2, 3], async (id) => {
    log.push(`start ${id}`);
    await Promise.resolve();
    log.push(`end ${id}`);
    if (id === 2) throw new Error('AI down');
    return { drafts: [{}, {}] };
  });
  expect(log).toEqual(['start 1', 'end 1', 'start 2', 'end 2', 'start 3', 'end 3']);
  expect(result).toEqual({ drafts: 4, failed: [{ id: 2, message: 'AI down' }] });
});
