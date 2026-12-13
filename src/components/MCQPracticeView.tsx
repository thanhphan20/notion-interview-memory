'use client';

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Rating } from '@/lib/scheduler';
import Button from './ui/Button';
import { IconX } from './ui/Icons';

export interface MCQ {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  tags: string[];
}

interface McqAnswer {
  mcqId: number;
  selectedIndex: number;
}

interface DiagnosticSession {
  diagnosticId: number;
  mcqs: MCQ[];
  tag?: string | null;
}

interface DiagnosticResult {
  score: number;
  weaknessReport: {
    entries: { tag: string; wrongCount: number; total: number }[];
    drillTargetTags: string[];
  };
}

interface MCQPracticeViewProps {
  session: DiagnosticSession | null;
  result: DiagnosticResult | null;
  allMcqs: MCQ[];
  onStart: (tag?: string) => void;
  onComplete: (payload: { answers: McqAnswer[] }) => void;
  onDrillTags: (tags: string[]) => void;
  onExit: () => void;
}

interface FocusWindowProps {
  title: string;
  children: ReactNode;
  header?: ReactNode;
}

export function FocusWindow({ title, children, header }: FocusWindowProps) {
  return (
    <section className="practice-view focus-view view-enter" aria-labelledby="focus-title">
      <h1 id="focus-title" className="practice-title">{title}</h1>
      <article className="practice-window">
        {header ? <header className="practice-header">{header}</header> : null}
        {children}
      </article>
    </section>
  );
}

export function FocusExit({ onExit, label = 'Exit' }: { onExit: () => void; label?: string }) {
  return (
    <Button type="button" variant="ghost" className="btn-sm" onClick={onExit}>
      <IconX /> {label}
    </Button>
  );
}

type SegmentStatus = Rating | 'correct' | 'incorrect';

export function FocusProgress({ index, outcomes }: {
  index: number;
  outcomes: (SegmentStatus | undefined)[];
}) {
  const statuses = outcomes.map((outcome, i) => outcome ?? (i === index ? 'current' : 'upcoming'));
  return (
    <div className="practice-progress" role="img"
      aria-label={`Question status in order: ${statuses.join(', ')}`}>
      {statuses.map((status, i) => (
        <span key={i} className="practice-segment" data-status={status}
          title={`Question ${i + 1}: ${status}`} />
      ))}
    </div>
  );
}

