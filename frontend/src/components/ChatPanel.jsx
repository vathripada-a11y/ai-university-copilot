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
      className="mx-auto flex min-h-[calc(100vh-9rem)] max-w-4xl flex-col overflow-hidden rounded-[20px]"
    >
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-900 text-white"><Bot className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900">Campus Copilot</h1>
            <p className="text-xs text-slate-500">Server answers use only data permitted for your signed-in {role?.toLowerCase()} account</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={() => { setMessages([]); setError(''); }} disabled={loading} aria-label="Clear chat" className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <Eraser className="h-4 w-4" /><span className="hidden sm:inline">Clear chat</span>
          </button>
        )}
      </header>

      <div className="flex items-center gap-2 border-b border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900 sm:px-6">
        <Sparkles className="h-4 w-4 shrink-0" />
        Answers come from the server and use only data permitted for your signed-in account. This rule-based (keyword) assistant is not an AI model.
      </div>

      {error && <div role="alert" className="mx-4 mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 sm:mx-6">{error}</div>}

      <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6" aria-live="polite">
        {messages.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center py-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-900"><Sparkles className="h-7 w-7" /></span>
            <h2 className="mt-4 text-base font-bold text-slate-900">How can I help?</h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">Ask about information available to your role, or choose a suggested question below.</p>
          </div>
        ) : messages.map((message) => (
          <div key={message.id} className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {message.role === 'assistant' && <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-900"><Bot className="h-4 w-4" /></span>}
            <div className={`max-w-[88%] break-words rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[78%] ${message.role === 'user' ? 'rounded-br-md bg-blue-900 text-white' : 'rounded-bl-md bg-slate-100 text-slate-800'}`}>
              <p className="whitespace-pre-wrap">{message.content}</p>
              {message.role === 'assistant' && message.status && (
                <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-slate-300/70 pt-2 text-[11px]">
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${getStatusStyle(message.status)}`}>{getStatusLabel(message)}</span>
                  {message.toolUsed && <span className="text-slate-500">Tool: <span className="font-medium text-slate-700">{message.toolUsed}</span></span>}
                </div>
              )}
            </div>
            {message.role === 'user' && <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-700"><UserRound className="h-4 w-4" /></span>}
          </div>
        ))}
        {loading && (
          <div className="flex items-start gap-3">
            <span className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-900"><Bot className="h-4 w-4" /></span>
            <div role="status" className="rounded-2xl rounded-bl-md bg-slate-100 px-4 py-3 text-sm text-slate-500">Checking permitted campus data...</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <footer className="border-t border-slate-100 p-4 sm:px-6">
        <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
          {prompts.map((prompt) => (
            <button key={prompt} type="button" onClick={() => sendQuestion(prompt)} disabled={loading} className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900 disabled:opacity-50">
              {prompt}
            </button>
          ))}
          <button type="button" onClick={() => sendQuestion('simulate service unavailable')} disabled={loading} className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900 disabled:opacity-50">
            Test unavailable response
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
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
              className="block w-full resize-y rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-800 disabled:bg-slate-50"
            />
            <span className="mt-1 block text-right text-[11px] text-slate-400">{question.length}/500 · Enter to send, Shift+Enter for a new line</span>
          </label>
          <button type="submit" disabled={loading || !question.trim()} aria-label="Send question" className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-900 px-4 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
            <Send className="h-4 w-4" /><span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </footer>
    </Card>
  );
}
