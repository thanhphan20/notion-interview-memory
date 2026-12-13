import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import Diagnostic from '../src/components/MCQPracticeView';
import McqTopicPractice from '../src/components/McqTopicPracticeView';
import Sidebar from '../src/components/Sidebar';
import Sprint from '../src/components/SprintView';

const noop = () => {};
const mcq = {
  id: 1,
  question: 'Which index supports ordered scans?',
  options: ['Hash', 'B-tree'],
  correctIndex: 1,
  explanation: 'B-trees store keys in order.',
  tags: ['SQL'],
};

test('topic practice shows its question count and shared Practice layout', () => {
  const html = renderToStaticMarkup(
    <McqTopicPractice allMcqs={[mcq]} session={{ tag: 'SQL', mcqs: [mcq] }}
      result={null} onStart={noop} onComplete={noop} onChangeTopic={noop} onExit={noop} />,
  );
  expect(html).toContain('Question 1 of 1');
  for (const section of ['window', 'header', 'progress', 'actions']) {
    expect(html).toContain(`practice-${section}`);
  }
  expect(html).toContain('Change topic');
  expect(html).not.toContain(mcq.explanation);
  expect(html).not.toContain('role="timer"');
});

test('Diagnostic and Sprint show elapsed time during the session', () => {
  const diagnostic = renderToStaticMarkup(
    <Diagnostic allMcqs={[mcq]} session={{ diagnosticId: 1, mcqs: [mcq] }}
      result={null} onStart={noop} onComplete={noop} onDrillTags={noop} onExit={noop} />,
  );
  const sprint = renderToStaticMarkup(
    <Sprint session={{ sprintId: 1, cards: [], mcqs: [mcq] }}
      result={null} onStart={noop} onComplete={noop} onExit={noop} />,
  );
  for (const html of [diagnostic, sprint]) {
    expect(html).toContain('Question 1 of 1');
    expect(html).toContain('role="timer"');
    expect(html).toContain('00:00');
  }
});

test('Sidebar never collapses by itself', () => {
  for (const view of ['practice', 'mcqPractice', 'diagnostic', 'sprint'] as const) {
    const html = renderToStaticMarkup(<Sidebar view={view} onViewChange={noop} draftCount={0} />);
    expect(html).toContain('class="sidebar"');
    expect(html).toContain('aria-expanded="true" aria-label="Collapse sidebar"');
  }
});