export function FocusTimer({ running }: { running: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  const start = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    start.current ??= performance.now();
    const startedAt = start.current;
    const timer = setInterval(() => setElapsed(Math.floor((performance.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [running]);

  const minutes = String(Math.floor(elapsed / 60)).padStart(2, '0');
  const seconds = String(elapsed % 60).padStart(2, '0');

  return <span className="focus-timer" role="timer" aria-label="Elapsed time">{minutes}:{seconds}</span>;
}

export function FocusScore({ score, total }: { score: number; total: number }) {
  return (
    <p className="focus-score">
      <span className="label-sm">Score</span>
      <span className="focus-score-value">{score}<span> / {total}</span></span>
    </p>
  );
}

export function FocusTags({ tags }: { tags: string[] }) {
  return tags.length > 0 ? (
    <div className="tags">
      {tags.map(tag => <span key={tag} className="tag">{tag}</span>)}
    </div>
  ) : null;
}

export function McqOptions({ mcq, selected, onAnswer }: {
  mcq: MCQ;
  selected: number | undefined;
  onAnswer: (index: number) => void;
}) {
  return (
    <div className="focus-options" role="group" aria-label="Answer options">
      {mcq.options.map((option, index) => {
        const status = selected === undefined ? undefined
          : index === mcq.correctIndex ? 'correct'
          : index === selected ? 'incorrect' : undefined;
        return (
          <button key={index} type="button" className="focus-option" data-status={status}
            disabled={selected !== undefined} onClick={() => onAnswer(index)}>
            <span className="focus-option-letter">{String.fromCharCode(65 + index)}</span>
            <span>{option}</span>
            {status ? (
              <span className="focus-option-status">{status === 'correct' ? 'Correct' : 'Your pick · Incorrect'}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function getMcqOutcome(mcq: MCQ, selected: number | undefined) {
  if (selected === undefined) return undefined;
  return selected === mcq.correctIndex ? 'correct' : 'incorrect';
}

export function useAnswerAdvance() {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (advance: () => void) => {
    timer.current = setTimeout(advance, 700);
  };
}

interface McqSessionProps {
  title: string;
  tag?: string | null;
  mcqs: MCQ[];
  timed?: boolean;
  onComplete: (payload: { answers: McqAnswer[] }) => void;
  onExit: () => void;
  onChangeTopic?: () => void;
}

export function McqSession({ title, tag, mcqs, timed, onComplete, onExit, onChangeTopic }: McqSessionProps) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const counter = useRef<HTMLSpanElement>(null);
  const advanceAfterFeedback = useAnswerAdvance();
  const mcq = mcqs[index];

  if (!mcq) {
    return (
      <FocusWindow title={title} header={<FocusExit onExit={onExit} />}>
        <div className="empty-state"><p>No questions are available for this session.</p></div>
      </FocusWindow>
    );
  }

  const selected = answers[mcq.id];
  const outcome = getMcqOutcome(mcq, selected);
  const isLast = index === mcqs.length - 1;

  function answer(selectedIndex: number) {
    if (selected !== undefined) return;
    const nextAnswers = { ...answers, [mcq.id]: selectedIndex };
    setAnswers(nextAnswers);
    counter.current?.focus();
    if (isLast) {
      onComplete({
        answers: Object.entries(nextAnswers).map(([id, selection]) => ({
          mcqId: Number(id),
          selectedIndex: selection,
        })),
      });
    } else {
      advanceAfterFeedback(() => setIndex(i => i + 1));
    }
  }

  return (
    <FocusWindow title={title} header={
      <>
        <FocusExit onExit={onExit} label={timed ? 'Abandon' : 'Exit'} />
        <span ref={counter} tabIndex={-1} className="practice-counter" aria-live="polite">
          Question {index + 1} of {mcqs.length}
        </span>
        {timed ? <FocusTimer running={!isLast || selected === undefined} /> : null}
      </>
    }>
      <FocusProgress index={index} outcomes={mcqs.map(question => getMcqOutcome(question, answers[question.id]))} />
      <div className="practice-body">
        <FocusTags tags={tag ? [tag] : mcq.tags} />
        <h2 className="practice-question">{mcq.question}</h2>
        <McqOptions mcq={mcq} selected={selected} onAnswer={answer} />
        {!timed && outcome && mcq.explanation ? <p className="focus-explanation">{mcq.explanation}</p> : null}
      </div>
      <footer className="practice-actions">
        <p className="focus-instruction" role="status">
          <span className="focus-number">{Object.keys(answers).length}</span> answered · {
            outcome === 'correct' ? 'Correct.' : outcome === 'incorrect' ? 'Incorrect.' : 'Pick the best option.'
          }
        </p>
        {onChangeTopic ? (
          <Button type="button" variant="secondary" className="btn-lg" onClick={onChangeTopic}>Change topic</Button>
        ) : null}
      </footer>
    </FocusWindow>
  );
}

export default function MCQPracticeView({
  session,
  result,
  allMcqs,
  onStart,
  onComplete,
  onDrillTags,
  onExit,
}: MCQPracticeViewProps) {
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [restartingFrom, setRestartingFrom] = useState<number | null>(null);
  const availableTags = useMemo(() => [...new Set(allMcqs.flatMap(mcq => mcq.tags))].sort(), [allMcqs]);

  function restart() {
    setRestartingFrom(session?.diagnosticId ?? null);
    onStart();
  }

  if (result) {
    const { score, weaknessReport } = result;
    const drillCount = weaknessReport.drillTargetTags.length;
    return (
      <FocusWindow title="Diagnostic">
        <div className="practice-body">
          <h2 className="practice-question">Weakness report</h2>
          <FocusScore score={score} total={session?.mcqs.length ?? 15} />
          <section className="focus-breakdown" aria-label="Results by tag">
            <h3>By tag</h3>
            {weaknessReport.entries.length === 0 ? (
              <p className="muted">No tag data.</p>
            ) : (
              <ul>
                {weaknessReport.entries.map(row => {
                  const wrongPct = row.total === 0 ? 0 : Math.round((row.wrongCount / row.total) * 100);
                  const status = wrongPct >= 50 ? 'weak' : wrongPct >= 25 ? 'shaky' : 'strong';
                  return (
                    <li key={row.tag} data-status={status}>
                      <span>{row.tag}</span>
                      <span className="focus-breakdown-count">{row.wrongCount}/{row.total} wrong</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
        <footer className="practice-actions">
          <div className="focus-secondary-actions">
            <Button type="button" variant="ghost" className="btn-lg" onClick={onExit}>Back</Button>
            {drillCount > 0 ? (
              <Button type="button" variant="secondary" className="btn-lg" onClick={restart}>
                Run another diagnostic
              </Button>
            ) : null}
          </div>
          {drillCount > 0 ? (
            <Button type="button" className="btn-lg" onClick={() => onDrillTags(weaknessReport.drillTargetTags)}>
              Drill {drillCount} weak {drillCount === 1 ? 'tag' : 'tags'} now
            </Button>
          ) : (
            <Button type="button" className="btn-lg" onClick={restart}>Run another diagnostic</Button>
          )}
        </footer>
      </FocusWindow>
    );
  }

  if (session) {
    if (session.diagnosticId === restartingFrom) {
      return (
        <FocusWindow title="Diagnostic" header={<FocusExit onExit={onExit} label="Abandon" />}>
          <div className="practice-body"><p role="status">Starting diagnostic…</p></div>
        </FocusWindow>
      );
    }
    return (
      <McqSession key={session.diagnosticId} title="Diagnostic" tag={session.tag} mcqs={session.mcqs}
        timed onComplete={onComplete} onExit={onExit} />
    );
  }

  return (
    <FocusWindow title="Diagnostic" header={<FocusExit onExit={onExit} />}>
      <div className="practice-body">
        <h2 className="practice-question">Find topics to drill</h2>
        <p className="focus-description">
          Answer 15 multiple-choice questions weighted toward weak or stale topics, then get a weakness report.
          Allow about <span className="focus-number">8 min</span>.
        </p>
        {availableTags.length > 0 ? (
          <div className="focus-topic-field">
            <label className="label-sm" htmlFor="diagnostic-topic">Topic</label>
            <select id="diagnostic-topic" value={selectedTag ?? ''}
              onChange={event => setSelectedTag(event.target.value || null)}>
              <option value="">All topics</option>
              {availableTags.map(tag => <option key={tag} value={tag}>{tag}</option>)}
            </select>
          </div>
        ) : null}
      </div>
      <footer className="practice-actions focus-actions-end">
        <Button type="button" className="btn-lg" onClick={() => onStart(selectedTag || undefined)}>
          {selectedTag ? `Start diagnostic: ${selectedTag}` : 'Start diagnostic (all topics)'}
        </Button>
      </footer>
    </FocusWindow>
  );
}
