import { useEffect, useMemo, useState } from 'react';
import brewRitualImg from '../assets/brand/brew-ritual.png';
import himalayaPeaksImg from '../assets/share/himalaya-peaks.png';
import iconCupImg from '../assets/share/icon-cup.png';
import iconLeafImg from '../assets/share/icon-leaf.png';
import iconTempImg from '../assets/share/icon-temp.png';
import iconTimeImg from '../assets/share/icon-time.png';
import { loadBookmarks } from '../utils/bookmarks.js';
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
  { id: 'taste', label: 'Taste fit', query: 'Does this fit my taste?' },
  { id: 'rec', label: 'Bolder pick', query: 'Recommend a bolder tea' },
];

function ChatVisualCard({ card }) {
  if (!card || !card.type) return null;

  if (card.type === 'brew') {
    const hasTemp = !isUnverified(card.brew_temp_c);
    const hasTime = !isUnverified(card.brew_time_min);
    const hasGrams = !isUnverified(card.grams_per_cup);
    const hasAnyMetric = hasTemp || hasTime || hasGrams;
    const milkPlain = String(card.milk_recommended || '').toLowerCase() === 'no';
    const milkBadge = milkPlain
      ? 'Best Plain'
      : isUnverified(card.milk_recommended)
        ? 'Serve Plain'
        : 'Takes Milk';

    return (
      <div className="chat-visual-card chat-visual-brew" aria-label="Brewing infographic summary">
        <div className="chat-vc-head">
          <img src={iconCupImg} alt="" className="chat-vc-head-icon" aria-hidden="true" />
          <span className="chat-vc-title">Steep Ritual</span>
          <span className="chat-vc-sub">{milkBadge}</span>
        </div>

        {hasAnyMetric ? (
          <div className="chat-brew-metrics">
            <div className={`chat-brew-cell ${!hasTemp ? 'is-na' : ''}`}>
              <img src={iconTempImg} alt="" className="chat-brew-icon" aria-hidden="true" />
              <strong>{hasTemp ? `${card.brew_temp_c}°C` : '—'}</strong>
              <span>Temp</span>
            </div>
            <div className={`chat-brew-cell ${!hasTime ? 'is-na' : ''}`}>
              <img src={iconTimeImg} alt="" className="chat-brew-icon" aria-hidden="true" />
              <strong>{hasTime ? `${card.brew_time_min}m` : '—'}</strong>
              <span>Steep</span>
            </div>
            <div className={`chat-brew-cell ${!hasGrams ? 'is-na' : ''}`}>
              <img src={iconLeafImg} alt="" className="chat-brew-icon" aria-hidden="true" />
              <strong>{hasGrams ? `${card.grams_per_cup}g` : '—'}</strong>
              <span>Leaf</span>
            </div>
          </div>
        ) : (
          <div className="chat-brew-unlisted">
            <img
              src={brewRitualImg}
              alt="Traditional Darjeeling tea infusion illustration"
              className="chat-brew-unlisted-art"
            />
            <div className="chat-brew-unlisted-copy">
              <strong>Pack brew specs unlisted</strong>
              <span>Follow packet label or use general flush guidance below</span>
            </div>
          </div>
        )}

        <div className="chat-ritual-flow" aria-hidden="true">
          <span className="ritual-step">1. Warm cup</span>
          <span className="ritual-arrow">&rarr;</span>
          <span className="ritual-step">2. Steep {hasTime ? `${card.brew_time_min}m` : 'gently'}</span>
          <span className="ritual-arrow">&rarr;</span>
          <span className="ritual-step">3. Strain &amp; sip</span>
        </div>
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
        <img
          src={brewRitualImg}
          alt="Darjeeling tea service & pairing"
          className="chat-pairing-art"
        />
        <div className="chat-pairing-meta">
          <span className="chat-vc-title">Serving &amp; Pairing</span>
          <div className="chat-vc-pills">
            {milkLabel && <span className="chat-vc-pill">{milkLabel}</span>}
            {timeLabel && <span className="chat-vc-pill">{timeLabel}</span>}
            {goals.map((g) => (
              <span key={g} className="chat-vc-pill">{g}</span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (card.type === 'taste') {
    const hasLiquor = !isUnverified(card.liquor_color);
    const swatch = hasLiquor ? getLiquorSwatchColor(card.liquor_color) : null;
    const strength = toRating(card.strength_1to5);
    const flavors = formatList(card.flavor_notes).slice(0, 3);
    if (!hasLiquor && !strength && flavors.length === 0) return null;

    return (
      <div className="chat-visual-card chat-visual-taste" aria-label="Tasting visual card">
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
      </div>
    );
  }

  if (card.type === 'origin') {
    return (
      <div className="chat-visual-card chat-visual-origin" aria-label="Garden origin summary">
        <img src={himalayaPeaksImg} alt="" className="chat-origin-peaks" aria-hidden="true" />
        <div className="chat-origin-info">
          <span className="chat-vc-title">{formatValue(card.estate)}</span>
          <span className="chat-vc-sub">
            {formatFlush(card.flush)}
            {!isUnverified(card.elevation_m) ? ` · ${card.elevation_m} m` : ''}
          </span>
        </div>
      </div>
    );
  }

  return null;
}

export default function TeaChatBox({ tea, onSelectTea = null }) {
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
            <p className="chat-sub">Brew rituals, pairings &amp; catalog swaps</p>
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
              {msg.visualCard && <ChatVisualCard card={msg.visualCard} />}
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
