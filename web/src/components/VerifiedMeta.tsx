// Every place that shows campus information must show where it came from and how fresh it is.
import type { Verification } from '../api/types';

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? 'unknown date'
    : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function VerifiedMeta({
  verification,
  updatedAt,
}: {
  verification: Verification;
  updatedAt: string;
}) {
  const { status, source } = verification;
  return (
    <p className="meta">
      <span className={`badge badge--${status}`}>{status}</span>
      {source && <span className="meta__item">Source: {source}</span>}
      <span className="meta__item">Updated {formatDate(updatedAt)}</span>
    </p>
  );
}