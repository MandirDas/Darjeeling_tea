import { useMemo, useRef, useState } from 'react';
import { formatFlush } from '../utils/format.js';
import { compressImage } from '../utils/image.js';
import TeaResultCard from './TeaResultCard.jsx';

export default function ScanTab({ teas, demoMode }) {
  const fileInputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState('');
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

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setScanResult(null);
    setManualTea(null);

    try {
      const compressed = await compressImage(file);
      setPreviewUrl(compressed.previewUrl);
      await submitScanPayload({
        imageBase64: compressed.base64,
        mimeType: compressed.mimeType,
      });
    } catch (err) {
      setError(err.message || 'Could not process this image.');
      setShowManual(true);
    } finally {
      event.target.value = '';
    }
  }

  async function handleDemoScan() {
    setPreviewUrl('');
    await submitScanPayload({ imageBase64: '', mimeType: 'image/jpeg' });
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
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={handleFileChange}
        />

        <div className="scan-actions">
          <button
            type="button"
            className="btn btn-primary btn-large"
            disabled={loading}
            onClick={() => fileInputRef.current?.click()}
          >
            {loading ? 'Reading Packet Label...' : 'Take Photo / Upload Label'}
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

        {previewUrl && (
          <div className="preview-wrap">
            <img src={previewUrl} alt="Tea packet preview" className="preview-img" />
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
        />
      )}
    </div>
  );
}
