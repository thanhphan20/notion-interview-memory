import { expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import DraftsView from '../src/components/DraftsView';
import GenerateMCQsModal from '../src/components/GenerateMCQsModal';

const noop = () => {};

test('draft approval uses the strong button to approve and the weak one to reject', () => {
  const markup = renderToStaticMarkup(
    <DraftsView
      drafts={[{ id: 1, question: 'Q', expectedAnswer: 'A', rubric: [], tags: [] }]}
      notes={[]}
      onApprove={noop}
      onReject={noop}
      onGenerateMCQs={noop}
    />,
  );
  expect(markup).toMatch(/class="btn btn-good"[^>]*>Approve</);
  expect(markup).toMatch(/class="btn btn-danger"[^>]*>Reject</);
});

test('the MCQ generator is a labelled native dialog', () => {
  const markup = renderToStaticMarkup(<GenerateMCQsModal notes={[]} onConfirm={noop} onCancel={noop} />);
  expect(markup).toContain('<dialog class="modal" aria-labelledby="generate-mcqs-title"');
});
