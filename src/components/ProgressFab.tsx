interface ProgressFabProps {
  done: number;
  total: number;
  onClick: () => void;
}

export default function ProgressFab({ done, total, onClick }: ProgressFabProps) {
  const label = `${done} of ${total} cards reviewed today. Go to Practice`;
  return (
    <button type="button" className="progress-fab" onClick={onClick} aria-label={label} title={label}>
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle className="progress-fab-track" cx="32" cy="32" r="28" />
        {done > 0 && (
          <circle className="progress-fab-value" cx="32" cy="32" r="28" pathLength="100" strokeDasharray={`${(done / total) * 100} 100`} />
        )}
      </svg>
      <span>{done}/{total}</span>
    </button>
  );
}
