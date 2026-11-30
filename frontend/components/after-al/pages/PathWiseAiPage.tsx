'use client';

import React, { useState, useEffect, useRef, useMemo, type FC } from 'react';
import {
  Sparkles,
  Send,
  Copy,
  Check,
  Plus,
  Trash2,
  PanelLeftClose,
  PanelLeftOpen,
  MessageSquare,
  BookOpen,
  FileText,
  CheckCircle2,
  HelpCircle,
  Compass,
  GraduationCap,
} from 'lucide-react';
import { AfterAlLayout } from '@/components/after-al/AfterAlLayout';
import { ChatMessageContent } from '@/components/chat/ChatMessageContent';
import { askAdvisor, AdvisorChatResponse } from '@/services/advisorApi';
import { useStudentEligibility } from '@/hooks/useStudentEligibility';

interface ChatMessage {
  id: string;
  sender: 'user' | 'advisor';
  text: string;
  citedPages?: number[];
  citedSections?: string[];
  structuredMatchesCount?: number;
  timestamp: string;
}

interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const AFTER_AL_SESSIONS_KEY = 'pathwise_afteral_ai_sessions';
const AFTER_AL_ACTIVE_SESSION_KEY = 'pathwise_afteral_ai_active_session';
const AFTER_AL_SIDEBAR_KEY = 'pathwise_afteral_ai_sidebar_open';
const LEGACY_MESSAGES_KEY = 'pathwise_afteral_ai_messages';

function generateSessionTitle(prompt: string): string {
  const clean = prompt.trim().replace(/^[^a-zA-Z0-9]+/, '');
  if (clean.length <= 36) return clean;
  return clean.substring(0, 36) + '...';
}

