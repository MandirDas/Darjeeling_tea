import { useMemo, useRef, useState } from 'react';
import { formatFlush, getTeaKey } from '../utils/format.js';
import { compressImage } from '../utils/image.js';
import TeaResultCard, { AuthenticityCues } from './TeaResultCard.jsx';

const SAMPLE_PACKETS = [
  {
    id: 'makaibari',
    label: 'Makaibari 1st',
    src: '/samples/makaibari-first-flush.png',
    mimeType: 'image/png',
  },
  {
    id: 'happy-valley',
    label: 'Happy Valley 2nd',
    src: '/samples/happy-valley-second-flush.png',
    mimeType: 'image/png',
  },
  {
    id: 'goomtee',
    label: 'Goomtee 2nd',
    src: '/samples/goomtee-2nd.png',
    mimeType: 'image/png',
  },
  {
    id: 'badamtam',
    label: 'Badamtam 1st',
    src: '/samples/badamtam-1st.png',
    mimeType: 'image/png',
  },
];

export default function ScanTab({ teas, demoMode, savedKeys = [], onToggleBookmark = null }) {
  const frontInputRef = useRef(null);
  const backInputRef = useRef(null);
  const [frontImage, setFrontImage] = useState(null);
  const [backImage, setBackImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [scanResult, setScanResult] = useState(null);

  const [showManual, setShowManual] = useState(false);
  const [selectedEstate, setSelectedEstate] = useState('');
  const [selectedFlush, setSelectedFlush] = useState('');
  const [manualTea, setManualTea] = useState(null);

  const estates = useMemo(
    () => [...new Set(teas.map((t) => t.estate).filter(Boolean))],
    [teas]
  );

  const flushesForSelectedEstate = useMemo(
    () => [...new Set(teas.filter((t) => t.estate === selectedEstate).map((t) => t.flush))],
    [teas, selectedEstate]
  );

  async function submitScanPayload(payload) {
    setLoading(true);
    setError('');
    setManualTea(null);
    try {
      const res = await fetch('/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not scan tea packet.');
      }
      setScanResult(data);
      if (data.lowConfidence || data.matchType === 'none') {
        setShowManual(true);
      }
      if (data.matchedEstate) {
        setSelectedEstate(data.matchedEstate);
      }
    } catch (err) {
      setError(err.message || 'Scan failed. Please pick your tea manually below.');
      setScanResult(null);
      setShowManual(true);
    } finally {
      setLoading(false);
    }
  }

  async function handleFileSelect(slot, event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setScanResult(null);
    setManualTea(null);

    try {
      const compressed = await compressImage(file);
      if (slot === 'front') {
        setFrontImage(compressed);
      } else {
        setBackImage(compressed);
      }
    } catch (err) {
      setError(err.message || 'Could not process this image.');
      setShowManual(true);
    } finally {
      event.target.value = '';
    }
  }

  async function handleScanAttached() {
    const attached = [frontImage, backImage].filter(Boolean);
    if (attached.length === 0) return;
    await submitScanPayload({
      images: attached.map((img) => ({
        imageBase64: img.base64,
        mimeType: img.mimeType,
      })),
    });
  }

  async function handleDemoScan() {
    setFrontImage(null);
    setBackImage(null);
    await submitScanPayload({ images: [] });
  }

  async function handleSampleTap(sample) {
    if (loading) return;
    setError('');
    setScanResult(null);
    setManualTea(null);
    setBackImage(null);

    try {
      const res = await fetch(sample.src);
      if (!res.ok) throw new Error('Could not load sample packet image.');
      const blob = await res.blob();
      const file = new File([blob], `${sample.id}.jpg`, { type: sample.mimeType });
      const compressed = await compressImage(file);
      setFrontImage(compressed);
      await submitScanPayload({
        images: [{ imageBase64: compressed.base64, mimeType: compressed.mimeType }],
      });
    } catch (err) {
      setError(err.message || 'Could not scan sample packet.');
      setShowManual(true);
    }
  }

  function handleEstateChange(estate) {
    setSelectedEstate(estate);
    const matches = teas.filter((t) => t.estate === estate);
    if (matches.length === 1) {
      setSelectedFlush(matches[0].flush);
      setManualTea(matches[0]);
    } else {
      setSelectedFlush('');
      setManualTea(null);
    }
  }

  function handleFlushPick(flush, estateOverride = null) {
    const targetEstate = estateOverride || selectedEstate;
    setSelectedEstate(targetEstate);
    setSelectedFlush(flush);
    const found = teas.find((t) => t.estate === targetEstate && t.flush === flush);
    if (found) {
      setManualTea(found);
      setError('');
    }
  }

  const activeTea = manualTea || (scanResult?.matchType === 'exact' ? scanResult.tea : null);

  return (
    <div className="tab-stack">
      <section className="card scan-box">
        <h2 className="card-title">Scan a Tea Packet</h2>
        <p className="card-subtitle">
          Take a photo of the label. AI reads only what is printed and matches it to our verified catalog.
        </p>

        <input
          ref={frontInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => handleFileSelect('front', e)}
        />
        <input
          ref={backInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => handleFileSelect('back', e)}
        />

        <div className="scan-actions">
          <div className="photo-slot-grid">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={() => frontInputRef.current?.click()}
            >
              {frontImage ? 'Replace Front Photo' : '1. Front Photo'}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={() => backInputRef.current?.click()}
            >
              {backImage ? 'Replace Back Photo' : '2. Back Photo (Optional)'}
            </button>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-large"
            disabled={loading || (!frontImage && !backImage)}
            onClick={handleScanAttached}
          >
            {loading
              ? 'Reading Packet Label(s)...'
              : frontImage && backImage
                ? 'Scan Front & Back Photos'
                : 'Scan Packet Label'}
          </button>

          {demoMode && (
            <button
              type="button"
              className="btn btn-amber"
              disabled={loading}
              onClick={handleDemoScan}
            >
              Run Demo Scan (Offline Sample)
            </button>
          )}
        </div>

        <div className="sample-strip">
          <span className="field-label">No tea pack handy? Tap a sample packet to scan:</span>
          <div className="sample-grid">
            {SAMPLE_PACKETS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                className="sample-thumb-btn"
                disabled={loading}
                onClick={() => handleSampleTap(sample)}
              >
                <img src={sample.src} alt={sample.label} className="sample-thumb-img" />
                <span className="sample-thumb-label">{sample.label}</span>
              </button>
            ))}
          </div>
        </div>

        {(frontImage || backImage) && (
          <div className="preview-grid">
            {frontImage && (
              <div className="preview-card">
                <div className="preview-card-head">
                  <span>Front</span>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setFrontImage(null)}
                  >
                    Remove
                  </button>
                </div>
                <img src={frontImage.previewUrl} alt="Front packet preview" className="preview-img" />
              </div>
            )}
            {backImage && (
              <div className="preview-card">
                <div className="preview-card-head">
                  <span>Back</span>
                  <button
                    type="button"
                    className="btn-link"
                    onClick={() => setBackImage(null)}
                  >
                    Remove
                  </button>
                </div>
                <img src={backImage.previewUrl} alt="Back packet preview" className="preview-img" />
              </div>
            )}
          </div>
        )}

        {loading && (
          <div className="status-banner info" role="status">
            Analyzing packet label and matching catalog...
          </div>
        )}

        {error && (
          <div className="status-banner error" role="alert">
            <strong>Scan issue:</strong> {error}
          </div>
        )}

        {scanResult?.lowConfidence && !error && (
          <div className="status-banner warn">
            <strong>Low image confidence ({Math.round(scanResult.extraction.confidence * 100)}%).</strong>{' '}
            Please double-check with the manual picker below.
          </div>
        )}

        {scanResult?.matchType === 'partial' && !manualTea && (
          <div className="status-banner warn">
            <p className="banner-text">
              We spotted <strong>{scanResult.matchedEstate}</strong>, but the flush wasn&apos;t clear on the label.
              Choose a harvest flush:
            </p>
            <div className="chip-row">
              {scanResult.availableFlushes.map((flush) => (
                <button
                  key={flush}
                  type="button"
                  className="btn btn-chip"
                  onClick={() => handleFlushPick(flush, scanResult.matchedEstate)}
                >
                  {formatFlush(flush)}
                </button>
              ))}
            </div>
          </div>
        )}

        {scanResult?.matchType === 'none' && !manualTea && (
          <div className="status-banner warn">
            <p className="banner-text">
              <strong>No catalog match found.</strong> We never invent tea details—try picking an estate manually below.
            </p>
            {scanResult.extraction?.visible_text && (
              <p className="extracted-snippet">
                Text read: &ldquo;{scanResult.extraction.visible_text}&rdquo;
              </p>
            )}
          </div>
        )}

        {!activeTea && scanResult?.extraction && (
          <AuthenticityCues cues={scanResult.extraction} />
        )}

        <div className="manual-toggle-row">
          <button
            type="button"
            className="btn-link"
            onClick={() => setShowManual((prev) => !prev)}
          >
            {showManual ? 'Hide manual picker' : 'Or pick estate & flush manually'}
          </button>
        </div>

        {showManual && (
          <div className="manual-picker">
            <h3 className="section-heading">Manual Tea Lookup</h3>
            <div className="picker-grid">
              <label className="picker-field">
                <span>Estate</span>
                <select
                  value={selectedEstate}
                  onChange={(e) => handleEstateChange(e.target.value)}
                >
                  <option value="">Select an estate...</option>
                  {estates.map((estate) => (
                    <option key={estate} value={estate}>
                      {estate}
                    </option>
                  ))}
                </select>
              </label>

              <label className="picker-field">
                <span>Flush</span>
                <select
                  value={selectedFlush}
                  disabled={!selectedEstate}
                  onChange={(e) => handleFlushPick(e.target.value)}
                >
                  <option value="">Select a flush...</option>
                  {flushesForSelectedEstate.map((flush) => (
                    <option key={flush} value={flush}>
                      {formatFlush(flush)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}
      </section>

      {activeTea && (
        <TeaResultCard
          tea={activeTea}
          confidence={manualTea ? null : scanResult?.extraction?.confidence ?? null}
          sourceLabel={manualTea ? 'Manual selection' : null}
          demo={!manualTea && Boolean(scanResult?.demo)}
          authenticityCues={manualTea ? null : scanResult?.extraction ?? null}
          isSaved={savedKeys.includes(getTeaKey(activeTea))}
          onToggleBookmark={onToggleBookmark}
        />
      )}
    </div>
  );
}
