import { useEffect, useMemo, useState } from 'react';
import { loadBookmarks } from '../utils/bookmarks.js';
import { formatFlush, getTeaKey } from '../utils/format.js';
import { clearTeaChat, loadTasteProfile, loadTeaChat, saveTeaChat } from '../utils/memory.js';

const SUGGESTED_QUESTIONS = [
  'How should I brew this?',
  'Recommend a bolder tea',
  'Does this fit my taste?',
  'What food pairs well?',
];

export default function TeaChatBox({ tea, onSelectTea = null }) {
  const teaKey = useMemo(() => getTeaKey(tea), [tea]);

  const [messages, setMessages] = useState(() => loadTeaChat(teaKey));
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const tasteProfile = useMemo(() => loadTasteProfile(), [teaKey]);
  const savedKeys = useMemo(() => loadBookmarks(), [teaKey]);

  const memorySummary = useMemo(() => {
    const parts = [];
    if (tasteProfile?.strength) {
      parts.push(`${tasteProfile.strength} / ${tasteProfile.time || 'any'} taste`);
    }
    if (savedKeys.length > 0) {
      parts.push(`${savedKeys.length} saved`);
    }
    return parts.join(' · ');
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
    <section className="card chat-card" aria-label="Ask about this tea">
      <div className="chat-head">
        <div>
          <h3 className="section-heading">Tea Guide Helper</h3>
          <p className="chat-sub">
            Grounded answers, catalog recommendations &amp; pairing tips.
          </p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="btn-link chat-clear-btn" onClick={handleClearChat}>
            Clear
          </button>
        )}
      </div>

      {memorySummary && (
        <div className="memory-pill" title="Remembered from your quiz and saved teas">
          Memory active: {memorySummary}
        </div>
      )}

      <div className="chip-row chat-suggestions">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            className="btn btn-chip"
            disabled={loading}
            onClick={() => askQuestion(q)}
          >
            {q}
          </button>
        ))}
      </div>

      {messages.length > 0 && (
        <div className="chat-messages">
          {messages.map((msg, idx) => (
            <div key={idx} className={`chat-bubble ${msg.role}`}>
              <span className="chat-role">{msg.role === 'user' ? 'You' : 'Tea Guide'}</span>
              <p className="chat-text">{msg.text}</p>
              {Array.isArray(msg.suggestedTeas) && msg.suggestedTeas.length > 0 && (
                <div className="chat-rec-row">
                  {msg.suggestedTeas.map((rec, rIdx) => (
                    <button
                      key={`${rec.estate}-${rec.flush}-${rIdx}`}
                      type="button"
                      className="chat-rec-pill"
                      onClick={() => onSelectTea && onSelectTea(rec)}
                    >
                      Open {rec.estate} ({formatFlush(rec.flush)}) &rarr;
                    </button>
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

      <form className="chat-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about brewing, stronger teas, or pairings..."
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
