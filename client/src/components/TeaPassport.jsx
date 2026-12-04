import { useEffect, useMemo, useState } from 'react';
import {
  getEstateFlushesInCatalog,
  getPassport,
  getProgress,
  getStampRotationDeg,
  getUniqueEstates,
  resetPassport,
} from '../lib/passport.js';
import { formatFlush, normalizeText } from '../utils/format.js';
import { isValidEstateStory } from '../utils/heritage.js';
import TeaStamp, { TeaExplorerSeal } from './stamps/TeaStamp.jsx';

export default function TeaPassport({
  teas = [],
  passportVersion = 0,
  onPassportUpdate = null,
  onOpenEstate = null,
  onSharePassport = null,
}) {
  const [localTick, setLocalTick] = useState(0);
  const [selectedEstate, setSelectedEstate] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const estates = useMemo(() => getUniqueEstates(teas), [teas]);
  const passport = useMemo(
    () => getPassport(),
    [passportVersion, localTick]
  );
  const progress = useMemo(
    () => getProgress(estates),
    [estates, passportVersion, localTick]
  );

  const selectedRecord = useMemo(() => {
    if (!selectedEstate) return null;
    return passport[normalizeText(selectedEstate)] || null;
  }, [selectedEstate, passport]);

  const selectedCatalogFlushes = useMemo(
    () => (selectedEstate ? getEstateFlushesInCatalog(selectedEstate, teas) : []),
    [selectedEstate, teas]
  );

  const selectedVerifiedStory = useMemo(() => {
    if (!selectedEstate) return '';
    const key = normalizeText(selectedEstate);
    for (const row of teas) {
      if (normalizeText(row?.estate) !== key) continue;
      if (isValidEstateStory(row?.estate_story)) {
        return String(row.estate_story).trim();
      }
    }
    return '';
  }, [selectedEstate, teas]);

  useEffect(() => {
    if (!selectedEstate) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedEstate('');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedEstate]);

  function handleConfirmReset() {
    resetPassport();
    setConfirmResetOpen(false);
    setSelectedEstate('');
    setLocalTick((t) => t + 1);
    onPassportUpdate?.();
  }

  const allCollected = progress.total > 0 && progress.collected === progress.total;

  return (
    <section className="card passport-card" aria-label="Tea Passport">
      <div className="passport-header-row">
        <div>
          <span className="community-kicker">Ghum Festival &apos;26 Collector</span>
          <h2 className="card-title">Tea Passport</h2>
          <p className="card-subtitle compact-sub">
            Scan real tea packet photos on the Scan tab to collect estate stamps.
          </p>
        </div>

        <div className="passport-header-badges">
          {allCollected && <TeaExplorerSeal className="passport-header-seal" />}
          <span className="passport-counter-pill">
            {progress.collected} of {progress.total} estates
          </span>
        </div>
      </div>

      {estates.length === 0 ? (
        <p className="card-subtitle compact-sub">Loading Darjeeling estate roster...</p>
      ) : (
        <div className="passport-grid" role="list" aria-label="Estate passport stamps">
          {estates.map((estateName) => {
            const key = normalizeText(estateName);
            const record = passport[key] || null;
            const collected = Boolean(record);
            const rotationDeg = collected ? getStampRotationDeg(estateName) : 0;

            return (
              <button
                key={estateName}
                type="button"
                role="listitem"
                className={`passport-slot-btn ${collected ? 'is-collected' : 'is-uncollected'}`}
                onClick={() => {
                  if (collected) {
                    setSelectedEstate(estateName);
                  } else {
                    onOpenEstate?.(estateName);
                  }
                }}
                aria-label={
                  collected
                    ? `${estateName} stamp collected on ${record.firstDate}. Tap for details.`
                    : `${estateName}, Not yet collected. Tap to explore estate.`
                }
              >
                <div
                  className="passport-slot-art"
                  style={collected ? { transform: `rotate(${rotationDeg}deg)` } : undefined}
                >
                  <TeaStamp
                    estate={estateName}
                    date={record?.firstDate || ''}
                    collected={collected}
                    size="sm"
                  />
                </div>
                {!collected && (
                  <span className="passport-uncollected-caption">Not yet collected</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {allCollected && (
        <div className="passport-complete-banner" role="status">
          <span className="passport-complete-rule" aria-hidden="true" />
          <strong>All {progress.total} estates collected</strong>
          <span className="passport-complete-rule" aria-hidden="true" />
        </div>
      )}

      <p className="passport-local-note">Stamps are saved on this phone only.</p>

      <div className="passport-footer-actions">
        {onSharePassport && (
          <div className="passport-share-slot">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={progress.collected === 0}
              onClick={() => onSharePassport(passport, progress)}
            >
              Share Passport
            </button>
            {progress.collected === 0 && (
              <span className="passport-empty-share-tip">
                Scan a tea to earn your first stamp
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          className="btn btn-ghost btn-sm passport-reset-trigger"
          onClick={() => setConfirmResetOpen((prev) => !prev)}
        >
          Reset passport
        </button>
      </div>

      {confirmResetOpen && (
        <div className="passport-reset-confirm" role="region" aria-label="Confirm passport reset">
          <span className="passport-demo-helper-badge">Demo helper</span>
          <p className="passport-reset-text">
            Clear all collected stamps saved on this phone?
          </p>
          <div className="passport-reset-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm passport-reset-confirm-btn"
              onClick={handleConfirmReset}
            >
              Confirm reset
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirmResetOpen(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {selectedRecord && (
        <div
          className="share-modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedEstate('');
          }}
        >
          <section
            className="passport-detail-dialog"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedRecord.estate} stamp details`}
          >
            <div className="passport-detail-stamp-wrap">
              <div style={{ transform: `rotate(${getStampRotationDeg(selectedRecord.estate)}deg)` }}>
                <TeaStamp
                  estate={selectedRecord.estate}
                  date={selectedRecord.firstDate}
                  collected
                  size="lg"
                />
              </div>
            </div>

            <div className="passport-detail-body">
              <h3 className="estate-title">{selectedRecord.estate}</h3>
              <p className="passport-detail-date">Collected on {selectedRecord.firstDate}</p>

              <div className="passport-flushes-box">
                <span className="field-label">
                  {selectedRecord.flushes.length} of {selectedCatalogFlushes.length}{' '}
                  {selectedCatalogFlushes.length === 1 ? 'flush' : 'flushes'} tasted
                </span>
                <div className="chip-row passport-flush-pills">
                  {selectedCatalogFlushes.map((f) => {
                    const tasted = selectedRecord.flushes.includes(f);
                    return (
                      <span
                        key={f}
                        className={`passport-flush-chip ${tasted ? 'is-tasted' : ''}`}
                      >
                        <span aria-hidden="true">{tasted ? '✓ ' : ''}</span>
                        {formatFlush(f)}
                      </span>
                    );
                  })}
                </div>
              </div>

              {selectedVerifiedStory && (
                <blockquote className="story-body-quote passport-detail-story">
                  {selectedVerifiedStory}
                </blockquote>
              )}

              <div className="passport-detail-actions">
                {onOpenEstate && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      const target = selectedRecord.estate;
                      setSelectedEstate('');
                      onOpenEstate(target);
                    }}
                  >
                    View estate
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setSelectedEstate('')}
                >
                  Close
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
