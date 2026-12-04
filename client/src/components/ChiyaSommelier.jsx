import { useEffect, useMemo, useRef, useState } from 'react';
import chiyaGuideImg from '../assets/brand/chiya-guide.png';
import tasteMatcherImg from '../assets/brand/taste-matcher.png';
import { getEffectiveBrewSpecs } from '../utils/flushGuide.js';
import {
  formatFlush,
  formatList,
  formatValue,
  getLiquorSwatchColor,
  getTeaKey,
  isUnverified,
  toRating,
} from '../utils/format.js';
import {
  clearTeaChat,
  loadTasteProfile,
  loadTeaChat,
  saveTasteProfile,
  saveTeaChat,
} from '../utils/memory.js';
import SeasonBadge from './SeasonBadge.jsx';
import { ChatStepRail, ChatVisualCard } from './TeaChatBox.jsx';

const GLOBAL_CHAT_KEY = '__chiya_sommelier__';

const BASE_QUESTIONS = [
  {
    key: 'strength',
    prompt: 'Preferred body & strength?',
    options: [
      { value: 'mild', title: 'Mild & Delicate', hint: 'Floral lift, crisp cup', icon: 'mild' },
      { value: 'bold', title: 'Bold & Muscatel', hint: 'Richer summer depth', icon: 'bold' },
    ],
  },
  {
    key: 'time',
    prompt: 'When will you sip this cup?',
    options: [
      { value: 'morning', title: 'Morning', hint: 'Fresh wake-up cup', icon: 'morning' },
      { value: 'evening', title: 'Afternoon / Evening', hint: 'Unhurried warmth', icon: 'evening' },
    ],
  },
  {
    key: 'milk',
    prompt: 'How do you take your tea?',
    options: [
      { value: 'no', title: 'Plain (No Milk)', hint: 'Pure leaf aromatics', icon: 'nomilk' },
      { value: 'yes', title: 'With Milk', hint: 'Sturdier cup body', icon: 'milk' },
    ],
  },
];

const BEST_FOR_QUESTION = {
  key: 'bestFor',
  prompt: 'Cup mood or goal?',
  options: [
    { value: 'relaxation', title: 'Relaxation', hint: 'Calm & unwind', icon: 'relaxation' },
    { value: 'focus', title: 'Focus & Clarity', hint: 'Steady alertness', icon: 'focus' },
    { value: 'refreshment', title: 'Refreshment', hint: 'Natural bright lift', icon: 'refreshment' },
    { value: '', title: 'Any Mood', hint: 'Best taste balance', icon: 'skip' },
  ],
};

const QUICK_STARTERS = [
  { id: 'quiz', label: 'Taste Quiz', action: 'quiz' },
  { id: 'mild', label: 'Mild morning cup', query: 'Recommend a mild floral morning tea without milk' },
  { id: 'bold', label: 'Rich muscatel', query: 'Suggest a bold second flush muscatel tea' },
  { id: 'brew', label: 'Brew guide', query: 'How should I brew Darjeeling first vs second flush?' },
  { id: 'pair', label: 'Food pairings', query: 'What food pairs well with Darjeeling tea?' },
];

function QuizOptionIcon({ icon }) {
  const common = {
    width: 18,
    height: 18,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    viewBox: '0 0 24 24',
    'aria-hidden': 'true',
  };
  if (icon === 'mild') {
    return (
      <svg {...common}>
        <path d="M11 20A7 7 0 0 1 4 13C4 6 12 3 20 3c0 8-3 17-9 17z" />
        <path d="M5 19c2-2 5-5 9-9" />
      </svg>
    );
  }
  if (icon === 'bold') {
    return (
      <svg {...common}>
        <path d="M4 18h4v-5H4v5zm6 0h4V9h-4v9zm6 0h4V4h-4v14z" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (icon === 'morning') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2" />
      </svg>
    );
  }
  if (icon === 'evening') {
    return (
      <svg {...common}>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
    );
  }
  if (icon === 'milk') {
    return (
      <svg {...common}>
        <path d="M12 2.7l4.6 5.4A6.5 6.5 0 1 1 7.4 8.1L12 2.7z" />
      </svg>
    );
  }
  if (icon === 'focus') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="M15.5 8.5L14 14l-5.5 1.5L10 10z" />
      </svg>
    );
  }
  if (icon === 'relaxation') {
    return (
      <svg {...common}>
        <path d="M12 3c2.5 3.2 2.5 6.8 0 9-2.5-2.2-2.5-5.8 0-9z" />
        <path d="M12 12c-4.5 0-7.5-3.2-7-6 3.2.2 5.7 2.4 7 6z" />
        <path d="M12 12c4.5 0 7.5-3.2 7-6-3.2.2-5.7 2.4-7 6z" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="8" />
      <path d="M8 12h8" />
    </svg>
  );
}

