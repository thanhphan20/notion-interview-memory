'use client';

import { useMemo, useState } from 'react';
import Button from './ui/Button';
import { isRoadmapNote } from '@/lib/roadmaps';
import { countQuestions, filterNotes, isTicked } from '@/lib/notes-view';

interface Note {
  id: number;
  title: string;
  content: string;
  tags: string[];
  sourceUrl?: string;
}

interface NotesViewProps {
  notes: Note[];
  mcqs: { noteId: number }[];
  onGenerate: (id: number) => void;
  onGenerateMany: (ids: number[]) => Promise<void>;
  onGenerateAll: () => void;
  onSync: () => void;
}

const openAsModal = (dialog: HTMLDialogElement | null) => {
  if (dialog && !dialog.open) dialog.showModal();
};

const questionLabel = (count: number) => (count ? `${count} question${count === 1 ? '' : 's'}` : 'No questions');

export default function NotesView({ notes, mcqs, onGenerate, onGenerateMany, onGenerateAll, onSync }: NotesViewProps) {
  const [tag, setTag] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [choices, setChoices] = useState<ReadonlySet<number>>(new Set());
  const [preview, setPreview] = useState<Note | null>(null);
  const [busy, setBusy] = useState(false);

  const synced = useMemo(() => notes.filter((note) => !isRoadmapNote(note)), [notes]);
  const counts = useMemo(() => countQuestions(mcqs), [mcqs]);
  const tags = useMemo(() => [...new Set(synced.flatMap((note) => note.tags))].sort(), [synced]);
  const visible = filterNotes(synced, tag, query);
  const needs = visible.filter((note) => !counts.has(note.id));
  const has = visible.filter((note) => counts.has(note.id));
  // Only what the filter shows is generated, so nothing hidden is touched.
  const ticked = visible.filter((note) => isTicked(note.id, choices)).map((note) => note.id);

  const generateTicked = async () => {
    setBusy(true);
    try {
      await onGenerateMany(ticked);
    } finally {
      setBusy(false);
    }
  };

  const row = (note: Note) => (
    <li key={note.id} className="notes-row">
      <input
        type="checkbox"
        aria-label={`Select ${note.title}`}
        checked={isTicked(note.id, choices)}
        onChange={(event) => {
          const { checked } = event.target;
          setChoices((current) => {
            const next = new Set(current);
            if (checked) next.add(note.id);
            else next.delete(note.id);
            return next;
          });
        }}
      />
      <button type="button" className="notes-title" onClick={() => setPreview(note)}>{note.title}</button>
      <span className="notes-excerpt">{note.content.slice(0, 160)}</span>
      <span className="notes-tags">
        {note.tags.map((t) => <span key={t} className="tag">{t}</span>)}
      </span>
      {counts.has(note.id) && <span className="notes-count">{questionLabel(counts.get(note.id)!)}</span>}
      <Button variant="secondary" className="btn-sm" onClick={() => onGenerate(note.id)} disabled={busy}>Generate</Button>
      {note.sourceUrl && <Button variant="secondary" className="btn-sm" href={note.sourceUrl}>Open Notion</Button>}
    </li>
  );

  return (
    <section className="view view-enter">
      <div className="section-heading">
        <div>
          <h2>Notion notes</h2>
          <p className="muted">
            {synced.length} notes, {synced.filter((note) => !counts.has(note.id)).length} without questions.
          </p>
        </div>
      </div>

      <div className="notes-bar">
        <div className="notes-chips" role="group" aria-label="Filter by topic">
          {[null, ...tags].map((t) => (
            <button key={t ?? ''} type="button" className="notes-chip" aria-pressed={tag === t} onClick={() => setTag(t)}>
              {t ?? 'All'}
            </button>
          ))}
        </div>
        <div className="notes-actions">
          <input type="search" aria-label="Search notes" placeholder="Search notes" value={query} onChange={(e) => setQuery(e.target.value)} />
          <Button variant="secondary" onClick={onGenerateAll} disabled={busy}>Generate from All</Button>
          <Button variant="secondary" onClick={onSync} disabled={busy}>Sync Notion</Button>
          <Button onClick={generateTicked} disabled={busy || ticked.length === 0}>
            {busy ? 'Generating…' : ticked.length ? `Generate for ${ticked.length} note${ticked.length === 1 ? '' : 's'}` : 'Select notes to generate'}
          </Button>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="lib-panel empty-state">
          <p>
            {synced.length
              ? 'No notes match this search or filter.'
              : 'No notes synced yet. Configure your Notion settings and sync to get started.'}
          </p>
        </div>
      ) : (
        <>
          <h3 className="notes-group">Needs questions ({needs.length})</h3>
          {needs.length > 0 && <ul className="lib-panel notes-list">{needs.map(row)}</ul>}
          {has.length > 0 && (
            <details className="notes-has">
              <summary className="notes-group">Has questions ({has.length})</summary>
              <ul className="lib-panel notes-list">{has.map(row)}</ul>
            </details>
          )}
        </>
      )}

      {preview && (
        // Native modal dialog: Escape closes it and focus returns to the title that opened it.
        <dialog className="notes-drawer" ref={openAsModal} onClose={() => setPreview(null)} aria-labelledby="note-preview-title">
          <p className="notes-count">{questionLabel(counts.get(preview.id) ?? 0)}</p>
          <div className="tags">
            {preview.tags.map((t) => <span key={t} className="tag">{t}</span>)}
          </div>
          <h3 id="note-preview-title">{preview.title}</h3>
          <div className="notes-content">{preview.content}</div>
          <form method="dialog" className="actions">
            {preview.sourceUrl && <Button variant="secondary" href={preview.sourceUrl}>Open Notion</Button>}
            <Button type="button" onClick={() => onGenerate(preview.id)} disabled={busy}>Generate drafts</Button>
            <Button variant="ghost">Close</Button>
          </form>
        </dialog>
      )}
    </section>
  );
}
