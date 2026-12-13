'use client';

import type { Lapse } from '@/lib/lapses';
import Button from './ui/Button';

interface LapsesTileProps {
  lapses: Lapse[];
  onDrillNow: () => void;
}

export default function LapsesTile({ lapses, onDrillNow }: LapsesTileProps) {
  return (
    <section className="dash-panel lapses">
      <div className="lapses-header">
        <h3>Recent lapses</h3>
        {lapses.length > 0 ? (
          <Button variant="secondary" onClick={onDrillNow}>Drill now</Button>
        ) : null}
      </div>
      {lapses.length === 0 ? (
        <p className="muted lapses-note">Nothing rated Again or Hard in the last 7 days.</p>
      ) : (
        <ul className="lapses-list">
          {lapses.slice(0, 5).map((l) => (
            <li key={l.cardId} className={l.lastRating === 'again' ? 'tone-weak' : 'tone-shaky'}>
              <span className="status-badge">{l.lastRating === 'again' ? 'Again' : 'Hard'}</span>
              <span>{l.question}</span>
            </li>
          ))}
        </ul>
      )}
      {lapses.length > 5 ? (
        <p className="muted lapses-note">…and {lapses.length - 5} more in the last 7 days</p>
      ) : null}
    </section>
  );
}
