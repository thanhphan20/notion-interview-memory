'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ChecklistItem } from '@/lib/database';
import { api } from '@/lib/api-client';
import { groupItems, groupLabels, partTitle, searchItems, summarizeParts } from '@/lib/checklist-view';

const STATUS_TONES: Record<NonNullable<ChecklistItem['sourceStatus']>, 'weak' | 'shaky' | 'strong'> = {
  '✅': 'strong',
  '🟡': 'shaky',
  '🔴': 'weak',
  '⚠️': 'shaky',
};

const STATUS_LABELS: Record<NonNullable<ChecklistItem['sourceStatus']>, string> = {
  '✅': 'Drilled strong',
  '🟡': 'Drilled shallow',
  '🔴': 'Still open',
  '⚠️': 'Decision',
};

const CLAIM_LABELS: Record<string, string> = {
  CV: 'CV-grounded',
  JD: 'Job-description gap; do not claim',
  FUND: 'Fundamentals',
};

function renderInlineText(text: string, prefix: string) {
  return text.split(/(\*\*.+?\*\*|`.+?`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${prefix}-${index}`}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={`${prefix}-${index}`}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={`${prefix}-${index}`}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function Bar({ done, total }: { done: number; total: number }) {
  return (
    <span className="checklist-bar" aria-hidden="true">
      <span style={{ width: `${(done / total) * 100}%` }} />
    </span>
  );
}

export default function ChecklistView() {
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activePart, setActivePart] = useState('part-1');
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null);
  const [expandedTakeaways, setExpandedTakeaways] = useState<Set<number>>(() => new Set());
  const [takeawayDrafts, setTakeawayDrafts] = useState<Record<number, string>>({});
  const [busyItems, setBusyItems] = useState<Set<number>>(() => new Set());
  const [feedback, setFeedback] = useState<{ message: string; isError: boolean } | null>(null);

  async function loadChecklist() {
    try {
      const result = await api.getChecklist();
      setItems(result.items);
      if (result.items.length > 0 && !result.items.some((item) => item.partKey === activePart)) {
        setActivePart(result.items[0].partKey);
      }
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load the checklist.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let mounted = true;
    void api.getChecklist()
      .then((result) => {
        if (!mounted) return;
        setItems(result.items);
        if (result.items.length > 0 && !result.items.some((item) => item.partKey === 'part-1')) {
          setActivePart(result.items[0].partKey);
        }
      })
      .catch((error: unknown) => {
        if (mounted) setLoadError(error instanceof Error ? error.message : 'Could not load the checklist.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const parts = useMemo(() => summarizeParts(items), [items]);
  const completedCount = useMemo(() => parts.reduce((sum, part) => sum + part.done, 0), [parts]);
  const searching = query.trim() !== '';
  const visibleItems = useMemo(
    () => searching ? searchItems(items, query) : items.filter((item) => item.partKey === activePart),
    [activePart, items, query, searching],
  );
  const groups = useMemo(() => groupItems(visibleItems), [visibleItems]);
  // Falls back to the first topic after a part change.
  const currentGroup = groups.find((group) => group.key === selectedGroup) ?? groups[0];

  function setItemBusy(id: number, busy: boolean) {
    setBusyItems((current) => {
      const next = new Set(current);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function toggleDone(item: ChecklistItem) {
    const done = !item.done;
    setFeedback(null);
    setItemBusy(item.id, true);
    setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, done } : candidate));
    try {
      const result = await api.updateChecklistItem(item.id, { done });
      setItems((current) => current.map((candidate) => candidate.id === item.id ? result.item : candidate));
    } catch (error) {
      setItems((current) => current.map((candidate) => candidate.id === item.id ? { ...candidate, done: item.done } : candidate));
      setFeedback({
        message: error instanceof Error ? error.message : 'Could not save checklist progress.',
        isError: true,
      });
    } finally {
      setItemBusy(item.id, false);
    }
  }

  async function saveTakeaway(item: ChecklistItem, takeaway: string) {
    if (takeaway === item.takeaway) return;
    setFeedback(null);
    setItemBusy(item.id, true);
    try {
      const result = await api.updateChecklistItem(item.id, { takeaway });
      setItems((current) => current.map((candidate) => candidate.id === item.id ? result.item : candidate));
      setTakeawayDrafts((current) => {
        const next = { ...current };
        delete next[item.id];
        return next;
      });
      setFeedback({ message: 'Key takeaway saved.', isError: false });
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : 'Could not save the key takeaway.',
        isError: true,
      });
    } finally {
      setItemBusy(item.id, false);
    }
  }

  if (loading) {
    return (
      <section className="view view-enter checklist-view" aria-busy="true">
        <h2>Revision checklist</h2>
        <p className="muted" role="status">Loading your checklist…</p>
        <div className="checklist-loading-lines" aria-hidden="true"><span /><span /><span /></div>
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="view view-enter checklist-view">
        <h2>Revision checklist</h2>
        <div className="checklist-message is-error" role="alert">
          <p>{loadError}</p>
          <button
            className="btn btn-secondary"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              void loadChecklist();
            }}
          >Retry</button>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="view view-enter checklist-view">
        <h2>Revision checklist</h2>
        <div className="lib-panel empty-state checklist-empty">
          <p>No checklist items are imported yet.</p>
          <p className="muted">Run <code>bun scripts/import-checklist.ts</code> from the app folder to load your revision checklist.</p>
        </div>
      </section>
    );
  }

  function renderItem(item: ChecklistItem) {
    const plainText = item.sourceText.replace(/[*`]/g, '');
    const takeawayIsOpen = expandedTakeaways.has(item.id);
    const takeawayValue = takeawayDrafts[item.id] ?? item.takeaway;
    const busy = busyItems.has(item.id);
    return (
      <li className={`checklist-item${item.done ? ' is-done' : ''}`} key={item.id}>
        <label className="checklist-item-check">
          <input
            type="checkbox"
            aria-label={`${item.done ? 'Mark incomplete' : 'Mark complete'}: ${plainText}`}
            checked={item.done}
            disabled={busy}
            onChange={() => void toggleDone(item)}
          />
          <span>{renderInlineText(item.sourceText, `item-${item.id}`)}</span>
        </label>

        <div className="checklist-item-body">
          {(item.sourceStatus || item.claimFlags.length > 0) && (
            <div className="checklist-item-badges">
              {item.sourceStatus && (
                <span className={`checklist-status is-${STATUS_TONES[item.sourceStatus]}`}>
                  {STATUS_LABELS[item.sourceStatus]}
                </span>
              )}
              {item.claimFlags.map((flag) => (
                <span className="checklist-flag" key={flag} title={CLAIM_LABELS[flag] ?? flag}>
                  {flag}
                </span>
              ))}
            </div>
          )}

          {item.takeaway && <p className="checklist-takeaway-preview">{item.takeaway}</p>}

          <div>
            <button
              type="button"
              className="checklist-takeaway-toggle"
              aria-expanded={takeawayIsOpen}
              aria-controls={`takeaway-${item.id}`}
              aria-label={`${item.takeaway ? 'Edit' : 'Add'} key takeaway for ${plainText}`}
              onClick={() => setExpandedTakeaways((current) => {
                const next = new Set(current);
                if (next.has(item.id)) next.delete(item.id);
                else next.add(item.id);
                return next;
              })}
            >
              {item.takeaway ? 'Edit key takeaway' : '+ Add key takeaway'}
            </button>
            {takeawayIsOpen && (
              <div className="checklist-takeaway-editor" id={`takeaway-${item.id}`}>
                <textarea
                  rows={2}
                  aria-label={`Key takeaway for ${plainText}`}
                  value={takeawayValue}
                  disabled={busy}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setTakeawayDrafts((current) => ({ ...current, [item.id]: value }));
                  }}
                  onBlur={(event) => {
                    if (event.relatedTarget instanceof HTMLButtonElement && event.relatedTarget.classList.contains('checklist-takeaway-save')) return;
                    void saveTakeaway(item, event.currentTarget.value);
                  }}
                />
                <div className="checklist-takeaway-actions">
                  <small>{busy ? 'Saving…' : 'Saves on blur or with Save'}</small>
                  <button
                    type="button"
                    className="btn btn-secondary checklist-takeaway-save"
                    aria-label={`Save key takeaway for ${plainText}`}
                    disabled={busy}
                    onClick={() => void saveTakeaway(item, takeawayValue)}
                  >Save</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </li>
    );
  }

  return (
    <section className="view view-enter checklist-view">
      <header className="section-heading checklist-header">
        <div>
          <h2>Revision checklist</h2>
          <p className="muted">Check a topic off, then write the takeaway you want to remember.</p>
        </div>
        <div className="checklist-overall">
          <span className="checklist-overall-count">{completedCount}<span> / {items.length}</span></span>
          <progress value={completedCount} max={items.length} aria-label="Overall checklist progress" />
          <span>complete</span>
        </div>
      </header>

      <nav className="checklist-parts" aria-label="Checklist parts">
        {parts.map((part, index) => {
          const selected = !searching && activePart === part.key;
          return (
            <button
              key={part.key}
              type="button"
              className="checklist-part"
              aria-pressed={selected}
              onClick={() => {
                setQuery('');
                setActivePart(part.key);
                setSelectedGroup(null);
              }}
            >
              <span className="checklist-part-meta">
                <span>PART {index + 1}</span>
                <span>{part.done} / {part.total}</span>
              </span>
              <span className="checklist-part-title">{part.title}</span>
              <Bar done={part.done} total={part.total} />
            </button>
          );
        })}
      </nav>

      <input
        type="search"
        className="checklist-search"
        aria-label="Search all checklist parts"
        placeholder="Search topics, tags, or sections"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
      />

      {feedback && (
        <p className={`checklist-message ${feedback.isError ? 'is-error' : 'is-success'}`} role={feedback.isError ? 'alert' : 'status'}>
          {feedback.message}
        </p>
      )}

      {searching ? (
        <div className="checklist-results">
          {groups.length === 0 ? (
            <p className="empty-state" role="status">No topics match this search.</p>
          ) : (
            <p className="muted" role="status">
              {visibleItems.length} {visibleItems.length === 1 ? 'match' : 'matches'} across all parts
            </p>
          )}
          {groups.map((group) => {
            const first = group.items[0];
            const { title, section } = groupLabels(first);
            const part = partTitle(first.partTitle);
            return (
              <section className="checklist-topic" key={group.key} aria-label={title}>
                <div className="checklist-topic-heading">
                  <div>
                    {title !== part && <p className="checklist-context">{section ? `${part} · ${section}` : part}</p>}
                    <h3>{title}</h3>
                  </div>
                  <span>{group.done} of {group.items.length} done</span>
                </div>
                <ul className="checklist-items">{group.items.map(renderItem)}</ul>
              </section>
            );
          })}
        </div>
      ) : currentGroup && (
        <div className="checklist-columns">
          <nav className="checklist-topics" aria-label="Topics">
            {groups.map((group) => {
              const { title, section } = groupLabels(group.items[0]);
              return (
                <button
                  key={group.key}
                  type="button"
                  className="checklist-topic-button"
                  aria-pressed={group === currentGroup}
                  onClick={() => setSelectedGroup(group.key)}
                >
                  <span className="checklist-topic-title">
                    <span>{title}</span>
                    <span>{group.done}/{group.items.length}</span>
                  </span>
                  {(section || group.open > 0) && (
                    <span className="checklist-context">
                      {section}
                      {group.open > 0 && <span className="checklist-open">{section ? ' · ' : ''}{group.open} open</span>}
                    </span>
                  )}
                  <Bar done={group.done} total={group.items.length} />
                </button>
              );
            })}
          </nav>
          <section className="checklist-topic" key={currentGroup.key} aria-label={groupLabels(currentGroup.items[0]).title}>
            <div className="checklist-topic-heading">
              <h3>{groupLabels(currentGroup.items[0]).title}</h3>
              <span>{currentGroup.done} of {currentGroup.items.length} done</span>
            </div>
            <ul className="checklist-items">{currentGroup.items.map(renderItem)}</ul>
          </section>
        </div>
      )}
    </section>
  );
}
