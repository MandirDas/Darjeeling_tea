import { useEffect, useState } from 'react';

const SUGGESTED_QUESTIONS = [
  'How should I brew this?',
  'What food pairs well with this tea?',
  'Is this strong or mild?',
];

export default function TeaChatBox({ tea }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const teaKey = tea ? `${tea.estate}|${tea.flush}|${(tea.source_urls || [])[0] || ''}` : '';

  useEffect(() => {
    setMessages([]);
    setInput('');
    setError('');
    setLoading(false);
  }, [teaKey]);

  async function askQuestion(questionText) {
    const trimmed = questionText.trim();
    if (!trimmed || loading || !tea) return;

    const historyForRequest = messages.slice(-4);
    const nextMessages = [...messages, { role: 'user', text: trimmed }].slice(-4);
    setMessages(nextMessages);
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
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not answer right now.');
      }
      setMessages((prev) => [...prev, { role: 'assistant', text: data.reply }].slice(-4));
    } catch (err) {
      setError(err.message || 'Chat failed.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    askQuestion(input);
  }

  return (
    <section className="card chat-card" aria-label="Ask about this tea">
      <h3 className="section-heading">Ask about this tea</h3>
      <p className="chat-sub">
        Answers are grounded in this tea&apos;s verified catalog facts (general pairing tips are labelled).
      </p>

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
          placeholder="Ask about flavor, brewing, or food pairing..."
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
