import { useEffect, useMemo, useState } from 'react';
import { getProgress } from '../lib/passport.js';
import {
  buildPassportShareCaption,
  buildPassportShareFileName,
  renderPassportCardPng,
} from '../lib/passportShare.js';
import { SHARE_CARD_ASSETS } from '../lib/shareAssets.js';
import {
  buildShareCaption,
  buildShareFileName,
  buildWhatsAppShareUrl,
  executeShareFlow,
  renderTeaCardPng,
  resolveAppUrl,
} from '../lib/shareCard.js';
import { formatValue } from '../utils/format.js';

const EMPTY_PASSPORT = {};
const EMPTY_TEAS = [];

function triggerBrowserDownload(blob, fileName) {
  if (!blob || typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ShareCardModal({
  mode = 'tea',
  tea = null,
  teas = EMPTY_TEAS,
  passport = EMPTY_PASSPORT,
  progress = null,
  newStampRecord = null,
  onClose,
}) {
  const [blob, setBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [rendering, setRendering] = useState(true);
  const [renderError, setRenderError] = useState('');
  const [sharing, setSharing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [whatsappUrl, setWhatsappUrl] = useState('');

  const isPassportMode = mode === 'passport' || mode === 'new_stamp';
  const resolvedProgress = useMemo(
    () => progress || getProgress(teas),
    [progress, teas]
  );

  const renderDependencyKey = useMemo(() => {
    if (isPassportMode) {
      return JSON.stringify({
        mode,
        estateCount: teas.length,
        passport,
        newStampRecord,
      });
    }
    return tea ? `${tea?.estate || ''}::${tea?.flush || ''}::${teas.length}` : '';
  }, [isPassportMode, mode, teas.length, passport, newStampRecord, tea]);

  const appUrl = useMemo(() => resolveAppUrl(), []);
  const fileName = useMemo(
    () =>
      isPassportMode
        ? buildPassportShareFileName({ mode, estate: newStampRecord?.estate || '' })
        : buildShareFileName(tea),
    [isPassportMode, mode, newStampRecord, tea]
  );
  const caption = useMemo(
    () =>
      isPassportMode
        ? buildPassportShareCaption({
            mode,
            estate: newStampRecord?.estate || '',
            date: newStampRecord?.firstDate || '',
            collected: resolvedProgress.collected,
            total: resolvedProgress.total,
            appUrl,
          })
        : buildShareCaption(tea, appUrl),
    [isPassportMode, mode, newStampRecord, resolvedProgress, tea, appUrl]
  );
  const defaultWhatsappUrl = useMemo(() => buildWhatsAppShareUrl(caption), [caption]);

  useEffect(() => {
    if (!isPassportMode && !tea) return undefined;
    let active = true;
    let createdUrl = '';

    setRendering(true);
    setRenderError('');
    setStatusMsg('');
    setWhatsappUrl('');
    setBlob(null);

    const renderPromise = isPassportMode
      ? renderPassportCardPng({
          mode,
          estates: teas,
          passport,
          newStampRecord,
          appUrl,
          providedAssets: SHARE_CARD_ASSETS,
        })
      : renderTeaCardPng(tea, appUrl, SHARE_CARD_ASSETS, teas);

    renderPromise
      .then((res) => {
        if (!active) return;
        createdUrl = URL.createObjectURL(res.blob);
        setBlob(res.blob);
        setPreviewUrl(createdUrl);
      })
      .catch((err) => {
        if (active) setRenderError(err.message || 'Could not generate share card.');
      })
      .finally(() => {
        if (active) setRendering(false);
      });

    return () => {
      active = false;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [isPassportMode, renderDependencyKey, appUrl]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!isPassportMode && !tea) return null;

  const shareTitle =
    mode === 'new_stamp' && newStampRecord?.estate
      ? `New Tea Stamp: ${newStampRecord.estate} — Chiya`
      : mode === 'passport'
        ? 'Darjeeling Tea Passport — Chiya'
        : `${formatValue(tea?.estate)} — Chiya`;

  const modalTitle =
    mode === 'new_stamp'
      ? 'Share New Stamp'
      : mode === 'passport'
        ? 'Share Tea Passport'
        : 'Shareable Tea Card';

  async function handleShareClick() {
    if (!blob || sharing) return;
    setSharing(true);
    setStatusMsg('');
    try {
      const outcome = await executeShareFlow({
        blob,
        fileName,
        title: shareTitle,
        caption,
        downloadFn: triggerBrowserDownload,
      });
      if (outcome.method === 'native') {
        setStatusMsg('Shared via your device share sheet.');
      } else if (outcome.method === 'fallback') {
        setWhatsappUrl(outcome.whatsappUrl);
        setStatusMsg('Card PNG downloaded. You can also share the summary on WhatsApp:');
      }
    } finally {
      setSharing(false);
    }
  }

  function handleDownloadClick() {
    if (!blob) return;
    triggerBrowserDownload(blob, fileName);
    setStatusMsg('Saved 1080×1350 PNG card to your downloads.');
    setWhatsappUrl((prev) => prev || defaultWhatsappUrl);
  }

  return (
    <div
      className="share-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        className="share-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={
          isPassportMode
            ? modalTitle
            : `Share ${formatValue(tea?.estate)} tasting card`
        }
      >
        <div className="share-modal-head">
          <div>
            <h3 className="section-heading">{modalTitle}</h3>
            <p className="share-modal-sub">
              {isPassportMode
                ? '1080×1350 grounded poster · no user photos'
                : '1080×1350 grounded poster · no scanned photo included'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Close share preview"
            onClick={onClose}
          >
            ✕ Close
          </button>
        </div>

        <div className="share-preview-frame">
          {rendering ? (
            <div className="share-preview-loading">
              Rendering 1080×1350 {isPassportMode ? 'passport card' : 'tea card'}...
            </div>
          ) : renderError ? (
            <p className="status-banner error">{renderError}</p>
          ) : (
            <img
              src={previewUrl}
              alt={
                isPassportMode
                  ? `${modalTitle} preview`
                  : `${formatValue(tea?.estate)} shareable tea card preview`
              }
              className="share-preview-img"
            />
          )}
        </div>

        <div className="share-modal-actions">
          <button
            type="button"
            className="btn btn-primary"
            disabled={rendering || !blob || sharing}
            onClick={handleShareClick}
          >
            {sharing ? 'Sharing...' : 'Share'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={rendering || !blob}
            onClick={handleDownloadClick}
          >
            Download
          </button>
        </div>

        {statusMsg && <p className="share-status-note">{statusMsg}</p>}
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-amber whatsapp-fallback-link"
          >
            Share text on WhatsApp ↗
          </a>
        )}
      </section>
    </div>
  );
}
