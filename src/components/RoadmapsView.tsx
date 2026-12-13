'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Button from './ui/Button';
import { parseRoadmapContent } from '@/lib/roadmap-content';
import { selectRoadmapNotes } from '@/lib/roadmaps';

interface Note {
  id: number;
  title: string;
  content: string;
  tags: string[];
  sourceUrl?: string;
}

interface RoadmapsViewProps {
  notes: Note[];
  onGenerate: (id: number) => void;
}

function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*.+?\*\*|`.+?`)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    return part;
  });
}

function topicCount(count: number): string {
  return count === 1 ? '1 topic' : `${count} topics`;
}

export default function RoadmapsView({ notes, onGenerate }: RoadmapsViewProps) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const roadmaps = useMemo(() => selectRoadmapNotes(notes).map((note) => ({
    id: note.id,
    key: note.tags.find((tag) => /^R\d+$/.test(tag)),
    title: note.title.replace(/^R\d+\s*[—-]\s*/, ''),
    ...parseRoadmapContent(note.content),
  })), [notes]);

  const selected = roadmaps.find((roadmap) => roadmap.id === selectedId)
    ?? roadmaps.find((roadmap) => roadmap.key === 'R1')
    ?? roadmaps[0];

  return (
    <section className="roadmaps-view view-enter" aria-labelledby="roadmaps-title">
      <header className="section-heading roadmaps-heading">
        <div>
          <h2 id="roadmaps-title">Study roadmaps</h2>
          <p className="muted">Pick a roadmap, work through its topics.</p>
        </div>
      </header>
      {selected ? (
        <div className="roadmaps-layout">
          <nav className="roadmaps-picker" aria-label="Roadmaps">
            {roadmaps.map((roadmap) => (
              <button
                key={roadmap.id}
                type="button"
                className="roadmaps-option"
                aria-pressed={roadmap.id === selected.id}
                onClick={() => setSelectedId(roadmap.id)}
              >
                {roadmap.key ? <span className="roadmaps-key">{roadmap.key}</span> : null}
                <span>
                  <span className="roadmaps-option-title">{roadmap.title}</span>
                  <span className="roadmaps-option-count">{topicCount(roadmap.topics.length)}</span>
                </span>
              </button>
            ))}
          </nav>
          <div className="roadmaps-detail view-enter" key={selected.id}>
            <section className="roadmaps-summary" aria-labelledby="roadmap-title">
              <div className="roadmaps-summary-header">
                <div>
                  <p className="roadmaps-summary-meta">
                    {selected.key ? `${selected.key} · ` : ''}{topicCount(selected.topics.length)}
                  </p>
                  <h3 id="roadmap-title">{selected.title}</h3>
                  {selected.intro.map((paragraph, index) => <p key={index}>{renderInline(paragraph)}</p>)}
                </div>
                <Button type="button" className="roadmaps-generate" onClick={() => onGenerate(selected.id)}>
                  Generate drafts
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </Button>
              </div>
              {selected.doneWhen ? (
                <div className="roadmaps-done">
                  <h4>Done when</h4>
                  <p>{renderInline(selected.doneWhen)}</p>
                </div>
              ) : null}
            </section>
            {selected.topics.length > 0 ? (
              <ul className="roadmaps-topics">
                {selected.topics.map((topic, index) => (
                  <li className="roadmaps-topic" key={index}>
                    <span className="roadmaps-topic-label">{topic.label}</span>
                    <h4>{renderInline(topic.name)}</h4>
                    {topic.description ? <p>{renderInline(topic.description)}</p> : null}
                  </li>
                ))}
              </ul>
            ) : null}
            {selected.additionalNotes.map((paragraph, index) => (
              <p className="roadmaps-additional-note" key={index}>{renderInline(paragraph)}</p>
            ))}
          </div>
        </div>
      ) : (
        <div className="lib-panel empty-state">
          <p>
            No roadmaps loaded yet. Run{' '}
            <code>bun scripts/seed-roadmaps.ts</code> to register the sections in{' '}
            <code>docs/roadmaps.md</code> as notes.
          </p>
        </div>
      )}
    </section>
  );
}