export const PathWiseAiPage: FC = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const { result: studentResult } = useStudentEligibility();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Load sidebar preference and sessions on mount
  useEffect(() => {
    try {
      const storedSidebar = localStorage.getItem(AFTER_AL_SIDEBAR_KEY);
      if (storedSidebar !== null) {
        setIsSidebarOpen(storedSidebar === 'true');
      } else if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setIsSidebarOpen(false);
      }

      const storedSessions = localStorage.getItem(AFTER_AL_SESSIONS_KEY);
      let parsedSessions: ChatSession[] = [];
      if (storedSessions) {
        parsedSessions = JSON.parse(storedSessions);
      }

      // Backward compatibility: migrate legacy single-thread messages if present
      if (parsedSessions.length === 0) {
        const legacyMessages = localStorage.getItem(LEGACY_MESSAGES_KEY);
        if (legacyMessages) {
          const parsedLegacy: ChatMessage[] = JSON.parse(legacyMessages);
          if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
            const firstUser = parsedLegacy.find((m) => m.sender === 'user');
            const legacySession: ChatSession = {
              id: 'session_' + Date.now(),
              title: firstUser ? generateSessionTitle(firstUser.text) : 'Previous Discussion',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              messages: parsedLegacy,
            };
            parsedSessions = [legacySession];
            localStorage.setItem(AFTER_AL_SESSIONS_KEY, JSON.stringify(parsedSessions));
            localStorage.removeItem(LEGACY_MESSAGES_KEY);
          }
        }
      }

      setSessions(parsedSessions);

      const storedActiveId = localStorage.getItem(AFTER_AL_ACTIVE_SESSION_KEY);
      if (storedActiveId && parsedSessions.some((s) => s.id === storedActiveId)) {
        setActiveSessionId(storedActiveId);
      } else if (parsedSessions.length > 0) {
        setActiveSessionId(parsedSessions[0].id);
      }
    } catch {
      // Ignore parse errors
    }
  }, []);

  // Save sessions to localStorage on updates
  useEffect(() => {
    try {
      localStorage.setItem(AFTER_AL_SESSIONS_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore storage errors
    }
  }, [sessions]);

  // Save active session id
  useEffect(() => {
    try {
      if (activeSessionId) {
        localStorage.setItem(AFTER_AL_ACTIVE_SESSION_KEY, activeSessionId);
      } else {
        localStorage.removeItem(AFTER_AL_ACTIVE_SESSION_KEY);
      }
    } catch {
      // Ignore
    }
  }, [activeSessionId]);

  // Save sidebar preference
  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AFTER_AL_SIDEBAR_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const activeSession = useMemo(() => {
    return sessions.find((s) => s.id === activeSessionId) || null;
  }, [sessions, activeSessionId]);

  const activeMessages = useMemo(() => {
    return activeSession ? activeSession.messages : [];
  }, [activeSession]);

  // Auto-scroll to bottom of conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages, isLoading]);

  const handleCopy = (id: string, text: string) => {
    void navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const handleCreateNewChat = () => {
    setActiveSessionId(null);
    setInputQuery('');
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setIsSidebarOpen(false);
    }
  };

  const handleDeleteSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Delete this conversation?')) return;

    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId);
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining.length > 0 ? remaining[0].id : null);
      }
      return remaining;
    });
  };

  const handleClearAllSessions = () => {
    if (sessions.length === 0) return;
    if (confirm('Clear all conversation history? This cannot be undone.')) {
      setSessions([]);
      setActiveSessionId(null);
      try {
        localStorage.removeItem(AFTER_AL_SESSIONS_KEY);
        localStorage.removeItem(AFTER_AL_ACTIVE_SESSION_KEY);
      } catch {
        // Ignore
      }
    }
  };

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || inputQuery).trim();
    if (!textToSend || isLoading) return;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    let targetSessionId = activeSessionId;

    if (!targetSessionId) {
      // Create new session
      const newSessionId = 'session_' + Date.now();
      const newSession: ChatSession = {
        id: newSessionId,
        title: generateSessionTitle(textToSend),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [userMsg],
      };
      targetSessionId = newSessionId;
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSessionId);
    } else {
      // Append user message to active session
      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === targetSessionId) {
            return {
              ...s,
              updatedAt: new Date().toISOString(),
              messages: [...s.messages, userMsg],
            };
          }
          return s;
        })
      );
    }

    setInputQuery('');
    setIsLoading(true);

    try {
      const res: AdvisorChatResponse = await askAdvisor({
        question: textToSend,
        district: studentResult?.district,
        stream: studentResult?.stream,
        zScore: studentResult?.zScore ? Number(studentResult.zScore) : undefined,
        academicYear: studentResult?.examYear || '2025/26',
      });

      const advisorMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'advisor',
        text: res.answer,
        citedPages: res.citedPages,
        citedSections: res.citedSections,
        structuredMatchesCount: res.structuredMatchesCount,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === targetSessionId) {
            return {
              ...s,
              updatedAt: new Date().toISOString(),
              messages: [...s.messages, advisorMsg],
            };
          }
          return s;
        })
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      const errorAdvisorMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'advisor',
        text: `⚠️ Error contacting PathWise AI: ${msg}. Please check your connection or backend server.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id === targetSessionId) {
            return {
              ...s,
              updatedAt: new Date().toISOString(),
              messages: [...s.messages, errorAdvisorMsg],
            };
          }
          return s;
        })
      );
    } finally {
      setIsLoading(false);
    }
  };

  const [groupedSessions, setGroupedSessions] = useState<{ label: string; items: ChatSession[] }[]>([]);

  useEffect(() => {
    const groups: { label: string; items: ChatSession[] }[] = [
      { label: 'Today', items: [] },
      { label: 'Yesterday', items: [] },
      { label: 'Previous 7 Days', items: [] },
      { label: 'Older', items: [] },
    ];

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
    const sevenDaysStart = todayStart - 7 * 24 * 60 * 60 * 1000;

    for (const session of sessions) {
      const time = new Date(session.updatedAt || session.createdAt).getTime();
      if (time >= todayStart) {
        groups[0].items.push(session);
      } else if (time >= yesterdayStart) {
        groups[1].items.push(session);
      } else if (time >= sevenDaysStart) {
        groups[2].items.push(session);
      } else {
        groups[3].items.push(session);
      }
    }

    setGroupedSessions(groups.filter((g) => g.items.length > 0));
  }, [sessions]);

  const starterCards = [
    {
      icon: BookOpen,
      title: 'Architecture Requirements',
      desc: 'What are the minimum G.C.E. O/L requirements and aptitude rules for Architecture?',
      prompt: 'What are the minimum G.C.E. O/L requirements and aptitude test rules for Architecture?',
    },
    {
      icon: Compass,
      title: 'Computing & Engineering',
      desc: 'Which state universities offer Computer Science, IT, and Software Engineering?',
      prompt: 'Which state universities offer Computer Science, IT, and Software Engineering in Sri Lanka and what are their prerequisites?',
    },
    {
      icon: GraduationCap,
      title: 'My Profile Eligibility',
      desc: studentResult?.zScore
        ? `What degrees am I eligible for with Z-Score ${Number(studentResult.zScore).toFixed(4)} in ${studentResult.district || 'my district'}?`
        : 'Based on my Z-score and district, what university courses am I eligible for?',
      prompt: studentResult?.zScore
        ? `Based on my Z-Score of ${Number(studentResult.zScore).toFixed(4)} in ${studentResult.district || 'my district'} and stream ${studentResult.stream || 'A/L'}, what degrees can I qualify for?`
        : 'Based on my Z-score and district, what degree courses can I qualify for in Sri Lankan universities?',
    },
    {
      icon: HelpCircle,
      title: 'Aptitude Test Courses',
      desc: 'Which university degree programmes strictly require an Aptitude Test?',
      prompt: 'Which university courses strictly require an aptitude or practical test for admission?',
    },
  ];

  return (
    <AfterAlLayout
      title="PathWise AI"
      subtitle="Official UGC Sri Lanka Handbook Guidance Engine"
      showAiChat={false}
      showSidebar={false}
      backHref="/after-al/dashboard"
      backLabel="Back"
      maxWidthClass="max-w-[1750px]"
    >
      <div className="w-full bg-white rounded-3xl border border-slate-200/90 shadow-2xs flex h-[calc(100vh-140px)] min-h-[580px] overflow-hidden relative">
        {/* ChatGPT Style Collapsible History Sidebar */}
        <aside
          className={`bg-slate-50/90 border-r border-slate-200/80 flex flex-col transition-all duration-200 ease-in-out shrink-0 z-20 ${
            isSidebarOpen ? 'w-64 sm:w-72' : 'w-0 -ml-px overflow-hidden'
          }`}
        >
          {/* Sidebar Top: New Chat Button & Close Icon */}
          <div className="p-3.5 border-b border-slate-200/70 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleCreateNewChat}
              className="flex-1 flex items-center justify-center gap-2 px-3.5 py-2.5 bg-white hover:bg-slate-100/90 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold shadow-2xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#1b497d]" />
              <span>New Chat</span>
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-200/60 transition-colors cursor-pointer"
              title="Close history sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {/* Grouped Session History List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
            {groupedSessions.length === 0 ? (
              <div className="py-8 text-center text-slate-400 space-y-1">
                <MessageSquare className="w-6 h-6 mx-auto text-slate-300" />
                <p className="text-[11px] font-medium">No previous conversations</p>
                <p className="text-[10px] text-slate-400">Start a chat to save your history</p>
              </div>
            ) : (
              groupedSessions.map((group) => (
                <div key={group.label} className="space-y-1">
                  <h4 className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {group.label}
                  </h4>
                  <div className="space-y-0.5">
                    {group.items.map((session) => {
                      const isActive = session.id === activeSessionId;
                      return (
                        <div
                          key={session.id}
                          onClick={() => {
                            setActiveSessionId(session.id);
                            if (typeof window !== 'undefined' && window.innerWidth < 768) {
                              setIsSidebarOpen(false);
                            }
                          }}
                          className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-xl cursor-pointer transition-all ${
                            isActive
                              ? 'bg-blue-50 text-[#1b497d] font-bold shadow-2xs border border-blue-200/60'
                              : 'text-slate-700 hover:bg-slate-200/50 hover:text-slate-900 font-medium'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[#1b497d]' : 'text-slate-400'}`} />
                            <span className="truncate text-xs">{session.title}</span>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => handleDeleteSession(session.id, e)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 rounded-md transition-opacity cursor-pointer shrink-0"
                            title="Delete chat"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Sidebar Footer: Clear All History */}
          {sessions.length > 0 && (
            <div className="p-3 border-t border-slate-200/70">
              <button
                type="button"
                onClick={handleClearAllSessions}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer text-[11px] font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear all history</span>
              </button>
            </div>
          )}
        </aside>

        {/* Main Conversation Area */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-white">
          {/* Top Bar with Sidebar Toggle & Session Info */}
          <div className="px-4 sm:px-6 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 flex-shrink-0 gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {!isSidebarOpen && (
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="p-2 -ml-1 text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer shrink-0"
                  title="Open chat history"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              )}
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span className="text-xs font-bold text-slate-800 truncate">
                  {activeSession?.title || 'New Chat'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCreateNewChat}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-all shadow-2xs cursor-pointer"
                title="Start a new chat session"
              >
                <Plus className="w-3.5 h-3.5 text-[#1b497d]" />
                <span className="hidden sm:inline">New Chat</span>
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-slate-50/30">
            {activeMessages.length === 0 ? (
              /* Welcome / Zero State with Prompt Cards */
              <div className="flex-1 flex flex-col items-center justify-center p-4 text-center max-w-2xl mx-auto my-auto w-full py-8">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#1b497d] to-[#2563eb] text-white flex items-center justify-center mb-4 shadow-md shadow-[#1b497d]/20">
                  <Sparkles className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 font-heading mb-2">
                  What can PathWise AI help you discover?
                </h2>
                <p className="text-sm text-slate-500 max-w-lg mb-8 leading-relaxed">
                  Ask about university degrees, district cutoffs, A/L subject combination rules, or aptitude test requirements grounded in verified UGC Handbooks.
                </p>

                {/* 4 Interactive Starter Prompt Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full text-left">
                  {starterCards.map((item, idx) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => void handleSend(item.prompt)}
                        disabled={isLoading}
                        className="group p-4 bg-white border border-slate-200/90 hover:border-[#1b497d]/40 rounded-2xl shadow-xs hover:shadow-md transition-all duration-150 flex items-start gap-3.5 cursor-pointer text-left"
                      >
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1b497d] flex items-center justify-center shrink-0 border border-blue-200/60 group-hover:scale-105 transition-transform">
                          <Icon className="w-4.5 h-4.5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-slate-900 group-hover:text-[#1b497d] transition-colors font-heading">
                            {item.title}
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Active Message Thread */
              <div className="max-w-3xl mx-auto w-full space-y-6">
                {activeMessages.map((m) => (
                  <div key={m.id} className="w-full">
                    {m.sender === 'user' ? (
                      /* User Message */
                      <div className="flex justify-end">
                        <div className="bg-[#1b497d] text-white rounded-3xl rounded-br-xs px-5 py-3 max-w-[85%] text-sm font-medium shadow-xs">
                          <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>
                          <span className="block text-[10px] text-blue-200 font-mono text-right mt-1 select-none">
                            {m.timestamp}
                          </span>
                        </div>
                      </div>
                    ) : (
                      /* Advisor Message */
                      <div className="flex items-start gap-3.5 w-full py-1">
                        {/* AI Avatar */}
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#1b497d] to-[#2563eb] text-white flex items-center justify-center shrink-0 shadow-xs mt-1">
                          <Sparkles className="w-4 h-4" />
                        </div>

                        {/* Content Card */}
                        <div className="flex-1 min-w-0 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
                          <ChatMessageContent content={m.text} />

                          {/* Citations & Structured DB Matches */}
                          {((m.structuredMatchesCount !== undefined && m.structuredMatchesCount > 0) || (m.citedPages && m.citedPages.length > 0)) && (
                            <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
                              {m.structuredMatchesCount !== undefined && m.structuredMatchesCount > 0 && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200/80 font-bold font-mono text-[11px] shadow-2xs">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>{m.structuredMatchesCount} DB Records Verified</span>
                                </span>
                              )}

                              {m.citedPages && m.citedPages.length > 0 && (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[11px] font-mono text-slate-400">Sources:</span>
                                  {m.citedPages.map((p) => (
                                    <span
                                      key={p}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 text-[#1b497d] border border-blue-200/80 font-mono font-bold text-[11px] shadow-2xs"
                                    >
                                      <FileText className="w-3 h-3" />
                                      <span>Handbook p.{p}</span>
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Footer Action Bar (Copy Button & Timestamp) */}
                          <div className="mt-3.5 pt-2.5 flex items-center justify-between text-xs text-slate-400">
                            <button
                              type="button"
                              onClick={() => handleCopy(m.id, m.text)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer text-[11px] font-medium"
                            >
                              {copiedId === m.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  <span className="text-emerald-600 font-bold">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy response</span>
                                </>
                              )}
                            </button>
                            <span className="font-mono text-[10px]">{m.timestamp}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}

                {/* Loading Indicator */}
                {isLoading && (
                  <div className="flex items-start gap-3.5 w-full py-1">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#1b497d] to-[#2563eb] text-white flex items-center justify-center shrink-0 shadow-xs mt-1 animate-pulse">
                      <Sparkles className="w-4 h-4 animate-spin" />
                    </div>
                    <div className="bg-white border border-slate-200/80 rounded-2xl px-4 py-3 shadow-xs flex items-center gap-3">
                      <div className="flex gap-1.5 items-center">
                        <span className="w-2 h-2 rounded-full bg-[#1b497d] animate-bounce [animation-delay:-0.3s]" />
                        <span className="w-2 h-2 rounded-full bg-[#1b497d] animate-bounce [animation-delay:-0.15s]" />
                        <span className="w-2 h-2 rounded-full bg-[#1b497d] animate-bounce" />
                      </div>
                      <span className="text-xs text-slate-500 font-medium">
                        Consulting UGC Handbook & verified admission database...
                      </span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Input Bar */}
          <div className="w-full max-w-3xl mx-auto px-4 pb-4 pt-2 flex-shrink-0">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="w-full bg-white border border-slate-200/90 rounded-full shadow-xs hover:shadow-md focus-within:border-[#1b497d] focus-within:ring-2 focus-within:ring-[#1b497d]/15 px-4 py-2 flex items-center gap-2 transition-all"
            >
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="Ask anything about university admissions, cutoffs, minimum criteria..."
                disabled={isLoading}
                className="flex-1 bg-transparent px-2 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none font-medium"
              />
              <button
                type="submit"
                disabled={isLoading || !inputQuery.trim()}
                className="w-9 h-9 rounded-full bg-[#1b497d] hover:bg-[#153860] disabled:opacity-30 disabled:cursor-not-allowed text-white flex items-center justify-center transition-all shadow-xs cursor-pointer active:scale-95 shrink-0"
                title="Send question"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            <p className="text-[11px] text-center text-slate-400 mt-2 select-none font-medium">
              PathWise AI references verified UGC Handbook rules. Verify official gazettes for critical admissions decisions.
            </p>
          </div>
        </div>
      </div>
    </AfterAlLayout>
  );
};
