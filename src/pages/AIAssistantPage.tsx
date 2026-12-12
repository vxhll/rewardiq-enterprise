import React, { useEffect, useRef, useState } from 'react';
import { Plus, Send, Sparkles, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useRewardIQ } from '../context/RewardIQContext';
import type { ChatMessage, ChatThread } from '../types';

const SUGGESTED_QUESTIONS = [
  'How many employees are registered?',
  'Which department has the highest engagement?',
  'Which rewards are most popular?',
  'What is the total campaign expenditure?',
  'Which employees have unused reward points?',
  'Show campaign performance and budget utilization.',
  'Recommend rewards for Ananya Sharma.',
  "Summarize this month's redemption activity.",
];

export function AIAssistantPage() {
  const { chatThreads, setChatThreads, createChatThread, deleteChatThread } = useRewardIQ();

  const [activeThreadId, setActiveThreadId] = useState(chatThreads[0]?.id ?? '');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [transientError, setTransientError] = useState<string | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeThreadId && chatThreads[0]) {
      setActiveThreadId(chatThreads[0].id);
    } else if (activeThreadId && !chatThreads.some((t) => t.id === activeThreadId) && chatThreads[0]) {
      setActiveThreadId(chatThreads[0].id);
    }
  }, [chatThreads, activeThreadId]);

  const activeThread = chatThreads.find((t) => t.id === activeThreadId) ?? chatThreads[0];

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [activeThread?.messages.length, isSending]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    setTransientError(null);
    let targetThreadId = activeThread?.id;
    if (!targetThreadId) {
      const created = await createChatThread();
      targetThreadId = created.id;
      setActiveThreadId(created.id);
    }

    // Optimistic user message display
    const optimisticMsg: ChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setChatThreads((prev) =>
      prev.map((t) => (t.id === targetThreadId ? { ...t, messages: [...t.messages, optimisticMsg] } : t))
    );
    setInput('');
    setIsSending(true);

    try {
      const data = await apiRequest<{
        userMessage: ChatMessage;
        assistantMessage: ChatMessage;
        threads: ChatThread[];
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ threadId: targetThreadId, message: trimmed }),
      });

      setChatThreads(data.threads);
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error ? err.message : 'Unable to reach AI Assistant service.';
      setTransientError(errorMsg);
      setChatThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                messages: [
                  ...t.messages,
                  {
                    id: `err-${Date.now()}`,
                    role: 'assistant',
                    text: errorMsg,
                    error: true,
                  },
                ],
              }
            : t
        )
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleNewChat = async () => {
    const created = await createChatThread();
    setActiveThreadId(created.id);
    setTransientError(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Suggested Questions & SQLite Conversation History */}
      <aside className="lg:col-span-4 flex flex-col gap-4">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-light-on-surface">
              Suggested Questions
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[11px] font-semibold">
              SQL Grounded
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={isSending}
                onClick={() => void sendMessage(q)}
                className="text-left p-2.5 rounded-lg border border-light-outline-variant hover:border-light-secondary hover:bg-light-surface text-[12px] text-light-on-surface transition-colors disabled:opacity-60"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-6 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-light-on-surface">
              Recent Conversations
            </h2>
            <button
              type="button"
              onClick={() => void handleNewChat()}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-light-secondary hover:underline"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New</span>
            </button>
          </div>
          <ul className="flex flex-col gap-1 text-[12px] text-light-on-surface-variant">
            {chatThreads.map((thread) => {
              const isSelected = thread.id === activeThread?.id;
              return (
                <li key={thread.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setActiveThreadId(thread.id)}
                    className={`flex-1 text-left px-2.5 py-2 rounded-lg transition-colors truncate ${
                      isSelected
                        ? 'bg-light-surface text-light-on-surface font-medium'
                        : 'hover:bg-light-surface'
                    }`}
                  >
                    {thread.title}
                  </button>
                  {chatThreads.length > 1 && (
                    <button
                      type="button"
                      onClick={() => void deleteChatThread(thread.id)}
                      aria-label={`Delete conversation ${thread.title}`}
                      className="p-1.5 rounded-lg text-light-outline hover:text-light-error hover:bg-light-error-container"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </aside>

      {/* Right: Conversational Interface */}
      <section className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl shadow-sm flex flex-col justify-between min-h-[620px]">
        <div className="p-6 border-b border-light-outline-variant flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-lg bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-[16px] font-semibold text-light-on-surface">
                RewardIQ Business Assistant
              </h1>
              <p className="text-[12px] text-light-on-surface-variant">
                Retrieves live SQLite employee, redemption, campaign, and catalogue metrics via Gemini API
              </p>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div ref={feedRef} className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto max-h-[540px]">
          {(!activeThread || activeThread.messages.length === 0) && (
            <div className="my-auto text-center max-w-md mx-auto py-12">
              <p className="text-[15px] font-semibold text-light-on-surface">
                Ask anything about your live rewards database
              </p>
              <p className="text-[13px] text-light-on-surface-variant mt-1">
                Try any suggested question on the left to query employee engagement, unused points, popular rewards, or campaign ROI.
              </p>
            </div>
          )}

          {activeThread?.messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div
                  key={msg.id}
                  className="self-end max-w-lg bg-light-primary text-light-on-primary rounded-xl px-4 py-2.5"
                >
                  <p className="text-[14px]">{msg.text}</p>
                </div>
              );
            }

            return (
              <div key={msg.id} className="self-start max-w-2xl flex flex-col gap-2">
                <div
                  className={`rounded-xl p-4 flex flex-col gap-3 border ${
                    msg.error
                      ? 'bg-light-error-container border-light-error/30 text-light-on-error-container'
                      : 'bg-light-surface border-light-outline-variant text-light-on-surface'
                  }`}
                >
                  <p className="text-[14px] whitespace-pre-line">{msg.text}</p>

                  {msg.chartData && msg.chartData.length > 0 && (
                    <div className="p-4 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-2">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-light-on-surface-variant">
                        <span>{msg.chartTitle}</span>
                        <span className="tabular-nums">{msg.chartPeriod}</span>
                      </div>
                      <div className="flex flex-col gap-2">
                        {msg.chartData.map((bar) => (
                          <div key={bar.label} className="flex items-center gap-2 text-[12px]">
                            <span className="w-36 text-light-on-surface truncate">{bar.label}</span>
                            <div className="flex-1 h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                              <div
                                className={`h-full ${
                                  bar.color === 'teal' ? 'bg-brand-teal' : 'bg-brand-violet'
                                }`}
                                style={{ width: `${Math.min(100, bar.value)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-semibold tabular-nums w-12 text-right">
                              {bar.value}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isSending && (
            <div className="self-start max-w-xs bg-light-surface border border-light-outline-variant rounded-xl px-4 py-3 text-[13px] text-light-on-surface-variant">
              Querying SQLite database and generating Gemini analysis...
            </div>
          )}
        </div>

        {transientError && (
          <div className="mx-4 mb-2 px-3 py-2 rounded-lg bg-light-error-container text-light-on-error-container text-[12px]">
            {transientError}
          </div>
        )}

        {/* Input Bar */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-light-outline-variant flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about employees, unused points, campaigns, or rewards..."
            className="flex-1 px-4 py-2 rounded-lg border border-light-outline-variant bg-light-surface text-light-on-surface placeholder:text-light-outline text-[14px] focus:outline-none focus:border-light-secondary focus:ring-1 focus:ring-light-secondary"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-light-secondary text-light-on-secondary hover:opacity-95 text-[14px] font-medium disabled:opacity-60 whitespace-nowrap"
          >
            <span>Send</span>
            <Send className="w-[16px] h-[16px]" aria-hidden="true" />
          </button>
        </form>
      </section>
    </div>
  );
}
