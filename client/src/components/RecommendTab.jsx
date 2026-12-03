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

function SavedTeasSection({ savedTeas, savedSet, onToggleBookmark }) {
  const [expandedSavedKey, setExpandedSavedKey] = useState(null);

  return (
    <section className="card" aria-label="Saved teas">
      <h2 className="card-title">Saved ({savedTeas.length})</h2>
      <p className="card-subtitle">
        Your bookmarked teas stored locally on this device (no account required).
      </p>

      {savedTeas.length === 0 ? (
        <p className="muted-inline">
          Tap the ♥ Save button on any result or recommendation card to keep it here.
        </p>
      ) : (
        <div className="rec-list">
          {savedTeas.map((tea, idx) => {
            const key = getTeaKey(tea);
            const flavors = formatList(tea.flavor_notes);
            const isOpen = expandedSavedKey === key;
            return (
              <div key={`${key}-${idx}`} className="rec-item">
                <div className="rec-top">
                  <div>
                    <h3 className="rec-estate">{formatValue(tea.estate)}</h3>
                    <p className="rec-meta">
                      {formatFlush(tea.flush)}
                      {flavors.length > 0 ? ` · ${flavors.slice(0, 3).join(', ')}` : ''}
                    </p>
                  </div>
                  <div className="rec-actions">
                    <button
                      type="button"
                      className="btn btn-chip"
                      onClick={() => setExpandedSavedKey(isOpen ? null : key)}
                    >
                      {isOpen ? 'Hide' : 'View'}
                    </button>
                    <button
                      type="button"
                      className="bookmark-btn saved"
                      aria-label="Remove bookmark"
                      onClick={() => onToggleBookmark(tea)}
                    >
                      ♥
                    </button>
                  </div>
                </div>
                {isOpen && (
                  <div className="rec-expanded">
                    <TeaResultCard
                      tea={tea}
                      sourceLabel="Saved Tea"
                      isSaved={savedSet.has(key)}
                      onToggleBookmark={onToggleBookmark}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function RecommendTab({ teas = [], savedKeys = [], onToggleBookmark = null }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ strength: '', time: '', milk: '', bestFor: '' });
  const [results, setResults] = useState(null);
  const [expandedIndex, setExpandedIndex] = useState(null);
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
      setExpandedIndex(0);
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
    setExpandedIndex(null);
    setError('');
  }

  if (results) {
    return (
      <div className="tab-stack">
        <section className="card">
          <div className="quiz-result-head">
            <div>
              <h2 className="card-title">Your Top 3 Tea Picks</h2>
              <p className="card-subtitle">
                Preference: {answers.strength}, {answers.time},{' '}
                {answers.milk === 'yes' ? 'with milk' : 'no milk'}
                {answers.bestFor ? `, ${answers.bestFor}` : ''}
              </p>
            </div>
            <button type="button" className="btn btn-secondary" onClick={resetQuiz}>
              Retake Quiz
            </button>
          </div>

          {results.length === 0 ? (
            <p className="card-subtitle">No teas found in data/teas.json.</p>
          ) : (
            <div className="rec-list">
              {results.map((item, idx) => {
                const { tea, reason } = item;
                const key = getTeaKey(tea);
                const isSaved = savedSet.has(key);
                const flavors = formatList(tea.flavor_notes);
                const isOpen = expandedIndex === idx;
                return (
                  <div key={`${tea.estate}-${tea.flush}-${idx}`} className="rec-item">
                    <div className="rec-top">
                      <div>
                        <span className="rank-badge">#{idx + 1} Pick</span>
                        <h3 className="rec-estate">{formatValue(tea.estate)}</h3>
                        <p className="rec-meta">
                          {formatFlush(tea.flush)}
                          {flavors.length > 0 ? ` · ${flavors.join(', ')}` : ''}
                        </p>
                      </div>
                      <div className="rec-actions">
                        <button
                          type="button"
                          className="btn btn-chip rec-share-btn"
                          aria-label={`Share ${formatValue(tea.estate)} card`}
                          onClick={() => setShareTea(tea)}
                        >
                          Share
                        </button>
                        {onToggleBookmark && (
                          <button
                            type="button"
                            className={`bookmark-btn ${isSaved ? 'saved' : ''}`}
                            aria-pressed={isSaved}
                            aria-label={isSaved ? 'Remove bookmark' : 'Save recommendation'}
                            onClick={() => onToggleBookmark(tea)}
                          >
                            {isSaved ? '♥' : '♡'}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn-chip"
                          onClick={() => setExpandedIndex(isOpen ? null : idx)}
                        >
                          {isOpen ? 'Hide details' : 'View details'}
                        </button>
                      </div>
                    </div>
                    <p className="rec-reason">{reason}</p>
                    {isOpen && (
                      <div className="rec-expanded">
                        <TeaResultCard
                          tea={tea}
                          sourceLabel={`#${idx + 1} Recommendation`}
                          isSaved={isSaved}
                          onToggleBookmark={onToggleBookmark}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <SavedTeasSection
          savedTeas={savedTeas}
          savedSet={savedSet}
          onToggleBookmark={onToggleBookmark}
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
              disabled={loading}
              className={`quiz-option-btn ${
                answers[currentQuestion.key] === opt.value && opt.value !== '' ? 'selected' : ''
              }`}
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
              disabled={loading}
              onClick={() => setStep(step - 1)}
            >
              &larr; Back to previous question
            </button>
          </div>
        )}
      </section>

      <SavedTeasSection
        savedTeas={savedTeas}
        savedSet={savedSet}
        onToggleBookmark={onToggleBookmark}
      />
    </div>
  );
}