function ChatRecommendationCard({ tea, reason = '', rank = null, isSaved = false, onToggleBookmark, onOpenTea }) {
  const flavors = formatList(tea.flavor_notes);
  const strength = toRating(tea.strength_1to5);
  const swatch = getLiquorSwatchColor(tea.liquor_color);
  const brewSpecs = getEffectiveBrewSpecs(tea);

  return (
    <div className="sommelier-pick-card">
      <div className="sommelier-pick-top">
        <div className="sommelier-pick-title-wrap">
          {rank && <span className="rank-badge">#{rank} Match</span>}
          <div className="sommelier-pick-name-row">
            {swatch && (
              <span className="liquor-swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
            )}
            <strong>{formatValue(tea.estate)}</strong>
          </div>
          <span className="sommelier-pick-sub">
            {formatFlush(tea.flush)} · {formatValue(tea.tea_type)}
          </span>
        </div>

        {onToggleBookmark && (
          <button
            type="button"
            className={`variant-heart-btn ${isSaved ? 'saved' : ''}`}
            aria-pressed={isSaved}
            aria-label={isSaved ? 'Remove bookmark' : 'Save tea bookmark'}
            onClick={() => onToggleBookmark(tea)}
          >
            {isSaved ? '♥' : '♡'}
          </button>
        )}
      </div>

      <div className="pick-infographic-strip">
        {strength && (
          <span className="mini-stat-chip">
            <span className="mini-stat-dots" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={`c-pip ${n <= strength ? 'on' : ''}`} />
              ))}
            </span>
            {strength}/5
          </span>
        )}
        <span className={`mini-stat-chip ${brewSpecs.tempIsRef ? 'is-ref' : ''}`}>
          {brewSpecs.tempIsRef ? `~${brewSpecs.temp}°C` : `${brewSpecs.temp}°C`}
        </span>
        <span className={`mini-stat-chip ${brewSpecs.timeIsRef ? 'is-ref' : ''}`}>
          {brewSpecs.timeIsRef ? `~${brewSpecs.time}m` : `${brewSpecs.time}m`}
        </span>
        <SeasonBadge flush={tea.flush} compact />
      </div>

      {flavors.length > 0 && (
        <p className="sommelier-pick-flavors">{flavors.slice(0, 3).join(' · ')}</p>
      )}
      {reason && <p className="sommelier-pick-reason">{reason}</p>}

      <button
        type="button"
        className="btn btn-primary btn-sm sommelier-open-btn"
        onClick={() => onOpenTea(tea, rank ? `#${rank} Sommelier Match` : 'Chiya Sommelier')}
      >
        Inspect Card &rarr;
      </button>
    </div>
  );
}

