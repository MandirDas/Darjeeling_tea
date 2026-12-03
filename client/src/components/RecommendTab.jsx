import { useMemo, useState } from 'react';
import { formatFlush, formatList, formatValue, getTeaKey, isUnverified } from '../utils/format.js';
import { saveTasteProfile } from '../utils/memory.js';
import ShareCardModal from './ShareCardModal.jsx';
import TeaResultCard from './TeaResultCard.jsx';

const BASE_QUESTIONS = [
  {
    key: 'strength',
    prompt: 'How do you like the strength of your cup?',
    options: [
      {
        value: 'mild',
        title: 'Mild & Delicate',
        hint: 'Light body, gentle floral notes, low briskness',
      },
      {
        value: 'bold',
        title: 'Bold & Full-Bodied',
        hint: 'Richer flavor, deeper colour, noticeable briskness',
      },
    ],
  },
  {
    key: 'time',
    prompt: 'When do you usually drink this tea?',
    options: [
      {
        value: 'morning',
        title: 'Morning',
        hint: 'Bright, crisp cup to start the day',
      },
      {
        value: 'evening',
        title: 'Afternoon / Evening',
        hint: 'Smooth, comforting cup for later in the day',
      },
    ],
  },
  {
    key: 'milk',
    prompt: 'Will you add milk?',
    options: [
      {
        value: 'no',
        title: 'Without Milk (Plain)',
        hint: 'Best to taste subtle Darjeeling aromas',
      },
      {
        value: 'yes',
        title: 'With Milk',
        hint: 'Prefer a tea that holds up to a splash of milk',
      },
    ],
  },
];

const BEST_FOR_QUESTION = {
  key: 'bestFor',
  prompt: 'What do you want from your cup? (Optional)',
  options: [
    {
      value: 'relaxation',
      title: 'Relaxation',
      hint: 'Unwind, calm pace, gentle stress relief',
    },
    {
      value: 'focus',
      title: 'Focus & Clarity',
      hint: 'Alertness and clear-headed concentration',
    },
    {
      value: 'refreshment',
      title: 'Refreshment',
      hint: 'Crisp lift and gentle natural energy',
    },
    {
      value: '',
      title: 'No Preference / Skip',
      hint: 'Match purely on strength, time, and milk',
    },
  ],
};

function SavedTeasSection({ savedTeas, onToggleBookmark, onOpenTea }) {
  return (
    <div className="tab-stack" aria-label="Saved teas">
      <section className="card">
        <h2 className="card-title">Saved ({savedTeas.length})</h2>
        <p className="card-subtitle">
          Your bookmarked teas stored locally on this device (no account required).
        </p>

        {savedTeas.length === 0 && (
          <p className="muted-inline">
            Tap the ♥ Save button on any result or recommendation card to keep it here.
          </p>
        )}
      </section>

      {savedTeas.map((tea, idx) => {
        const key = getTeaKey(tea);
        const flavors = formatList(tea.flavor_notes);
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
            <p className="rec-meta">
              {formatValue(tea.tea_type)}
              {flavors.length > 0 ? ` · ${flavors.slice(0, 3).join(', ')}` : ''}
            </p>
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

  // Dedicated full-width Result Page view (uniform with Scan & Discover)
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
          sourceLabel={selectedTeaItem.sourceLabel}
          isSaved={savedSet.has(getTeaKey(selectedTeaItem.tea))}
          onToggleBookmark={onToggleBookmark}
          onSelectTea={(nextTea) =>
            setSelectedTeaItem({ tea: nextTea, sourceLabel: 'Tea Guide suggestion' })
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
              <h2 className="card-title">Your Top 3 Tea Picks</h2>
              <p className="card-subtitle">
                Preference: {answers.strength}, {answers.time},{' '}
                {answers.milk === 'yes' ? 'with milk' : 'no milk'}
                {answers.bestFor ? `, ${answers.bestFor}` : ''}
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

              <p className="rec-meta">
                {formatFlush(tea.flush)}
                {flavors.length > 0 ? ` · ${flavors.join(', ')}` : ''}
              </p>
              <p className="rec-reason">{reason}</p>

              <div className="rec-card-footer">
                <button
                  type="button"
                  className="btn btn-primary btn-sm rec-view-btn"
                  onClick={() =>
                    setSelectedTeaItem({ tea, sourceLabel: `#${idx + 1} Recommendation` })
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

        {shareTea && <ShareCardModal tea={shareTea} onClose={() => setShareTea(null)} />}
      </div>
    );
  }

  const currentQuestion = questions[step] || questions[0];

  return (
    <div className="tab-stack">
      <section className="card quiz-card">
        <div className="quiz-progress">
          <span className="flush-pill">
            Question {step + 1} of {questions.length}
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
              <strong className="option-title">{opt.title}</strong>
              <span className="option-hint">{opt.hint}</span>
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
              &larr; Previous question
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
