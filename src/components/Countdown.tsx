'use client';

import { formatShortDate } from '@/lib/dashboard';
import type { Countdown as CountdownData } from '@/lib/countdown';
import Button from './ui/Button';

interface CountdownProps {
  countdown: CountdownData;
  onSetDate: (date: string | null) => void;
}

export default function Countdown({ countdown, onSetDate }: CountdownProps) {
  const { status, daysUntil, sprintScoreAverage, heatmapGreenPercent, interviewDate } = countdown;
  const strong = heatmapGreenPercent === null ? '—' : `${Math.round(heatmapGreenPercent * 100)}%`;
  const sprint = sprintScoreAverage === null ? '—' : `${sprintScoreAverage.toFixed(1)}/20`;
  const dateInput = (
    <input
      type="date"
      aria-label="Interview date"
      onChange={(e) => e.target.value && onSetDate(e.target.value)}
    />
  );

  return (
    <section className="dash-panel" aria-label="Interview">
      {status === 'active' ? (
        <div className="countdown-head">
          <div>
            <div className="countdown-number">{daysUntil}</div>
            <div className="countdown-caption">
              days to interview · {formatShortDate(interviewDate!)}
            </div>
          </div>
          <Button variant="ghost" onClick={() => onSetDate(null)}>Clear date</Button>
        </div>
      ) : (
        <div className="countdown-head">
          <div>
            <strong>{status === 'unset' ? 'Set an interview date' : 'Interview date has passed'}</strong>
            <p className="muted">
              {status === 'unset' ? 'Anchor your practice around a real deadline.' : 'Set a new date, or clear to pause.'}
            </p>
          </div>
          {dateInput}
          {status === 'elapsed' ? (
            <Button variant="ghost" onClick={() => onSetDate(null)}>Pause</Button>
          ) : null}
        </div>
      )}
      <dl className="countdown-stats">
        <div>
          <dt>sprint average</dt>
          <dd>{sprint}</dd>
        </div>
        <div>
          <dt>topics strong</dt>
          <dd className="countdown-strong">{strong}</dd>
        </div>
      </dl>
    </section>
  );
}
