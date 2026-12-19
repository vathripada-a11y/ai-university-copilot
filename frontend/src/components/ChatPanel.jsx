import React, { useEffect, useRef, useState } from 'react';
import { Bot, Eraser, Send, Sparkles, UserRound } from 'lucide-react';
import { askCopilot } from '../api/copilot';
import { useAuth } from '../context/AuthContext';
import Card from './Card';

const ROLE_PROMPTS = {
  STUDENT: [
    'How is my attendance?',
    'What is my next class?',
    'Show my Monday timetable',
    'What are my pending assignments?',
    'Show recent notices'
  ],
  FACULTY: [
    'Show my teaching schedule today',
    'Summarize my class attendance',
    'Show recent notices'
  ],
  ADMIN: [
    'How many students are in the system?',
    'How many faculty members are there?',
    'How many active users?',
    'Give me a system overview',
    'Show recent notices'
  ]
};

const newMessage = (role, content, result = null) => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  role,
  content,
  status: result?.status || null,
  toolUsed: result?.toolUsed || null
});

const getStatusLabel = (message) => {
  if (message.status === 'BLOCKED') return 'Blocked';
  if (message.status === 'OK') return 'Answered';
  if (message.content.toLowerCase().includes('temporarily unavailable')) return 'Service unavailable';
  return 'Unsupported question';
};

const getStatusStyle = (status) => {
  if (status === 'OK') return 'bg-emerald-50 text-emerald-700';
  if (status === 'BLOCKED') return 'bg-rose-50 text-rose-700';
  return 'bg-amber-50 text-amber-800';
};

export default function ChatPanel() {
  const { role } = useAuth();
  const prompts = ROLE_PROMPTS[role] || [];
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendQuestion = async (value) => {
    const cleanQuestion = value.trim();
    if (!cleanQuestion) {
      setError('Enter a question before sending.');
      return;
    }
    if (loading) return;

    setError('');
    setQuestion('');
    setMessages((current) => [...current, newMessage('user', cleanQuestion)]);
    setLoading(true);
    try {
      const result = await askCopilot(cleanQuestion);
      setMessages((current) => [...current, newMessage('assistant', result.answer, result)]);
    } catch (requestError) {
      setError(requestError.message || 'Copilot could not respond. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendQuestion(question);
  };

  return (
    <Card
      as="section"
      padding="none"
      className="mx-auto flex h-full max-w-5xl flex-col overflow-hidden rounded-[24px] bg-[var(--surface)]"
    >
      <header className="flex items-center justify-between gap-3 border-b border-black/[0.04] bg-[var(--surface)] px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-[var(--primary)] text-white"><Bot className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-[var(--text)]">Campus Copilot</h1>
            <p className="text-xs text-[var(--text-muted)]">Server answers use only data permitted for your signed-in {role?.toLowerCase()} account</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={() => { setMessages([]); setError(''); }} disabled={loading} aria-label="Clear chat" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[var(--bg)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors duration-200 hover:bg-[var(--primary-soft)] hover:text-[var(--primary)] disabled:opacity-50">
            <Eraser className="h-4 w-4" /><span className="hidden sm:inline">Clear chat</span>
          </button>
        )}
      </header>

      <div className="flex items-center gap-2 border-b border-black/[0.04] bg-[var(--primary-soft)]/55 px-4 py-2.5 text-xs text-[var(--primary)] sm:px-6">
        <Sparkles className="h-4 w-4 shrink-0" />
        Answers come from the server and use only data permitted for your signed-in account. This rule-based (keyword) assistant is not an AI model.
      </div>

      {error && <div role="alert" className="mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 sm:mx-6">{error}</div>}

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[var(--bg)] p-4 sm:p-6" aria-live="polite">
        {messages.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center py-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-[18px] bg-[var(--primary-soft)] text-[var(--primary)]"><Sparkles className="h-7 w-7" /></span>
            <h2 className="mt-4 text-base font-bold text-[var(--text)]">How can I help?</h2>
            <p className="mt-1 max-w-md text-sm text-[var(--text-muted)]">Ask about information available to your role, or choose a suggested question below.</p>
          </div>
        ) : messages.map((message) => (
          <div key={message.id} className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {message.role === 'assistant' && <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"><Bot className="h-4 w-4" /></span>}
            <div className={`max-w-[88%] break-words rounded-[20px] px-4 py-3 text-sm leading-6 shadow-[0_6px_20px_rgba(31,35,64,0.05)] sm:max-w-[78%] ${message.role === 'user' ? 'rounded-br-[6px] bg-[var(--primary)] text-white' : 'rounded-bl-[6px] bg-[var(--surface)] text-[var(--text)]'}`}>
              <p className="whitespace-pre-wrap">{message.content}</p>
              {message.role === 'assistant' && message.status && (
                <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-300/70 pt-2 text-[11px]">
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${getStatusStyle(message.status)}`}>{getStatusLabel(message)}</span>
                  {message.toolUsed && <span className="text-slate-500">Tool: <span className="font-medium text-slate-700">{message.toolUsed}</span></span>}
                </div>
              )}
            </div>
            {message.role === 'user' && <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"><UserRound className="h-4 w-4" /></span>}
          </div>
        ))}
        {loading && (
          <div className="flex items-start gap-3">
            <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]"><Bot className="h-4 w-4" /></span>
            <div role="status" className="flex items-center gap-1 rounded-[20px] rounded-bl-[6px] bg-[var(--surface)] px-4 py-3 shadow-[0_6px_20px_rgba(31,35,64,0.05)]">
              <span className="sr-only">Copilot is typing</span>
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  aria-hidden="true"
                  className="h-2 w-2 animate-bounce rounded-full bg-[var(--primary)]"
                  style={{ animationDelay: `${dot * 120}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <footer className="border-t border-black/[0.04] bg-[var(--surface)] p-4 sm:px-6">
        <div className="mb-3 flex flex-wrap gap-2">
          {prompts.map((prompt, index) => (
            <button key={prompt} type="button" onClick={() => sendQuestion(prompt)} disabled={loading} className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 ${
              ['bg-[var(--pastel-pink)]', 'bg-[var(--pastel-beige)]', 'bg-[var(--pastel-periwinkle)]', 'bg-[var(--pastel-sage)]', 'bg-[var(--pastel-lavender)]'][index % 5]
            }`}>
              {prompt}
            </button>
          ))}
          <button type="button" onClick={() => sendQuestion('simulate service unavailable')} disabled={loading} className="shrink-0 rounded-full bg-[var(--pastel-lavender)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50">
            Test unavailable response
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex items-end gap-2 rounded-full bg-[var(--bg)] p-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Ask Copilot a question</span>
            <textarea
              rows={2}
              maxLength={500}
              required
              value={question}
              onChange={(event) => { setQuestion(event.target.value); setError(''); }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  sendQuestion(question);
                }
              }}
              placeholder="Ask a question about campus information..."
              disabled={loading}
              className="block max-h-28 w-full resize-none rounded-full border-0 bg-transparent px-3 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/25 disabled:bg-transparent"
            />
            <span className="mt-1 block text-right text-[11px] text-[var(--text-muted)]">{question.length}/500 · Enter to send, Shift+Enter for a new line</span>
          </label>
          <button type="submit" disabled={loading || !question.trim()} aria-label="Send question" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--text)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#E7B928] disabled:cursor-not-allowed disabled:opacity-50">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </footer>
    </Card>
  );
}
