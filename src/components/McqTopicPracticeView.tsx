'use client';

import { useMemo } from 'react';
import { FocusExit, FocusScore, FocusTags, FocusWindow, McqSession, type MCQ } from './MCQPracticeView';
import Button from './ui/Button';

interface PracticeSession {
  tag: string;
  mcqs: MCQ[];
}

interface PracticeResult {
  tag: string;
  correct: number;
  total: number;
}

interface McqTopicPracticeViewProps {
  allMcqs: MCQ[];
  session: PracticeSession | null;
  result: PracticeResult | null;
  onStart: (tag: string) => void;
  onComplete: (payload: { answers: { mcqId: number; selectedIndex: number }[] }) => void;
  onChangeTopic: () => void;
  onExit: () => void;
}

export default function McqTopicPracticeView({
  allMcqs,
  session,
  result,
  onStart,
  onComplete,
  onChangeTopic,
  onExit,
}: McqTopicPracticeViewProps) {
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const mcq of allMcqs) {
      for (const tag of mcq.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [allMcqs]);

  if (result) {
    return (
      <FocusWindow title="MCQ Practice">
        <div className="practice-body">
          <FocusTags tags={[result.tag]} />
          <h2 className="practice-question">Practice complete</h2>
          <FocusScore score={result.correct} total={result.total} />
        </div>
        <footer className="practice-actions">
          <div className="focus-secondary-actions">
            <Button type="button" variant="ghost" className="btn-lg" onClick={onExit}>Back</Button>
            <Button type="button" variant="secondary" className="btn-lg" onClick={onChangeTopic}>
              Choose another topic
            </Button>
          </div>
          <Button type="button" className="btn-lg" onClick={() => onStart(result.tag)}>
            Practice {result.tag} again
          </Button>
        </footer>
      </FocusWindow>
    );
  }

  if (session) {
    return (
      <McqSession key={session.tag} title="MCQ Practice" tag={session.tag} mcqs={session.mcqs}
        onComplete={onComplete} onExit={onExit} onChangeTopic={onChangeTopic} />
    );
  }

  return (
    <FocusWindow title="MCQ Practice" header={<FocusExit onExit={onExit} />}>
      {tagCounts.length === 0 ? (
        <div className="empty-state"><p>No MCQs yet. Generate some from your notes first.</p></div>
      ) : (
        <div className="practice-body">
          <h2 className="practice-question">Choose a topic</h2>
          <p className="focus-description">Practice multiple-choice questions at your own pace.</p>
          <div className="focus-topics" role="group" aria-label="Topics">
            {tagCounts.map(([tag, count]) => (
              <Button key={tag} type="button" variant="secondary" onClick={() => onStart(tag)}>
                {tag} <span className="focus-number muted">({count})</span>
              </Button>
            ))}
          </div>
        </div>
      )}
    </FocusWindow>
  );
}
