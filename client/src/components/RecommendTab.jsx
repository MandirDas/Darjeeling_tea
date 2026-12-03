import { useState } from 'react';
import { formatFlush, formatList, formatValue, getTeaKey } from '../utils/format.js';
import TeaResultCard from './TeaResultCard.jsx';

const QUESTIONS = [
  {
    key: 'strength',
    stepLabel: 'Question 1 of 3',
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
    stepLabel: 'Question 2 of 3',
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
    stepLabel: 'Question 3 of 3',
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

export default function RecommendTab({ savedKeys = [], onToggleBookmark = null }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ strength: '', time: '', milk: '' });
  const [results, setResults] = useState(null);
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submitQuiz(finalAnswers) {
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
    if (step < QUESTIONS.length - 1) {
      setStep(step + 1);
    } else {
      submitQuiz(nextAnswers);
    }
  }

  function resetQuiz() {
    setStep(0);
    setAnswers({ strength: '', time: '', milk: '' });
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
                      <button
                        type="button"
                        className="btn btn-chip"
                        onClick={() => setExpandedIndex(isOpen ? null : idx)}
                      >
                        {isOpen ? 'Hide details' : 'View details'}
                      </button>
                    </div>
                    <p className="rec-reason">{reason}</p>
                    {isOpen && (
                      <div className="rec-expanded">
                        <TeaResultCard
                          tea={tea}
                          sourceLabel={`#${idx + 1} Recommendation`}
                          isSaved={savedKeys.includes(getTeaKey(tea))}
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
      </div>
    );
  }

  const currentQuestion = QUESTIONS[step];

  return (
    <section className="card quiz-card">
      <div className="quiz-progress">
        <span className="flush-pill">{currentQuestion.stepLabel}</span>
        <div className="progress-dots" aria-hidden="true">
          {QUESTIONS.map((q, idx) => (
            <span key={q.key} className={`progress-dot ${idx <= step ? 'active' : ''}`} />
          ))}
        </div>
      </div>

      <h2 className="card-title">{currentQuestion.prompt}</h2>

      <div className="quiz-options">
        {currentQuestion.options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            disabled={loading}
            className={`quiz-option-btn ${
              answers[currentQuestion.key] === opt.value ? 'selected' : ''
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
  );
}
