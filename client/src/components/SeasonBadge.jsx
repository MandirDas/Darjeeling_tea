import { getEstateSeasonSummary, getSeasonStatus, resolveSeasonDate } from '../lib/season.js';

export function useSeasonDate() {
  const search = typeof window !== 'undefined' ? window.location.search : '';
  return resolveSeasonDate(search);
}

export default function SeasonBadge({ flush = null, flushes = null, compact = false }) {
  const { date, isOverride, rawDate } = useSeasonDate();
  const info = flush
    ? getSeasonStatus(flush, date)
    : Array.isArray(flushes)
      ? getEstateSeasonSummary(flushes, date)
      : null;

  if (!info) return null;

  return (
    <div className={`season-badge-block ${compact ? 'is-compact' : ''}`}>
      <div className="season-pills-row">
        <span className={`season-badge season-${info.status}`}>
          {info.status === 'in_season' && <span className="season-dot" aria-hidden="true" />}
          {info.label}
        </span>
        {isOverride && (
          <span className="demo-date-chip" title={`Using dev date override ${rawDate}`}>
            Demo date
          </span>
        )}
      </div>
      {!compact && info.helperText && <p className="season-helper-line">{info.helperText}</p>}
    </div>
  );
}
