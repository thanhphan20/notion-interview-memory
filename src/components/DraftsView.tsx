'use client';

import { useMemo, useState } from 'react';
import Button from './ui/Button';
import TagFilter from './ui/TagFilter';
import { IconMC } from './ui/Icons';
import GenerateMCQsModal from './GenerateMCQsModal';

interface Draft {
  id: number;
  question: string;
  expectedAnswer: string;
  rubric: string[];
  tags: string[];
}

interface DraftsViewProps {
  drafts: Draft[];
  notes: { tags: string[] }[];
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
  onGenerateMCQs: (topics: string[]) => void;
}

export default function DraftsView({ drafts, notes, onApprove, onReject, onGenerateMCQs }: DraftsViewProps) {
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [showGenerateModal, setShowGenerateModal] = useState(false);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const d of drafts) {
      for (const t of d.tags) set.add(t);
    }
    return Array.from(set).sort();
  }, [drafts]);

  const filtered = useMemo(() => {
    if (!filterTag) return drafts;
    return drafts.filter((d) => d.tags.includes(filterTag));
  }, [drafts, filterTag]);

  return (
    <section className="view view-enter">
      <div className="section-heading">
        <div>
          <h2>Draft Approval</h2>
          <p className="muted">Generated questions only enter review after approval.</p>
        </div>
        <Button variant="secondary" onClick={() => setShowGenerateModal(true)}>
          <IconMC /> Generate More MCQs
        </Button>
      </div>
      {showGenerateModal && (
        <GenerateMCQsModal
          notes={notes}
          onCancel={() => setShowGenerateModal(false)}
          onConfirm={(topics) => {
            setShowGenerateModal(false);
            onGenerateMCQs(topics);
          }}
        />
      )}
      <TagFilter tags={allTags} value={filterTag} onChange={setFilterTag} />
      <div>
        {filtered.length > 0 ? (
          filtered.map((draft) => (
            <article className="lib-panel draft" key={draft.id}>
              <h3 className="headline-sm">{draft.question}</h3>
              <p className="body-md">{draft.expectedAnswer}</p>
              {draft.rubric.length > 0 && (
                <ul className="rubric">
                  {draft.rubric.map((point: string, idx: number) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              )}
              <div className="tags">
                {draft.tags.map((tag: string) => (
                  <span key={tag} className="tag">{tag}</span>
                ))}
              </div>
              <div className="actions draft-actions">
                <Button variant="good" onClick={() => onApprove(draft.id)}>Approve</Button>
                <Button variant="danger" onClick={() => onReject(draft.id)}>Reject</Button>
              </div>
            </article>
          ))
        ) : (
          <div className="lib-panel empty-state">
            {filterTag ? (
              <p>No drafts match the filter <strong>{filterTag}</strong>.</p>
            ) : (
              <p>No pending drafts. Sync notes and generate drafts to create practice cards.</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
