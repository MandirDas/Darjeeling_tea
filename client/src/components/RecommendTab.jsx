import { useMemo, useState } from 'react';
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
import { saveTasteProfile } from '../utils/memory.js';
import SeasonBadge from './SeasonBadge.jsx';
import ShareCardModal from './ShareCardModal.jsx';
import TeaResultCard from './TeaResultCard.jsx';

const BASE_QUESTIONS = [
  {
    key: 'strength',
    prompt: 'Preferred body & strength?',
    options: [
      {
        value: 'mild',
        title: 'Mild & Delicate',
        hint: 'Floral lift, gentle briskness',
        icon: 'mild',
      },
      {
        value: 'bold',
        title: 'Bold & Full-Bodied',
        hint: 'Richer muscatel depth',
        icon: 'bold',
      },
    ],
  },
  {
    key: 'time',
    prompt: 'When will you sip this cup?',
    options: [
      {
        value: 'morning',
        title: 'Morning',
        hint: 'Crisp, lively wake-up cup',
        icon: 'morning',
      },
      {
        value: 'evening',
        title: 'Afternoon / Evening',
        hint: 'Smooth, unhurried pace',
        icon: 'evening',
      },
    ],
  },
  {
    key: 'milk',
    prompt: 'How do you take your tea?',
    options: [
      {
        value: 'no',
        title: 'Plain (No Milk)',
        hint: 'Pure Darjeeling aromatics',
        icon: 'nomilk',
      },
      {
        value: 'yes',
        title: 'With Milk',
        hint: 'Sturdier cup texture',
        icon: 'milk',
      },
    ],
  },
];

const BEST_FOR_QUESTION = {
  key: 'bestFor',
  prompt: 'Cup mood or goal?',
  options: [
    {
      value: 'relaxation',
      title: 'Relaxation',
      hint: 'Calm & unwind',
      icon: 'relaxation',
    },
    {
      value: 'focus',
      title: 'Focus & Clarity',
      hint: 'Steady alertness',
      icon: 'focus',
    },
    {
      value: 'refreshment',
      title: 'Refreshment',
      hint: 'Light natural lift',
      icon: 'refreshment',
    },
    {
      value: '',
      title: 'No Preference',
      hint: 'Match on strength & style',
      icon: 'skip',
    },
  ],
};