export default function ChiyaSommelier({
  teas = [],
  savedKeys = [],
  onToggleBookmark = null,
  onSelectTea,
  mode = 'tab',
  initialQuery = '',
  startWithQuiz = false,
  onClose = null,
}) {
  const [messages, setMessages] = useState(() => loadTeaChat(GLOBAL_CHAT_KEY));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [quizOpen, setQuizOpen] = useState(Boolean(startWithQuiz));
  const [quizStep, setQuizStep] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState({ strength: '', time: '', milk: '', bestFor: '' });

  const tasteProfile = loadTasteProfile();
  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);
  const firedInitialRef = useRef('');

  const hasBestForData = useMemo(
    () => teas.some((t) => Array.isArray(t.best_for) && t.best_for.some((x) => !isUnverified(x))),
    [teas]
  );

  const questions = useMemo(
    () => (hasBestForData ? [...BASE_QUESTIONS, BEST_FOR_QUESTION] : BASE_QUESTIONS),
    [hasBestForData]
  );

  async function askChiya(questionText) {
    const trimmed = String(questionText || '').trim();
    if (!trimmed || loading) return;

    setQuizOpen(false);
    const historyForRequest = messages.slice(-4).map(({ role, text }) => ({ role, text }));
    const withUser = [...messages, { role: 'user', text: trimmed }].slice(-4);
    setMessages(withUser);
    saveTeaChat(GLOBAL_CHAT_KEY, withUser);
    setInput('');
    setLoading(true);
    setError('');

    try {
      const currentProfile = loadTasteProfile();
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tea: null,
          question: trimmed,
          history: historyForRequest,
          memory: {
            tasteProfile: currentProfile,
            savedTeas: savedKeys.map((k) => k.split('|').slice(0, 2).join(' ')),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Chiya guide unavailable right now.');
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
        saveTeaChat(GLOBAL_CHAT_KEY, updated);
        return updated;
      });
    } catch (err) {
      setError(err.message || 'Could not reach Chiya guide.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (startWithQuiz) {
      setQuizOpen(true);
      setQuizStep(0);
    }
  }, [startWithQuiz]);

  useEffect(() => {
    const q = String(initialQuery || '').trim();
    if (q && firedInitialRef.current !== q) {
      firedInitialRef.current = q;
      askChiya(q);
    }
  }, [initialQuery]);

  async function submitTasteQuiz(finalAnswers) {
    saveTasteProfile(finalAnswers);
    setQuizOpen(false);
    setQuizStep(0);

    const summaryText = `Find tea for: ${finalAnswers.strength}, ${finalAnswers.time}, ${
      finalAnswers.milk === 'yes' ? 'with milk' : 'plain'
    }${finalAnswers.bestFor ? `, ${finalAnswers.bestFor}` : ''}`;

    const withUser = [...messages, { role: 'user', text: summaryText }].slice(-4);
    setMessages(withUser);
    saveTeaChat(GLOBAL_CHAT_KEY, withUser);
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalAnswers),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not rank tea recommendations.');
      }

      const picks = data.recommendations || [];
      const assistantMsg = {
        role: 'assistant',
        text:
          picks.length > 0
            ? `Matched your top ${picks.length} teas and saved your taste profile for future chats.`
            : 'No matching lots found in the current catalog.',
        intent: 'recommend',
        headline: 'Your Top 3 Taste Matches',
        steps: [
          { icon: 'spark', label: 'Body', value: finalAnswers.strength === 'bold' ? 'Bold cup' : 'Mild floral' },
          { icon: 'time', label: 'Moment', value: finalAnswers.time || 'Morning' },
          { icon: 'cup', label: 'Prep', value: finalAnswers.milk === 'yes' ? 'Takes milk' : 'Serve plain' },
        ],
        highlights: [],
        visualCard: {
          type: 'recommend',
          headline: 'Your Personal Tasting Flight',
          sub: `${finalAnswers.strength} · ${finalAnswers.time} · ${finalAnswers.milk === 'yes' ? 'with milk' : 'plain'}`,
          steps: [],
        },
        rankedPicks: picks,
      };
      setMessages((prev) => {
        const updated = [...prev, assistantMsg].slice(-4);
        saveTeaChat(GLOBAL_CHAT_KEY, updated);
        return updated;
      });
    } catch (err) {
      setError(err.message || 'Quiz matching failed.');
    } finally {
      setLoading(false);
    }
  }

  function handleQuizOption(key, value) {
    const next = { ...quizAnswers, [key]: value };
    setQuizAnswers(next);
    if (quizStep < questions.length - 1) {
      setQuizStep((prev) => prev + 1);
    } else {
      submitTasteQuiz(next);
    }
  }

  function startTasteQuiz() {
    setQuizAnswers({ strength: '', time: '', milk: '', bestFor: '' });
    setQuizStep(0);
    setQuizOpen(true);
    setError('');
  }

  function handleClear() {
    setMessages([]);
    setQuizOpen(false);
    setError('');
    clearTeaChat(GLOBAL_CHAT_KEY);
  }

  const currentQuestion = questions[quizStep] || questions[0];

  return (
    <section
      className={`sommelier-shell ${mode === 'drawer' ? 'is-drawer' : 'card sommelier-tab-card'}`}
      aria-label="Chiya Sommelier Chatbot and Taste Recommender"
    >
      <div className="sommelier-head">
        <div className="sommelier-brand-wrap">
          <img src={chiyaGuideImg} alt="Chiya Tea Sommelier guide" className="sommelier-avatar-img" />
          <div>
            <h2 className="sommelier-title">Chiya Sommelier</h2>
            <p className="sommelier-sub">Recommendations, pairings &amp; steep help</p>
          </div>
        </div>
        <div className="sommelier-head-actions">
          {messages.length > 0 && (
            <button type="button" className="btn-link" onClick={handleClear}>
              Clear
            </button>
          )}
          {mode === 'drawer' && onClose && (
            <button
              type="button"
              className="btn btn-secondary btn-sm sommelier-close-btn"
              aria-label="Close Chiya chatbot"
              onClick={onClose}
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {tasteProfile?.strength && (
        <div className="memory-pill-row">
          <span className="memory-dot" aria-hidden="true" />
          <span className="memory-label">Taste Profile:</span>
          <span className="memory-chip">{tasteProfile.strength}</span>
          {tasteProfile.time && <span className="memory-chip">{tasteProfile.time}</span>}
          <span className="memory-chip">{tasteProfile.milk === 'yes' ? 'with milk' : 'plain'}</span>
        </div>
      )}

      {messages.length === 0 && !quizOpen && (
        <div className="sommelier-welcome-card">
          <img
            src={tasteMatcherImg}
            alt="First, second, and autumn flush Darjeeling tasting flight"
            className="sommelier-welcome-art"
          />
          <p className="sommelier-welcome-copy">
            Ask naturally for a tea pick, brew guide, or launch the interactive 30-second Taste Quiz below.
          </p>
        </div>
      )}

      <div className="chip-row chat-suggestions sommelier-starters">
        {QUICK_STARTERS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`btn btn-chip chat-q-chip ${item.action === 'quiz' && quizOpen ? 'is-active' : ''}`}
            disabled={loading}
            onClick={() => (item.action === 'quiz' ? startTasteQuiz() : askChiya(item.query))}
          >
            {item.action === 'quiz' ? '✨ ' : ''}
            {item.label}
          </button>
        ))}
      </div>

      {quizOpen && currentQuestion && (
        <div className="sommelier-quiz-box" aria-label="Interactive Tea Matchmaker Quiz">
          <div className="quiz-progress sommelier-quiz-prog">
            <span className="flush-pill">
              Taste Match · {quizStep + 1} / {questions.length}
            </span>
            <button type="button" className="btn-link" onClick={() => setQuizOpen(false)}>
              Cancel
            </button>
          </div>

          <h3 className="sommelier-quiz-q">{currentQuestion.prompt}</h3>

          <div className="quiz-options sommelier-quiz-opts">
            {currentQuestion.options.map((opt) => (
              <button
                key={opt.title}
                type="button"
                disabled={loading}
                className="quiz-option-card sommelier-opt-card"
                onClick={() => handleQuizOption(currentQuestion.key, opt.value)}
              >
                <span className="quiz-opt-icon">
                  <QuizOptionIcon icon={opt.icon} />
                </span>
                <span className="quiz-opt-text">
                  <strong>{opt.title}</strong>
                  <span>{opt.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.length > 0 && (
        <div className="chat-messages sommelier-feed">
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-bubble ${msg.role}`}>
              <span className="chat-role">{msg.role === 'user' ? 'You' : 'Chiya Guide'}</span>
              {msg.visualCard && <ChatVisualCard card={msg.visualCard} allTeas={teas} />}
              {!msg.visualCard && msg.headline && <p className="chat-headline">{msg.headline}</p>}
              {!msg.visualCard && <ChatStepRail steps={msg.steps} />}
              <p className="chat-text">{msg.text}</p>

              {Array.isArray(msg.rankedPicks) && msg.rankedPicks.length > 0 && (
                <div className="sommelier-picks-list">
                  {msg.rankedPicks.map((pick, pIdx) => (
                    <ChatRecommendationCard
                      key={`${getTeaKey(pick.tea)}-${pIdx}`}
                      tea={pick.tea}
                      reason={pick.reason}
                      rank={pIdx + 1}
                      isSaved={savedSet.has(getTeaKey(pick.tea))}
                      onToggleBookmark={onToggleBookmark}
                      onOpenTea={onSelectTea}
                    />
                  ))}
                </div>
              )}

              {Array.isArray(msg.suggestedTeas) && msg.suggestedTeas.length > 0 && (
                <div className="sommelier-picks-list">
                  {msg.suggestedTeas.map((rec, rIdx) => (
                    <ChatRecommendationCard
                      key={`${getTeaKey(rec)}-${rIdx}`}
                      tea={rec}
                      isSaved={savedSet.has(getTeaKey(rec))}
                      onToggleBookmark={onToggleBookmark}
                      onOpenTea={onSelectTea}
                    />
                  ))}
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

      <form
        className="chat-form"
        onSubmit={(e) => {
          e.preventDefault();
          askChiya(input);
        }}
      >
        <input
          type="text"
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for a tea match, brew tip, or garden..."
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
