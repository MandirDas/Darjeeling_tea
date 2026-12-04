import { useEffect, useMemo, useRef, useState } from 'react';
import chiyaGuideImg from '../assets/brand/chiya-guide.png';
import chiyaLogoImg from '../assets/brand/chiya-logo.png';
import scanHeroImg from '../assets/brand/scan-hero.png';
import tasteMatcherImg from '../assets/brand/taste-matcher.png';
import { earnStamp } from '../lib/passport.js';
import { stopSpeech } from '../lib/speech.js';
import { formatFlush, getTeaKey } from '../utils/format.js';
import { compressImage } from '../utils/image.js';
import { BuyLocalCard } from './CommunityPanels.jsx';
import { HomeGardenClosingBanner, WhyThisAppStrip } from './HomePanels.jsx';
import { DarjeelingRailwayBanner } from './TeaInfographics.jsx';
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

export default function ScanTab({
  teas,
  places = [],
  demoMode,
  savedKeys = [],
  onToggleBookmark = null,
  onOpenChatbot = null,
  onNavigateTheme = null,
  onPassportUpdate = null,
  onShareNewStamp = null,
}) {
  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const backInputRef = useRef(null);

  const [frontImage, setFrontImage] = useState(null);
  const [backImage, setBackImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scanningPreview, setScanningPreview] = useState('');
  const [error, setError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [partialConfirmedTea, setPartialConfirmedTea] = useState(null);
  const [lastScanIsSample, setLastScanIsSample] = useState(false);
  const [stampToast, setStampToast] = useState(null);
  const [alreadyStampedNote, setAlreadyStampedNote] = useState(false);
  const toastTimerRef = useRef(null);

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

  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
  }, []);

  function applyStampFeedback(stampOutcome) {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (!stampOutcome?.earned || !stampOutcome?.record) {
      setStampToast(null);
      setAlreadyStampedNote(false);
      return;
    }

    onPassportUpdate?.();

    if (stampOutcome.isNew) {
      setAlreadyStampedNote(false);
      setStampToast(stampOutcome.record);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(45);
        } catch {
          // Ignore vibrate errors on restricted browsers
        }
      }
      toastTimerRef.current = setTimeout(() => {
        setStampToast(null);
      }, 6500);
    } else {
      setStampToast(null);
      setAlreadyStampedNote(true);
    }
  }

  async function submitScanPayload(payload, { isSample = false } = {}) {
    stopSpeech();
    setLoading(true);
    setError('');
    setManualTea(null);
    setPartialConfirmedTea(null);
    setStampToast(null);
    setAlreadyStampedNote(false);
    setLastScanIsSample(Boolean(isSample));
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
      if (data.matchType === 'exact' && data.tea?.estate) {
        const outcome = earnStamp({
          estate: data.tea.estate,
          flush: data.tea.flush,
          source: 'scan_exact',
          confidence: data.extraction?.confidence,
          demoMode: Boolean(demoMode || data.demo),
          isSample: Boolean(isSample),
          teas,
        });
        applyStampFeedback(outcome);
      }
    } catch (err) {
      setError(err.message || 'Scan failed. Please pick your tea manually below.');
      setScanResult(null);
      setShowManual(true);
    } finally {
      setLoading(false);
      setScanningPreview('');
    }
  }

  async function handleFileSelect(slot, event) {
    const file = event.target.files?.[0];
    if (!file) return;

    stopSpeech();
    setError('');
    setScanResult(null);
    setManualTea(null);
    setLoading(true);

    try {
      const compressed = await compressImage(file);
      let nextFront = frontImage;
      let nextBack = backImage;

      if (slot === 'front') {
        nextFront = compressed;
        setFrontImage(compressed);
        setScanningPreview(compressed.previewUrl || '');
      } else {
        nextBack = compressed;
        setBackImage(compressed);
      }

      const attached = [nextFront, nextBack].filter(Boolean);
      if (attached.length > 0) {
        await submitScanPayload({
          images: attached.map((img) => ({
            imageBase64: img.base64,
            mimeType: img.mimeType,
          })),
        });
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(err.message || 'Could not process this image.');
      setShowManual(true);
      setLoading(false);
      setScanningPreview('');
    } finally {
      event.target.value = '';
    }
  }

  async function handleDemoScan() {
    setFrontImage(null);
    setBackImage(null);
    setScanningPreview(scanHeroImg);
    await submitScanPayload({ images: [] }, { isSample: false });
  }

  async function handleSampleTap(sample) {
    if (loading) return;
    stopSpeech();
    setError('');
    setScanResult(null);
    setManualTea(null);
    setPartialConfirmedTea(null);
    setStampToast(null);
    setAlreadyStampedNote(false);
    setBackImage(null);
    setScanningPreview(sample.src);
    setLoading(true);

    try {
      const res = await fetch(sample.src);
      if (!res.ok) throw new Error('Could not load sample packet image.');
      const blob = await res.blob();
      const file = new File([blob], `${sample.id}.jpg`, { type: sample.mimeType });
      const compressed = await compressImage(file);
      setFrontImage(compressed);
      await submitScanPayload(
        {
          images: [{ imageBase64: compressed.base64, mimeType: compressed.mimeType }],
        },
        { isSample: true }
      );
    } catch (err) {
      setError(err.message || 'Could not scan sample packet.');
      setShowManual(true);
      setLoading(false);
      setScanningPreview('');
    }
  }

  function handleEstateChange(estate) {
    setSelectedEstate(estate);
    setPartialConfirmedTea(null);
    setStampToast(null);
    setAlreadyStampedNote(false);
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
    setPartialConfirmedTea(null);
    setStampToast(null);
    setAlreadyStampedNote(false);
    const found = teas.find((t) => t.estate === targetEstate && t.flush === flush);
    if (found) {
      setManualTea(found);
      setError('');
    }
  }

  function handlePartialFlushConfirm(flush) {
    const targetEstate = scanResult?.matchedEstate || '';
    const found = teas.find((t) => t.estate === targetEstate && t.flush === flush);
    if (!found) return;
    setSelectedEstate(found.estate);
    setSelectedFlush(flush);
    setManualTea(null);
    setPartialConfirmedTea(found);
    setError('');
    const outcome = earnStamp({
      estate: found.estate,
      flush,
      source: 'scan_partial_confirmed',
      demoMode: Boolean(demoMode || scanResult?.demo),
      isSample: Boolean(lastScanIsSample),
      teas,
    });
    applyStampFeedback(outcome);
  }

  const activeTea =
    manualTea || partialConfirmedTea || (scanResult?.matchType === 'exact' ? scanResult.tea : null);

  function handleScanAnother() {
    stopSpeech();
    setScanResult(null);
    setManualTea(null);
    setPartialConfirmedTea(null);
    setLastScanIsSample(false);
    setStampToast(null);
    setAlreadyStampedNote(false);
    setFrontImage(null);
    setBackImage(null);
    setSelectedFlush('');
    setError('');
  }

  // Dedicated Result Page view once a tea is matched or manually selected
  if (activeTea) {
    return (
      <div className="tab-stack">
        <div className="result-page-nav">
          <button
            type="button"
            className="btn btn-secondary back-btn"
            onClick={handleScanAnother}
          >
            &larr; Scan another tea
          </button>
          {scanResult && !manualTea && (
            <button
              type="button"
              className="btn-link"
              onClick={() => {
                setShowManual(true);
                setManualTea(null);
                setPartialConfirmedTea(null);
                setScanResult(null);
                setStampToast(null);
                setAlreadyStampedNote(false);
              }}
            >
              Pick manually
            </button>
          )}
        </div>

        {stampToast && (
          <div className="passport-stamp-toast stamp-press-anim" role="status" aria-live="polite">
            <span className="passport-toast-mark" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="9" strokeDasharray="3 1.5" />
                <path d="M8.5 12.2l2.3 2.3 4.8-4.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <div className="passport-toast-body">
              <strong className="passport-toast-title">New stamp: {stampToast.estate}</strong>
              <span className="passport-toast-sub">Added to your Tea Passport</span>
            </div>
            {onShareNewStamp && (
              <button
                type="button"
                className="btn btn-secondary btn-sm passport-toast-share"
                onClick={() => onShareNewStamp(stampToast)}
              >
                Share
              </button>
            )}
            <button
              type="button"
              className="passport-toast-close"
              aria-label="Dismiss stamp notification"
              onClick={() => setStampToast(null)}
            >
              ✕
            </button>
          </div>
        )}

        {alreadyStampedNote && !stampToast && (
          <p className="passport-already-note" role="status">
            Already in your passport
          </p>
        )}

        <TeaResultCard
          tea={activeTea}
          teas={teas}
          places={places}
          confidence={manualTea ? null : scanResult?.extraction?.confidence ?? null}
          sourceLabel={manualTea ? 'Manual selection' : null}
          demo={!manualTea && Boolean(scanResult?.demo)}
          authenticityCues={manualTea ? null : scanResult?.extraction ?? null}
          isSaved={savedKeys.includes(getTeaKey(activeTea))}
          onToggleBookmark={onToggleBookmark}
          showFeedback={!manualTea && Boolean(scanResult)}
          onSelectTea={(nextTea) => {
            setManualTea(nextTea);
            setPartialConfirmedTea(null);
            setStampToast(null);
            setAlreadyStampedNote(false);
            setSelectedEstate(nextTea.estate || '');
            setSelectedFlush(nextTea.flush || '');
          }}
        />
      </div>
    );
  }

  return (
    <div className="tab-stack">
      <section className="card scan-box">
        <svg className="scan-topo-bg" viewBox="0 0 420 260" preserveAspectRatio="none" aria-hidden="true">
          <path d="M-20 48 Q110 8 220 44 T440 24" fill="none" stroke="rgba(31,77,58,0.08)" strokeWidth="1.2" />
          <path d="M-20 110 Q135 66 260 108 T440 82" fill="none" stroke="rgba(217,142,4,0.12)" strokeWidth="1" />
          <path d="M-20 206 Q95 168 235 204 T440 176" fill="none" stroke="rgba(31,77,58,0.07)" strokeWidth="1.1" />
        </svg>
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => handleFileSelect('front', e)}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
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

        {!frontImage && !backImage ? (
          <div className="viewfinder-frame">
            <span className="vf-corner vf-tl" aria-hidden="true" />
            <span className="vf-corner vf-tr" aria-hidden="true" />
            <span className="vf-corner vf-bl" aria-hidden="true" />
            <span className="vf-corner vf-br" aria-hidden="true" />

            <img
              src={scanHeroImg}
              alt="Darjeeling tea caddy and fresh tea leaves"
              className="vf-hero-art"
            />
            <h2 className="card-title vf-title">Scan a Tea Packet</h2>
            <span className="vf-verified-chip">
              <span className="vf-verified-dot" aria-hidden="true" />
              Grounded Catalog · {teas.length || 30} Lots
            </span>
          </div>
        ) : (
          <div className="preview-grid">
            {frontImage && (
              <div className="preview-card">
                <div className="preview-card-head">
                  <span>Front Label</span>
                  <button
                    type="button"
                    className="btn-link"
                    disabled={loading}
                    onClick={() => {
                      setFrontImage(null);
                      setScanResult(null);
                    }}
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
                  <span>Back Label</span>
                  <button
                    type="button"
                    className="btn-link"
                    disabled={loading}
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

        <div className="scan-actions">
          <button
            type="button"
            className="btn btn-primary btn-large"
            disabled={loading}
            onClick={() => cameraInputRef.current?.click()}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginRight: '0.45rem' }}>
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            {loading
              ? 'Reading label...'
              : frontImage
                ? 'Retake Front Photo'
                : 'Scan Tea Label'}
          </button>

          <div className="photo-slot-grid">
            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={() => galleryInputRef.current?.click()}
            >
              Gallery
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              disabled={loading}
              onClick={() => backInputRef.current?.click()}
            >
              {backImage ? 'Replace Back' : '+ Back Side'}
            </button>
          </div>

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

        {loading && (
          <div className="scan-fullscreen-loader" role="status" aria-live="polite">
            <svg className="scan-loader-topo-bg" viewBox="0 0 400 700" preserveAspectRatio="none" aria-hidden="true">
              <path d="M-40 120 Q120 40 260 110 T440 85" fill="none" stroke="rgba(250,245,233,0.18)" strokeWidth="1.2" />
              <path d="M-40 280 Q140 210 290 270 T440 230" fill="none" stroke="rgba(217,142,4,0.22)" strokeWidth="1" />
              <path d="M-40 540 Q130 470 280 535 T440 500" fill="none" stroke="rgba(250,245,233,0.16)" strokeWidth="1.2" />
            </svg>

            <div className="scan-loader-stage">
              <div className="scan-loader-brand">
                <img src={chiyaLogoImg} alt="" className="scan-loader-logo" aria-hidden="true" />
                <span>Chiya · Ghum Heritage Express</span>
              </div>

              <div className="scan-loader-reticle">
                <img
                  src={scanningPreview || frontImage?.previewUrl || scanHeroImg}
                  alt="Scanning tea label preview"
                  className="scan-loader-preview"
                />
                <div className="scan-reticle-beam" aria-hidden="true" />
              </div>

              <div className="scan-loader-train-wrap">
                <DarjeelingRailwayBanner
                  estate="Darjeeling"
                  flush="first"
                  flushLabel="In Transit · Ghum"
                  elevationM="2258"
                />
              </div>

              <h2 className="scan-loader-title">Reading Your Tea Packet...</h2>
              <p className="scan-loader-sub">
                Scanning packet stamp &amp; label cues, then verifying estate records.
              </p>

              <div className="scan-loader-steps" aria-hidden="true">
                <span className="scan-step-chip is-pulse">1. Read Label</span>
                <span className="scan-step-chip is-pulse-2">2. Match Garden</span>
                <span className="scan-step-chip is-pulse-3">3. Brew Guide</span>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="status-banner error" role="alert">
            <strong>Scan issue:</strong> {error}
          </div>
        )}

        {scanResult?.lowConfidence && !error && (
          <div className="status-banner warn">
            <strong>! Low image confidence ({Math.round(scanResult.extraction.confidence * 100)}%).</strong>{' '}
            Please double-check with the manual picker below.
          </div>
        )}

        {scanResult?.matchType === 'partial' && !manualTea && (
          <div className="status-banner warn">
            <p className="banner-text">
              We recognised <strong>{scanResult.matchedEstate}</strong>, but the flush wasn&apos;t clear on the label.
              Choose a harvest flush:
            </p>
            <div className="chip-row">
              {scanResult.availableFlushes.map((flush) => (
                <button
                  key={flush}
                  type="button"
                  className="btn btn-chip"
                  onClick={() => handlePartialFlushConfirm(flush)}
                >
                  {formatFlush(flush)}
                </button>
              ))}
            </div>
          </div>
        )}

        {scanResult?.matchType === 'none' && !manualTea && (
          <div className="status-banner info-reassure">
            <p className="banner-text">
              <strong>We couldn&apos;t find this tea in our catalogue.</strong> We never invent tea details—check what we read or pick an estate manually below.
            </p>
            {scanResult.extraction?.visible_text && (
              <p className="extracted-snippet">
                Visible text read: &ldquo;{scanResult.extraction.visible_text}&rdquo;
              </p>
            )}
          </div>
        )}

        {!activeTea && scanResult?.extraction && (
          <AuthenticityCues cues={scanResult.extraction} />
        )}

        <div className="sample-strip">
          <span className="field-label">Try a sample (no pack needed)</span>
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

        {onOpenChatbot && (
          <div className="home-chat-card" aria-label="Chiya Chatbot and Tea Matcher">
            <div className="home-chat-visuals" aria-hidden="true">
              <img src={chiyaGuideImg} alt="" className="home-chat-avatar" />
              <img src={tasteMatcherImg} alt="" className="home-chat-flight" />
            </div>
            <div className="home-chat-body">
              <div className="home-chat-head">
                <h3 className="home-chat-title">Ask Chiya Chatbot</h3>
                <span className="home-chat-badge">Recommend + Q&amp;A</span>
              </div>
              <p className="home-chat-sub">
                Get personalised tea matches, brew temperatures, or pairings without a packet.
              </p>
              <div className="home-chat-pills">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onOpenChatbot({})}
                >
                  Open Chatbot
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onOpenChatbot({ startWithQuiz: true })}
                >
                  ✨ Taste Quiz
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    onOpenChatbot({ initialQuery: 'Recommend a mild floral morning tea' })
                  }
                >
                  Morning Picks
                </button>
              </div>
            </div>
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

      <WhyThisAppStrip onSelectTheme={onNavigateTheme} />

      <BuyLocalCard compact id="home-buy-local" />

      <HomeGardenClosingBanner />

      {onOpenChatbot && (
        <button
          type="button"
          className="floating-chiya-fab"
          aria-label="Open Chiya Chatbot assistant"
          onClick={() => onOpenChatbot({})}
        >
          <img src={chiyaGuideImg} alt="" className="fab-guide-img" aria-hidden="true" />
          <span className="fab-guide-label">Ask Chiya</span>
        </button>
      )}
    </div>
  );
}