function QuizOptionIcon({ icon }) {
  const common = {
    width: 22,
    height: 22,
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    viewBox: '0 0 24 24',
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
  if (icon === 'nomilk') {
    return (
      <svg {...common}>
        <path d="M5 10h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5v-5z" />
        <path d="M16 11h2.5a2.5 2.5 0 0 1 0 5H16" />
        <path d="M9 5c0 1 1 1.5 1 2.5M12 4c0 1 1 1.5 1 2.5" />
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
  if (icon === 'relaxation') {
    return (
      <svg {...common}>
        <path d="M12 3c2.5 3.2 2.5 6.8 0 9-2.5-2.2-2.5-5.8 0-9z" />
        <path d="M12 12c-4.5 0-7.5-3.2-7-6 3.2.2 5.7 2.4 7 6z" />
        <path d="M12 12c4.5 0 7.5-3.2 7-6-3.2.2-5.7 2.4-7 6z" />
        <path d="M5 17h14" />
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
  if (icon === 'refreshment') {
    return (
      <svg {...common}>
        <path d="M4 8h11a3 3 0 1 0-3-3M4 12h14a3 3 0 1 1-3 3M4 16h8a2.5 2.5 0 1 1-2.5 2.5" />
      </svg>
    );
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8" />
    </svg>
  );
}

function SavedTeasSection({ savedTeas, onToggleBookmark, onOpenTea }) {
  return (
    <div className="tab-stack" aria-label="Saved teas">
      <section className="card">
        <div className="atlas-head-row">
          <div>
            <h2 className="card-title">Saved Shelf</h2>
            <p className="card-subtitle compact-sub">Stored offline on this device</p>
          </div>
          <span className="atlas-count-pill">{savedTeas.length} saved</span>
        </div>

        {savedTeas.length === 0 && (
          <p className="muted-inline">Tap ♥ Save on any tea card to keep it here.</p>
        )}
      </section>

      {savedTeas.map((tea, idx) => {
        const key = getTeaKey(tea);
        const flavors = formatList(tea.flavor_notes);
        const swatch = getLiquorSwatchColor(tea.liquor_color);
        return (
          <article key={`${key}-${idx}`} className="card rec-pick-card">
            <div className="rec-card-head">
              <div>
                <span className="flush-pill">{formatFlush(tea.flush)}</span>
                <h3 className="rec-estate">{formatValue(tea.estate)}</h3>
              </div>
              {onToggleBookmark && (
                <button
                  type="button"
                  className="bookmark-btn saved"
                  aria-label="Remove bookmark"
                  onClick={() => onToggleBookmark(tea)}
                >
                  ♥
                </button>
              )}
            </div>
            <div className="rec-visual-meta">
              {swatch && (
                <span className="liquor-swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
              )}
              <span className="rec-meta">
                {formatValue(tea.tea_type)}
                {flavors.length > 0 ? ` · ${flavors.slice(0, 3).join(', ')}` : ''}
              </span>
            </div>
            <div className="rec-card-footer">
              <button
                type="button"
                className="btn btn-secondary btn-sm rec-view-btn"
                onClick={() => onOpenTea(tea, 'Saved Tea')}
              >
                View details &rarr;
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function RecommendTab({ teas = [], savedKeys = [], onToggleBookmark = null }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ strength: '', time: '', milk: '', bestFor: '' });
  const [results, setResults] = useState(null);
  const [selectedTeaItem, setSelectedTeaItem] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [shareTea, setShareTea] = useState(null);

  const hasBestForData = useMemo(
    () => teas.some((t) => Array.isArray(t.best_for) && t.best_for.some((x) => !isUnverified(x))),
    [teas]
  );

  const questions = useMemo(
    () => (hasBestForData ? [...BASE_QUESTIONS, BEST_FOR_QUESTION] : BASE_QUESTIONS),
    [hasBestForData]
  );

  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);
  const savedTeas = useMemo(
    () => teas.filter((t) => savedSet.has(getTeaKey(t))),
    [teas, savedSet]
  );

  async function submitQuiz(finalAnswers) {
    saveTasteProfile(finalAnswers);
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
        throw new Error(data.error || 'Could not calculate recommendations.');
      }
      setResults(data.recommendations || []);
      setSelectedTeaItem(null);
    } catch (err) {
      setError(err.message || 'Failed to load recommendations.');
    } finally {
      setLoading(false);
    }
  }

  function handleOptionSelect(key, value) {
    const nextAnswers = { ...answers, [key]: value };
    setAnswers(nextAnswers);
    if (step < questions.length - 1) {
      setStep(step + 1);
    } else {
      submitQuiz(nextAnswers);
    }
  }

  function resetQuiz() {
    setStep(0);
    setAnswers({ strength: '', time: '', milk: '', bestFor: '' });
    setResults(null);
    setSelectedTeaItem(null);
    setError('');
  }

  if (selectedTeaItem?.tea) {
    return (
      <div className="tab-stack">
        <div className="result-page-nav">
          <button
            type="button"
            className="btn btn-secondary back-btn"
            onClick={() => setSelectedTeaItem(null)}
          >
            &larr; Back to {results ? 'Top 3 Picks' : 'Quiz'}
          </button>
          {results && (
            <button type="button" className="btn-link" onClick={resetQuiz}>
              Retake Quiz
            </button>
          )}
        </div>

        <TeaResultCard
          tea={selectedTeaItem.tea}
          teas={teas}
          sourceLabel={selectedTeaItem.sourceLabel}
          isSaved={savedSet.has(getTeaKey(selectedTeaItem.tea))}
          onToggleBookmark={onToggleBookmark}
          onSelectTea={(nextTea) =>
            setSelectedTeaItem({ tea: nextTea, sourceLabel: 'Chiya Concierge' })
          }
        />
      </div>
    );
  }

  if (results) {
    return (
      <div className="tab-stack">
        <section className="card quiz-summary-card">
          <div className="quiz-result-head">
            <div>
              <h2 className="card-title">Your Top 3 Matches</h2>
              <p className="card-subtitle">
                {answers.strength} · {answers.time} · {answers.milk === 'yes' ? 'milk' : 'plain'}
                {answers.bestFor ? ` · ${answers.bestFor}` : ''}
              </p>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetQuiz}>
              Retake Quiz
            </button>
          </div>
          {results.length === 0 && <p className="card-subtitle">No teas found in data/teas.json.</p>}
        </section>

        {results.map((item, idx) => {
          const { tea, reason } = item;
          const key = getTeaKey(tea);
          const isSaved = savedSet.has(key);
          const flavors = formatList(tea.flavor_notes);
          const strength = toRating(tea.strength_1to5);
          const swatch = getLiquorSwatchColor(tea.liquor_color);
          const brewSpecs = getEffectiveBrewSpecs(tea);
          return (
            <article key={`${tea.estate}-${tea.flush}-${idx}`} className="card rec-pick-card">
              <div className="rec-card-head">
                <div>
                  <span className="rank-badge">#{idx + 1} Pick</span>
                  <h3 className="rec-estate">{formatValue(tea.estate)}</h3>
                </div>
                {onToggleBookmark && (
                  <button
                    type="button"
                    className={`bookmark-btn ${isSaved ? 'saved' : ''}`}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? 'Remove bookmark' : 'Save recommendation'}
                    onClick={() => onToggleBookmark(tea)}
                  >
                    <span aria-hidden="true">{isSaved ? '♥' : '♡'}</span>{' '}
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                )}
              </div>

              <div className="rec-visual-meta">
                {swatch && (
                  <span className="liquor-swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
                )}
                <span className="rec-meta">
                  {formatFlush(tea.flush)}
                  {flavors.length > 0 ? ` · ${flavors.slice(0, 3).join(', ')}` : ''}
                </span>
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

              <p className="rec-reason">{reason}</p>

              <div className="rec-card-footer">
                <button
                  type="button"
                  className="btn btn-primary btn-sm rec-view-btn"
                  onClick={() =>
                    setSelectedTeaItem({ tea, sourceLabel: `#${idx + 1} Match` })
                  }
                >
                  View details &rarr;
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm rec-share-btn"
                  aria-label={`Share ${formatValue(tea.estate)} card`}
                  onClick={() => setShareTea(tea)}
                >
                  Share
                </button>
              </div>
            </article>
          );
        })}

        <SavedTeasSection
          savedTeas={savedTeas}
          onToggleBookmark={onToggleBookmark}
          onOpenTea={(tea, sourceLabel) => setSelectedTeaItem({ tea, sourceLabel })}
        />

        {shareTea && <ShareCardModal tea={shareTea} teas={teas} onClose={() => setShareTea(null)} />}
      </div>
    );
  }

  const currentQuestion = questions[step] || questions[0];

  return (
    <div className="tab-stack">
      <section className="card quiz-card">
        <div className="quiz-progress">
          <span className="flush-pill">
            Step {step + 1} / {questions.length}
          </span>
          <div className="progress-dots" aria-hidden="true">
            {questions.map((q, idx) => (
              <span key={q.key} className={`progress-dot ${idx <= step ? 'active' : ''}`} />
            ))}
          </div>
        </div>

        <h2 className="card-title">{currentQuestion.prompt}</h2>

        <div className="quiz-options">
          {currentQuestion.options.map((opt) => (
            <button
              key={opt.value || 'skip'}
              type="button"
              className={`quiz-option-btn ${answers[currentQuestion.key] === opt.value ? 'selected' : ''}`}
              disabled={loading}
              onClick={() => handleOptionSelect(currentQuestion.key, opt.value)}
            >
              <span className="quiz-opt-icon" aria-hidden="true">
                <QuizOptionIcon icon={opt.icon} />
              </span>
              <span className="quiz-opt-text">
                <strong className="option-title">{opt.title}</strong>
                <span className="option-hint">{opt.hint}</span>
              </span>
            </button>
          ))}
        </div>

        {error && (
          <div className="status-banner error" role="alert">
            {error}
          </div>
        )}

        {step > 0 && (
          <div className="quiz-footer">
            <button
              type="button"
              className="btn-link"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              &larr; Previous step
            </button>
          </div>
        )}
      </section>

      <SavedTeasSection
        savedTeas={savedTeas}
        onToggleBookmark={onToggleBookmark}
        onOpenTea={(tea, sourceLabel) => setSelectedTeaItem({ tea, sourceLabel })}
      />
    </div>
  );
}
