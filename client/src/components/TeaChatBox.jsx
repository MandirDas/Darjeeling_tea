import { useEffect, useMemo, useState } from 'react';
import brewPourImg from '../assets/brand/brew-pour.png';
import brewRitualImg from '../assets/brand/brew-ritual.png';
import pairingPlateImg from '../assets/brand/pairing-plate.png';
import tasteMatcherImg from '../assets/brand/taste-matcher.png';
import himalayaPeaksImg from '../assets/share/himalaya-peaks.png';
import iconCupImg from '../assets/share/icon-cup.png';
import iconLeafImg from '../assets/share/icon-leaf.png';
import iconTempImg from '../assets/share/icon-temp.png';
import iconTimeImg from '../assets/share/icon-time.png';
import teaSprigImg from '../assets/share/tea-sprig.png';
import { loadBookmarks } from '../utils/bookmarks.js';
import { getEffectiveBrewSpecs, resolveEstateElevation } from '../utils/flushGuide.js';
import {
  formatFlush,
  formatList,
  formatValue,
  getLiquorSwatchColor,
  getTeaKey,
  isUnverified,
  toRating,
} from '../utils/format.js';
import { clearTeaChat, loadTasteProfile, loadTeaChat, saveTeaChat } from '../utils/memory.js';

const SUGGESTED_QUESTIONS = [
  { id: 'brew', label: 'How to brew', query: 'How should I brew this?' },
  { id: 'pairing', label: 'Food pairing', query: 'What food pairs well?' },
  { id: 'taste', label: 'Taste & cup', query: 'What does it taste like?' },
  { id: 'origin', label: 'Garden origin', query: 'Tell me about the garden origin' },
  { id: 'rec', label: 'Bolder pick', query: 'Recommend a bolder tea' },
];

const STEP_IMG_ASSETS = {
  temp: iconTempImg,
  time: iconTimeImg,
  leaf: iconLeafImg,
  cup: iconCupImg,
};

function StepBadgeIcon({ name }) {
  const assetSrc = STEP_IMG_ASSETS[name];
  if (assetSrc) {
    return <img src={assetSrc} alt="" className="chat-step-img-icon" aria-hidden="true" />;
  }
  if (name === 'food') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="chat-step-svg-icon" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <path d="M9 10c1.5-2 4.5-2 6 0M8 14h8" />
      </svg>
    );
  }
  if (name === 'mountain') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="chat-step-svg-icon" aria-hidden="true">
        <path d="M3 19L10 6l4 7 3-4 4 10H3z" />
      </svg>
    );
  }
  if (name === 'aroma') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="chat-step-svg-icon" aria-hidden="true">
        <path d="M9 4c-1 2 1 3.5 0 6M15 4c-1 2 1 3.5 0 6M4 15c3-2 13-2 16 0" />
      </svg>
    );
  }
  return <img src={teaSprigImg} alt="" className="chat-step-img-icon" aria-hidden="true" />;
}

