import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { parseRoadmaps } from '../scripts/seed-roadmaps';
import { parseRoadmapContent } from '../src/lib/roadmap-content';

test('extracts the intro, topics and completion criteria from the seeded roadmap source', () => {
  const markdown = readFileSync(new URL('../docs/roadmaps.md', import.meta.url), 'utf8');
  const roadmaps = parseRoadmaps(markdown).map(({ content }) => parseRoadmapContent(content));
  const [sprint, java, concurrency] = roadmaps;

  expect(roadmaps.slice(0, 10).map(({ topics }) => topics.length)).toEqual([9, 8, 8, 12, 9, 13, 16, 5, 6, 8]);
  expect(roadmaps.every(({ doneWhen }) => doneWhen.length > 0)).toBe(true);
  expect(sprint.intro.join(' ')).toContain('Highest value per hour');
  expect(sprint.doneWhen).toBe('All four red items can be answered cold.');
  expect(sprint.topics[0]).toMatchObject({ label: 'Day 1–2', name: 'Node event loop' });
  expect(sprint.topics[0].description).toContain('where microtasks drain, `process.nextTick`');
  expect(sprint.topics[0].description).toStartWith('The six phases');
  expect(java.topics[1]).toMatchObject({ label: '02', name: 'Equality' });
  expect(concurrency.intro).toEqual([]);
  expect(roadmaps[9].topics[1]).toMatchObject({ label: '02', name: 'Answer the second half.' });
  expect(roadmaps[9].topics[1].description).toContain('Restate the second part');
  // Code at the start of a sentence keeps its case.
  expect(java.topics[7].description).toStartWith('`var`, records');
});

test('keeps wrapped paragraphs and unnamed bullets in older or custom notes', () => {
  const content = [
    'A **short** intro',
    'continues here.',
    '',
    'Another paragraph.',
    '+ Review `queue` ordering',
    '  out loud.',
    '* **Day 2 · Explain scheduling** — Use an example.',
    '- **Repeat**',
    '',
    'Done when: You can answer',
    'without notes.',
    '',
    'Ask for feedback.',
  ].join('\r\n');

  expect(parseRoadmapContent(content)).toEqual({
    intro: ['A **short** intro continues here.', 'Another paragraph.'],
    doneWhen: 'You can answer without notes.',
    topics: [
      { label: '01', name: 'Note', description: 'Review `queue` ordering out loud.' },
      { label: 'Day 2', name: 'Explain scheduling', description: 'Use an example.' },
      { label: '03', name: 'Repeat', description: '' },
    ],
    additionalNotes: ['Ask for feedback.'],
  });
});

test('keeps absent completion criteria empty and separates criteria immediately after a bullet', () => {
  expect(parseRoadmapContent('   ')).toEqual({ intro: [], topics: [], doneWhen: '', additionalNotes: [] });
  expect(parseRoadmapContent('- **Topic** — Description.\nDone when: Ready.')).toMatchObject({
    topics: [{ label: '01', name: 'Topic', description: 'Description.' }],
    doneWhen: 'Ready.',
  });
});
