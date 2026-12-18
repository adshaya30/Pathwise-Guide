'use client';

import { useState, useEffect, useRef, type FC, type FormEvent } from 'react';
import {
  Menu,
  X,
  Send,
  Paperclip,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { ChatMessageContent } from './ChatMessageContent';
import { chatApiService, type ChatMessageData } from '@/services/chatApiService';
import { afterAlApiService, type AlResultResponse } from '@/services/afterAlApiService';

const AL_STARTER_PROMPTS = [
  'What universities offer Computer Science in Sri Lanka?',
  'Can I enter Moratuwa IT with my district Z-Score?',
  'Which degrees require a UGC Aptitude Test?',
  'What are the best degrees for Physical Science stream?',
];

const OL_STARTER_PROMPTS = [
  'Which A/L stream should I choose for Engineering or CS?',
  'What is the difference between Physical Science and Technology stream?',
  'Can I do Medicine if I choose Chemistry, Biology, and Agriculture?',
  'What are the best career paths after Commerce stream?',
];

const ADMIN_STARTER_PROMPTS = [
  'How do I import or update university cut-off marks?',
  'How to add or edit state university campuses and Uni-Codes?',
  'How to configure O/L prerequisites for degree programmes?',
  'How does the UGC handbook OCR parser process documents?',
];

export interface FloatingChatWidgetProps {
  themeColor?: 'blue' | 'teal' | 'admin';
}

export const FloatingChatWidget: FC<FloatingChatWidgetProps> = ({ themeColor = 'teal' }) => {
  const isTeal = themeColor === 'teal';
  const isAdmin = themeColor === 'admin';
  const avatarSrc = isTeal || isAdmin ? '/images/advisor-avatar.png' : '/images/advisor-avatar-blue.png';
  const sessionKey = isTeal
    ? 'pathwise_ol_floating_chat_session_id'
    : isAdmin
    ? 'pathwise_admin_floating_chat_session_id'
    : 'pathwise_al_floating_chat_session_id';
  const starterPrompts = isTeal
    ? OL_STARTER_PROMPTS
    : isAdmin
    ? ADMIN_STARTER_PROMPTS
    : AL_STARTER_PROMPTS;

  const theme = isTeal
    ? {
        primary: '#0D645B',
        headerBg: 'bg-[#0D645B]',
        menuBg: 'bg-[#094E47]',
        launcherRing: 'ring-[#0D645B]/25 hover:ring-[#0D645B]/45',
        userBubble: 'bg-[#0D645B]',
        sendBtn: 'bg-[#0D645B] hover:bg-[#094E47]',
        spinner: 'text-[#0D645B]',
        suggestedHover: 'hover:border-[#0D645B] hover:bg-teal-50/40',
        followUpBtn: 'border-teal-200 text-[#0D645B] hover:bg-teal-50',
        inputFocus: 'focus-within:border-[#0D645B] focus-within:ring-[#0D645B]/20',
      }
    : isAdmin
    ? {
        primary: '#2563eb',
        headerBg: 'bg-[#2563eb]',
        menuBg: 'bg-[#1d4ed8]',
        launcherRing: 'ring-[#2563eb]/25 hover:ring-[#2563eb]/45',
        userBubble: 'bg-[#2563eb]',
        sendBtn: 'bg-[#2563eb] hover:bg-[#1d4ed8]',
        spinner: 'text-[#2563eb]',
        suggestedHover: 'hover:border-[#2563eb] hover:bg-blue-50/40',
        followUpBtn: 'border-blue-200 text-[#2563eb] hover:bg-blue-50',
        inputFocus: 'focus-within:border-[#2563eb] focus-within:ring-[#2563eb]/20',
      }
    : {
        primary: '#1b497d',
        headerBg: 'bg-[#1b497d]',
        menuBg: 'bg-[#153860]',
        launcherRing: 'ring-[#1b497d]/25 hover:ring-[#1b497d]/45',
        userBubble: 'bg-[#1b497d]',
        sendBtn: 'bg-[#1b497d] hover:bg-[#153860]',
        spinner: 'text-[#1b497d]',
        suggestedHover: 'hover:border-[#1b497d] hover:bg-blue-50/40',
        followUpBtn: 'border-blue-200 text-[#1b497d] hover:bg-blue-50',
        inputFocus: 'focus-within:border-[#1b497d] focus-within:ring-[#1b497d]/20',
      };

  const [isOpen, setIsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessageData[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [followUps, setFollowUps] = useState<string[]>([]);
  const [studentResult, setStudentResult] = useState<AlResultResponse | null>(null);
  const [currentTime, setCurrentTime] = useState('12:07 PM');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Live timestamp
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // Initialize or load session ID
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let currentSession = localStorage.getItem(sessionKey);
    if (!currentSession) {
      currentSession = (isTeal ? 'ol_floating_' : isAdmin ? 'admin_floating_' : 'al_floating_') + Math.random().toString(36).substring(2, 11);
      localStorage.setItem(sessionKey, currentSession);
    }
    setSessionId(currentSession);

    // Only fetch A/L results for After A/L portal (never for After O/L / Before A/L or Admin)
    if (!isTeal && !isAdmin) {
      afterAlApiService
        .getLatestResults()
        .then((res) => {
          if (res) setStudentResult(res);
        })
        .catch(() => {});
    } else {
      setStudentResult(null);
    }

    // Fetch history
    chatApiService
      .getSessionHistory(currentSession)
      .then((history) => {
        if (history && history.length > 0) {
          setMessages(history);
        }
      })
      .catch(() => {});
  }, [isTeal, sessionKey]);

  // Scroll to bottom on new message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  const handleSend = async (messageText?: string) => {
    const textToSend = (messageText || inputMessage).trim();
    if (!textToSend || loading) return;

    const userMsg: ChatMessageData = {
      sender: 'USER',
      content: textToSend,
      createdAt: new Date().toISOString(),
    };

    const aiPlaceholder: ChatMessageData = {
      sender: 'AI',
      content: '',
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg, aiPlaceholder]);
    setInputMessage('');
    setLoading(true);
    setFollowUps([]);

    const payload = isTeal
      ? {
          message: textToSend,
          sessionId,
          stream: 'After O/L to A/L Pathways',
          district: undefined,
          zScore: undefined,
        }
      : {
          message: textToSend,
          sessionId,
          district: studentResult?.district,
          stream: studentResult?.stream,
          zScore: studentResult?.zScore ? Number(studentResult.zScore) : undefined,
        };

    await chatApiService.streamMessage(
      payload,
      (delta, streamSessionId) => {
        setMessages((prev) => {
          const updated = [...prev];
          const lastIndex = updated.length - 1;
          if (lastIndex >= 0 && updated[lastIndex].sender === 'AI') {
            updated[lastIndex] = {
              ...updated[lastIndex],
              content: updated[lastIndex].content + delta,
            };
          }
          return updated;
        });

        if (streamSessionId) {
          setSessionId(streamSessionId);
          if (typeof window !== 'undefined') {
            localStorage.setItem(sessionKey, streamSessionId);
          }
        }
      },
      (completeData) => {
        setMessages((prev) => {
          const updated = [...prev];
          const lastIndex = updated.length - 1;
          if (lastIndex >= 0 && updated[lastIndex].sender === 'AI') {
            updated[lastIndex] = {
              ...updated[lastIndex],
              content: completeData.reply || updated[lastIndex].content,
              statusBadge: completeData.statusBadge,
            };
          }
          return updated;
        });

        if (completeData.suggestedFollowUps) {
          setFollowUps(completeData.suggestedFollowUps);
        }
        setLoading(false);
      },
      (err) => {
        console.error('Streaming error, falling back to standard message:', err);
        chatApiService
          .sendMessage(payload)
          .then((response) => {
            setMessages((prev) => {
              const updated = [...prev];
              const lastIndex = updated.length - 1;
              if (lastIndex >= 0 && updated[lastIndex].sender === 'AI') {
                updated[lastIndex] = {
                  ...updated[lastIndex],
                  content: response.reply,
                  statusBadge: response.statusBadge,
                };
              }
              return updated;
            });
            if (response.suggestedFollowUps) {
              setFollowUps(response.suggestedFollowUps);
            }
          })
          .catch(() => {
            setMessages((prev) => {
              const updated = [...prev];
              const lastIndex = updated.length - 1;
              if (lastIndex >= 0 && updated[lastIndex].sender === 'AI') {
                updated[lastIndex] = {
                  ...updated[lastIndex],
                  content: 'Sorry, I encountered an issue connecting to the admissions service. Please try again shortly.',
                };
              }
              return updated;
            });
          })
          .finally(() => {
            setLoading(false);
          });
      }
    );
  };

  const handleClearHistory = async () => {
    if (sessionId) {
      await chatApiService.clearSession(sessionId).catch(() => {});
    }
    const newSession = (isTeal ? 'ol_floating_' : 'al_floating_') + Math.random().toString(36).substring(2, 11);
    if (typeof window !== 'undefined') {
      localStorage.setItem(sessionKey, newSession);
    }
    setSessionId(newSession);
    setMessages([]);
    setFollowUps([]);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Launcher Button with PathWise Avatar */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="pw-chat w-16 h-16 rounded-full bg-white shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer flex items-center justify-center relative group"
          title="Chat with PathWise Advisor"
        >
          <img
            src="/roo/roo.webp"
            alt="PathWise Advisor"
            className="pw-roo object-contain"
          />
          <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full shadow-xs"></span>
        </button>
      )}

      {/* Chat Popup Window */}
      {isOpen && (
        <div className="w-[360px] sm:w-[410px] h-[590px] max-h-[85vh] bg-white rounded-3xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200 font-sans">
          {/* Header */}
          <div className={`${theme.headerBg} px-4 py-3.5 text-white flex items-center justify-between shadow-xs transition-colors`}>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                className="p-1 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
                title="Options menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <h3 className="text-base font-bold text-white tracking-tight">
                {isAdmin ? 'Chat with PathWise Admin Assistant' : 'Chat with PathWise Advisor'}
              </h3>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              title="Close chat"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Options Dropdown Menu */}
          {isMenuOpen && (
            <div className={`${theme.menuBg} px-4 py-2.5 flex items-center justify-between text-xs text-white/90 border-b border-white/10 animate-in fade-in slide-in-from-top-2 duration-150`}>
              <span className="font-semibold text-white/80">Options</span>
              <button
                type="button"
                onClick={() => {
                  handleClearHistory();
                  setIsMenuOpen(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>New Conversation</span>
              </button>
            </div>
          )}

          {/* Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4 bg-white text-xs">
            {/* Timestamp Header */}
            <div className="text-center my-1">
              <span className="text-[11.5px] font-medium text-slate-400">
                {currentTime}
              </span>
            </div>

            {/* Default Initial Welcome Message if empty */}
            {messages.length === 0 && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 shadow-2xs bg-white flex items-center justify-center">
                    <img
                      src={avatarSrc}
                      alt="Advisor"
                      className="w-full h-full object-contain p-0.5"
                    />
                  </div>
                  <div className="bg-[#EEF2F6] text-slate-800 text-[13.5px] p-3.5 rounded-2xl rounded-tl-xs leading-relaxed max-w-[85%] font-normal shadow-2xs">
                    {isAdmin
                      ? 'Hi 👋, how can I assist you with UGC data, cut-offs, streams, or student records today?'
                      : 'Hi 👋 , need help with PathWise pathways & admissions?'}
                  </div>
                </div>

                {/* Suggested Questions */}
                <div className="pl-10 space-y-1.5 pt-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Suggested Questions:
                  </p>
                  {starterPrompts.map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSend(prompt)}
                      className={`w-full text-left p-2.5 bg-white border border-slate-200/90 ${theme.suggestedHover} rounded-xl text-xs text-slate-700 font-medium transition-all cursor-pointer shadow-2xs`}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Conversation Messages */}
            {messages.map((msg, idx) => {
              // Never render an empty AI bubble while waiting for streaming response
              if (msg.sender === 'AI' && !msg.content.trim()) {
                return null;
              }

              return (
                <div key={idx} className="space-y-1">
                  {msg.sender === 'USER' ? (
                    <div className="flex justify-end">
                      <div className={`max-w-[82%] ${theme.userBubble} text-white p-3.5 rounded-2xl rounded-br-xs shadow-xs text-[13.5px] font-normal leading-relaxed`}>
                        {msg.content}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 shadow-2xs bg-white flex items-center justify-center">
                        <img
                          src={avatarSrc}
                          alt="Advisor"
                          className="w-full h-full object-contain p-0.5"
                        />
                      </div>
                      <div className="max-w-[85%] bg-[#EEF2F6] text-slate-800 p-3.5 rounded-2xl rounded-tl-xs shadow-2xs text-[13.5px] leading-relaxed space-y-2">
                        <ChatMessageContent content={msg.content} className="text-[13.5px]" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Typing Loader - only show while waiting for response to start streaming */}
            {loading && !messages.some((m, idx) => idx === messages.length - 1 && m.sender === 'AI' && m.content.length > 0) && (
              <div className="flex items-start gap-2.5 animate-in fade-in duration-150">
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 border border-slate-200 shadow-2xs bg-white flex items-center justify-center">
                  <img
                    src={avatarSrc}
                    alt="Advisor"
                    className="w-full h-full object-contain p-0.5"
                  />
                </div>
                <div className="flex items-center gap-2 bg-[#EEF2F6] p-3 rounded-2xl rounded-tl-xs text-slate-600 shadow-2xs">
                  <Loader2 className={`w-4 h-4 animate-spin ${theme.spinner}`} />
                  <span className="text-xs font-medium">Thinking...</span>
                </div>
              </div>
            )}

            {/* Suggested Follow-ups */}
            {followUps.length > 0 && !loading && (
              <div className="pl-10 pt-2 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Follow-up Questions:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {followUps.map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSend(q)}
                      className={`px-2.5 py-1.5 bg-white border ${theme.followUpBtn} font-semibold text-[11px] rounded-lg transition-colors cursor-pointer shadow-2xs`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input Bar with Paperclip */}
          <div className="p-3.5 bg-white border-t border-slate-100">
            <form
              onSubmit={(e: FormEvent) => {
                e.preventDefault();
                handleSend();
              }}
              className={`w-full border border-slate-300 rounded-2xl p-2 sm:p-2.5 bg-white flex items-center gap-2 shadow-2xs ${theme.inputFocus} focus-within:ring-2 transition-all`}
            >
              <button
                type="button"
                onClick={() => handleSend('Tell me about university admissions')}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1 cursor-pointer"
                title="Ask a detailed question"
              >
                <Paperclip className="w-4.5 h-4.5 -rotate-45" />
              </button>
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Ask a detailed question..."
                className="flex-1 bg-transparent border-none text-[13.5px] text-slate-800 placeholder-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || loading}
                className={`p-2 ${theme.sendBtn} text-white rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs shrink-0`}
                title="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