export function ChatStepRail({ steps }) {
  if (!Array.isArray(steps) || steps.length === 0) return null;
  return (
    <div className="chat-step-rail" aria-label="Visual step breakdown">
      {steps.map((step, idx) => (
        <div key={`${step.label}-${idx}`} className="chat-step-tile">
          <StepBadgeIcon name={step.icon} />
          <div className="chat-step-text">
            <span className="chat-step-label">{step.label}</span>
            <strong className="chat-step-val">{step.value}</strong>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChatVisualCard({ card, allTeas = [] }) {
  if (!card || !card.type) return null;

  if (card.type === 'brew') {
    const specs = getEffectiveBrewSpecs(card);
    const milkPlain = String(card.milk_recommended || '').toLowerCase() === 'no';
    const milkBadge = !specs.allVerified
      ? `${specs.guideLabel} (Est.)`
      : milkPlain
        ? 'Best Plain'
        : isUnverified(card.milk_recommended)
          ? 'Serve Plain'
          : 'Takes Milk';

    return (
      <div className="chat-visual-card chat-visual-brew" aria-label="Brewing infographic summary">
        <div className="chat-vc-hero-banner">
          <img
            src={brewPourImg}
            alt="Pouring golden Darjeeling tea from kettle"
            className="chat-vc-hero-art"
          />
          <div className="chat-vc-hero-copy">
            <span className="chat-vc-title">{card.headline || 'Steep Ritual'}</span>
            <span className="chat-vc-sub">{milkBadge}</span>
          </div>
        </div>

        <div className="chat-brew-metrics">
          <div className={`chat-brew-cell ${specs.tempIsRef ? 'is-ref' : ''}`}>
            <img src={iconTempImg} alt="" className="chat-brew-icon" aria-hidden="true" />
            <strong>{specs.tempIsRef ? `~${specs.temp}°C` : `${specs.temp}°C`}</strong>
            <span>Temp{specs.tempIsRef ? ' · Est.' : ''}</span>
          </div>
          <div className={`chat-brew-cell ${specs.timeIsRef ? 'is-ref' : ''}`}>
            <img src={iconTimeImg} alt="" className="chat-brew-icon" aria-hidden="true" />
            <strong>{specs.timeIsRef ? `~${specs.time}m` : `${specs.time}m`}</strong>
            <span>Steep{specs.timeIsRef ? ' · Est.' : ''}</span>
          </div>
          <div className={`chat-brew-cell ${specs.gramsIsRef ? 'is-ref' : ''}`}>
            <img src={iconLeafImg} alt="" className="chat-brew-icon" aria-hidden="true" />
            <strong>{specs.gramsIsRef ? `~${specs.grams}g` : `${specs.grams}g`}</strong>
            <span>Leaf{specs.gramsIsRef ? ' · Est.' : ''}</span>
          </div>
        </div>

        <ChatStepRail steps={card.steps} />
      </div>
    );
  }

  if (card.type === 'pairing') {
    const milkLabel = isUnverified(card.milk_recommended)
      ? null
      : String(card.milk_recommended).toLowerCase() === 'yes'
        ? 'With milk'
        : 'Serve plain';
    const timeLabel = !isUnverified(card.best_time_of_day) ? card.best_time_of_day : null;
    const goals = formatList(card.best_for).slice(0, 2);

    return (
      <div className="chat-visual-card chat-visual-pairing" aria-label="Serving and pairing card">
        <div className="chat-vc-hero-banner is-pairing">
          <img
            src={pairingPlateImg}
            alt="Darjeeling tea with shortbread, citrus, and toasted almonds"
            className="chat-vc-hero-art is-pairing"
          />
          <div className="chat-vc-hero-copy">
            <span className="chat-vc-title">{card.headline || 'Serving & Pairings'}</span>
            <div className="chat-vc-pills">
              {milkLabel && <span className="chat-vc-pill">{milkLabel}</span>}
              {timeLabel && <span className="chat-vc-pill">{timeLabel}</span>}
              {goals.map((g) => (
                <span key={g} className="chat-vc-pill">{g}</span>
              ))}
            </div>
          </div>
        </div>

        <ChatStepRail steps={card.steps} />
      </div>
    );
  }

  if (card.type === 'taste') {
    const hasLiquor = !isUnverified(card.liquor_color);
    const swatch = hasLiquor ? getLiquorSwatchColor(card.liquor_color) : null;
    const strength = toRating(card.strength_1to5);
    const flavors = formatList(card.flavor_notes).slice(0, 3);
    const hasSteps = Array.isArray(card.steps) && card.steps.length > 0;
    if (!hasLiquor && !strength && flavors.length === 0 && !hasSteps) return null;

    return (
      <div className="chat-visual-card chat-visual-taste" aria-label="Tasting visual card">
        <div className="chat-vc-head">
          <img src={iconCupImg} alt="" className="chat-vc-head-icon" aria-hidden="true" />
          <span className="chat-vc-title">{card.headline || 'Cup Character'}</span>
        </div>
        {(hasLiquor || strength) && (
          <div className="chat-taste-top">
            {hasLiquor && (
              <div className="chat-taste-liquor">
                <span
                  className="liquor-swatch"
                  style={{ backgroundColor: swatch || '#e4ddd0' }}
                  aria-hidden="true"
                />
                <span>{card.liquor_color}</span>
              </div>
            )}
            {strength && (
              <div className="chat-strength-pips" aria-label={`Strength ${strength} of 5`}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <span key={n} className={`c-pip ${n <= strength ? 'on' : ''}`} />
                ))}
              </div>
            )}
          </div>
        )}
        {flavors.length > 0 && (
          <div className="chat-vc-pills">
            {flavors.map((f) => (
              <span key={f} className="chat-vc-pill">{f}</span>
            ))}
          </div>
        )}
        <ChatStepRail steps={card.steps} />
      </div>
    );
  }

  if (card.type === 'origin') {
    const elevInfo = resolveEstateElevation(card, allTeas);
    return (
      <div className="chat-visual-card chat-visual-origin-wrap" aria-label="Garden origin summary">
        <div className="chat-visual-origin">
          <img src={himalayaPeaksImg} alt="" className="chat-origin-peaks" aria-hidden="true" />
          <div className="chat-origin-info">
            <span className="chat-vc-title">{card.headline || formatValue(card.estate)}</span>
            <span className="chat-vc-sub">
              {formatFlush(card.flush)}
              {elevInfo.elevation ? ` · ${elevInfo.isRef ? '~' : ''}${elevInfo.elevation} m ASL` : ''}
            </span>
          </div>
        </div>
        <ChatStepRail steps={card.steps} />
      </div>
    );
  }

  if (card.type === 'recommend') {
    return (
      <div className="chat-visual-card chat-visual-rec-flight" aria-label="Curated tasting flight summary">
        <div className="chat-vc-hero-banner is-pairing">
          <img
            src={tasteMatcherImg}
            alt="Three porcelain Darjeeling tasting cups from spring to autumn"
            className="chat-vc-hero-art is-flight"
          />
          <div className="chat-vc-hero-copy">
            <span className="chat-vc-title">{card.headline || 'Curated Tea Matches'}</span>
            <span className="chat-vc-sub">
              {card.sub || 'Grounded picks matched from 30 verified garden lots'}
            </span>
          </div>
        </div>
        <ChatStepRail steps={card.steps} />
      </div>
    );
  }

  return null;
}

export default function TeaChatBox({ tea, teas = [], onSelectTea = null }) {
  const teaKey = useMemo(() => getTeaKey(tea), [tea]);

  const [messages, setMessages] = useState(() => loadTeaChat(teaKey));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const tasteProfile = useMemo(() => loadTasteProfile(), [teaKey]);
  const savedKeys = useMemo(() => loadBookmarks(), [teaKey]);

  const memoryTags = useMemo(() => {
    const tags = [];
    if (tasteProfile?.strength) tags.push(tasteProfile.strength);
    if (tasteProfile?.time) tags.push(tasteProfile.time);
    if (savedKeys.length > 0) tags.push(`${savedKeys.length} saved`);
    return tags;
  }, [tasteProfile, savedKeys]);

  useEffect(() => {
    setMessages(loadTeaChat(teaKey));
    setInput('');
    setError('');
    setLoading(false);
  }, [teaKey]);

  async function askQuestion(questionText) {
    const trimmed = questionText.trim();
    if (!trimmed || loading || !tea) return;

    const historyForRequest = messages.slice(-4).map(({ role, text }) => ({ role, text }));
    const nextWithUser = [...messages, { role: 'user', text: trimmed }].slice(-4);
    setMessages(nextWithUser);
    saveTeaChat(teaKey, nextWithUser);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tea,
          question: trimmed,
          history: historyForRequest,
          memory: {
            tasteProfile,
            savedTeas: savedKeys.map((k) => k.split('|').slice(0, 2).join(' ')),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not answer right now.');
      }
      const assistantMsg = {
        role: 'assistant',
        text: data.reply,
        intent: data.intent || null,
        headline: data.headline || '',
        steps: Array.isArray(data.steps) ? data.steps : [],
        highlights: Array.isArray(data.highlights) ? data.highlights : [],
        visualCard: data.visualCard || null,
        suggestedTeas: Array.isArray(data.suggestedTeas) ? data.suggestedTeas : [],
      };
      setMessages((prev) => {
        const updated = [...prev, assistantMsg].slice(-4);
        saveTeaChat(teaKey, updated);
        return updated;
      });
    } catch (err) {
      setError(err.message || 'Chat failed.');
    } finally {
      setLoading(false);
    }
  }

  function handleClearChat() {
    setMessages([]);
    setError('');
    clearTeaChat(teaKey);
  }

  function handleSubmit(event) {
    event.preventDefault();
    askQuestion(input);
  }

  return (
    <section className="card chat-card" aria-label="Ask Chiya Guide">
      <div className="chat-head">
        <div className="chat-brand-row">
          <img src={brewRitualImg} alt="" className="chat-head-thumb" aria-hidden="true" />
          <div>
            <h3 className="section-heading">Chiya Concierge</h3>
            <p className="chat-sub">Visual brew rituals, pairings &amp; swaps</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" className="btn-link chat-clear-btn" onClick={handleClearChat}>
            Clear
          </button>
        )}
      </div>

      {memoryTags.length > 0 && (
        <div className="memory-pill-row" title="Remembered taste preferences & bookmarks">
          <span className="memory-dot" aria-hidden="true" />
          <span className="memory-label">Profile:</span>
          {memoryTags.map((tag) => (
            <span key={tag} className="memory-chip">
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="chip-row chat-suggestions">
        {SUGGESTED_QUESTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            className="btn btn-chip chat-q-chip"
            disabled={loading}
            onClick={() => askQuestion(item.query)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {messages.length > 0 && (
        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-bubble ${msg.role}`}>
              <span className="chat-role">{msg.role === 'user' ? 'You' : 'Chiya Guide'}</span>
              {msg.visualCard && <ChatVisualCard card={msg.visualCard} allTeas={teas} />}
              {!msg.visualCard && msg.headline && (
                <p className="chat-headline">{msg.headline}</p>
              )}
              {!msg.visualCard && <ChatStepRail steps={msg.steps} />}
              <p className="chat-text">{msg.text}</p>

              {Array.isArray(msg.highlights) && msg.highlights.length > 0 && (
                <div className="chat-vc-pills chat-highlights">
                  {msg.highlights.map((h) => (
                    <span key={h} className="chat-vc-pill is-highlight">
                      {h}
                    </span>
                  ))}
                </div>
              )}

              {Array.isArray(msg.suggestedTeas) && msg.suggestedTeas.length > 0 && (
                <div className="chat-rec-grid">
                  {msg.suggestedTeas.map((rec, rIdx) => {
                    const recStrength = toRating(rec.strength_1to5);
                    const recSwatch = getLiquorSwatchColor(rec.liquor_color);
                    return (
                      <button
                        key={`${rec.estate}-${rec.flush}-${rIdx}`}
                        type="button"
                        className="chat-rec-mini-card"
                        onClick={() => onSelectTea && onSelectTea(rec)}
                      >
                        <div className="chat-rec-mini-top">
                          <span
                            className="liquor-swatch"
                            style={{ backgroundColor: recSwatch || '#d98e04' }}
                            aria-hidden="true"
                          />
                          <strong>{rec.estate}</strong>
                        </div>
                        <div className="chat-rec-mini-meta">
                          <span>{formatFlush(rec.flush)}</span>
                          {recStrength ? <span> · {recStrength}/5</span> : null}
                        </div>
                        <span className="chat-rec-mini-cta">Open &rarr;</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="status-banner error" role="alert">
          {error}
        </div>
      )}

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask brew temp, pairings, or swap..."
          maxLength={350}
          disabled={loading}
        />
        <button type="submit" className="btn btn-primary" disabled={loading || !input.trim()}>
          {loading ? '...' : 'Ask'}
        </button>
      </form>
    </section>
  );
}
