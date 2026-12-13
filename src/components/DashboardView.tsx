'use client';

import Countdown from './Countdown';
import HeatmapTile, { ColdTopic } from './HeatmapTile';
import LapsesTile from './LapsesTile';
import Button from './ui/Button';
import { IconRefresh } from './ui/Icons';
import { previewDue, splitTopics } from '@/lib/dashboard';
import type { Countdown as CountdownData } from '@/lib/countdown';
import type { HeatmapTile as Topic } from '@/lib/heatmap';
import type { Lapse } from '@/lib/lapses';
import type { Card } from '@/lib/database';

interface DashboardViewProps {
  dashboard: {
    countdown: CountdownData;
    heatmap: Topic[];
    lapses: Lapse[];
    dueQueue: Card[];
  } | null;
  onSetInterviewDate: (date: string | null) => void;
  onStartPractice: () => void;
  onTagClick: (tag: string) => void;
  onDrillLapses: () => void;
  onStartSprint: () => void;
  onStartDiagnostic: () => void;
  onRefresh: () => void;
}

const CHIPS = [
  { tone: 'weak', label: 'Weak', range: 'under 50%' },
  { tone: 'shaky', label: 'Shaky', range: '50–79%' },
  { tone: 'strong', label: 'Strong', range: '80% and up' },
] as const;

export default function DashboardView({
  dashboard,
  onSetInterviewDate,
  onStartPractice,
  onTagClick,
  onDrillLapses,
  onStartSprint,
  onStartDiagnostic,
  onRefresh,
}: DashboardViewProps) {
  if (!dashboard) {
    return (
      <section className="view view-enter">
        <p className="muted">Loading dashboard…</p>
      </section>
    );
  }

  const { countdown, heatmap, lapses, dueQueue } = dashboard;
  const { measured, cold, counts } = splitTopics(heatmap);
  const due = dueQueue.length;

  return (
    <section className="view view-enter">
      <div className="section-heading">
        <h2>Today</h2>
        <div className="dashboard-actions">
          <Button variant="ghost" onClick={onRefresh}>
            <IconRefresh />
            Refresh
          </Button>
          <Button variant="secondary" onClick={onStartDiagnostic}>Run diagnostic</Button>
          <Button variant="secondary" onClick={onStartSprint}>Start sprint</Button>
        </div>
      </div>

      <div className="dashboard-columns">
        <div className="dashboard-main">
          <section className="dash-panel due-block" aria-label="Due cards">
            <div className="due-head">
              <p className="due-headline">
                {due === 0 ? 'No cards are due' : due === 1 ? '1 card is due' : `${due} cards are due`}
              </p>
              {due > 0 ? (
                <Button className="btn-xl" onClick={onStartPractice}>
                  Review {due} due card{due === 1 ? '' : 's'} <span aria-hidden="true">→</span>
                </Button>
              ) : null}
            </div>
            <ul className="status-chips">
              {CHIPS.map(({ tone, label, range }) => (
                <li key={tone} className={`status-chip tone-${tone}`}>
                  <span className="status-chip-count">{counts[tone]}</span>
                  <span>
                    <span className="status-chip-label">{label} topic{counts[tone] === 1 ? '' : 's'}</span>
                    <span className="status-chip-range">{range}</span>
                  </span>
                </li>
              ))}
            </ul>
            {due > 0 ? (
              <ol className="due-preview">
                {previewDue(dueQueue).map((card, i) => (
                  <li key={card.id}>
                    <span className="due-index" aria-hidden="true">{i + 1}</span>
                    <span>{card.question}</span>
                  </li>
                ))}
              </ol>
            ) : null}
          </section>

          <section className="dash-panel">
            <div className="topics-header">
              <h3>Topics, weakest first</h3>
              <span>Weak under 50% · Shaky 50–79% · Strong 80% and up</span>
            </div>
            {heatmap.length === 0 ? (
              <p className="muted topics-empty">No cards yet. Sync notes and generate cards to see your topics.</p>
            ) : null}
            {measured.length > 0 ? (
              <div className="topics-scroll">
                <table className="topics-table">
                  <thead>
                    <tr>
                      <th scope="col">Topic</th>
                      <th scope="col">Retention</th>
                      <th scope="col">Trend</th>
                      <th scope="col">Cards</th>
                      <th scope="col" aria-label="Practice" />
                    </tr>
                  </thead>
                  <tbody>
                    {measured.map((tile) => (
                      <HeatmapTile key={tile.tag} tile={tile} onClick={onTagClick} />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {cold.length > 0 ? (
              <details className="cold-topics">
                <summary>
                  {cold.length} new topic{cold.length === 1 ? '' : 's'} · not enough reviews yet
                </summary>
                <div>
                  {cold.map((tile) => (
                    <ColdTopic key={tile.tag} tile={tile} onClick={onTagClick} />
                  ))}
                </div>
              </details>
            ) : null}
          </section>
        </div>

        <aside className="dashboard-side" aria-label="Progress and queues">
          <Countdown countdown={countdown} onSetDate={onSetInterviewDate} />
          <LapsesTile lapses={lapses} onDrillNow={onDrillLapses} />
        </aside>
      </div>
    </section>
  );
}
