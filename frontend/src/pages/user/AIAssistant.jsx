
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  Send,
  ShieldCheck,
  Plus,
  MessageSquare,
  Trash2,
  Sparkles,
  User,
  LoaderCircle,
  ShieldAlert,
  RefreshCw,
  LockKeyhole,
  Link,
  Mail,
  Globe,
  X,
  PanelLeftOpen,
  PanelLeftClose,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/assistant";

const predefinedQuestions = [
  {
    icon: Mail,
    title: "What is phishing?",
    question: "What is phishing? Explain it in simple words.",
  },
  {
    icon: Link,
    title: "Suspicious links",
    question: "How can I identify a suspicious website link?",
  },
  {
    icon: ShieldAlert,
    title: "Email security",
    question: "What are the warning signs of a phishing email?",
  },
  {
    icon: LockKeyhole,
    title: "Protect my account",
    question: "How can I protect my online accounts?",
  },
  {
    icon: Globe,
    title: "Online safety",
    question: "Tell me important online safety practices.",
  },
  {
    icon: ShieldCheck,
    title: "Malware awareness",
    question: "What is malware and how can I protect my computer?",
  },
];

function AIAssistant() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [error, setError] = useState("");

  const messagesContainerRef = useRef(null);
  const inputRef = useRef(null);

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("sentinelai_token")}`,
    "Content-Type": "application/json",
  });

  // Load conversations
  const loadConversations = async () => {
    try {
      setHistoryLoading(true);

      const response = await fetch(`${API_URL}/conversations`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load chat history.");
      }

      setConversations(data.conversations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  // Scroll only inside chat messages.
  // Do not use scrollIntoView because it can move the whole page.
  useEffect(() => {
    const chatBox = messagesContainerRef.current;

    if (chatBox) {
      chatBox.scrollTo({
        top: chatBox.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, loading]);

  // Start new chat
  const handleNewChat = () => {
    if (loading) return;

    setConversationId(null);
    setMessages([]);
    setMessage("");
    setError("");

    inputRef.current?.focus({ preventScroll: true });
  };

  // Open previous conversation
  const openConversation = async (id) => {
    if (loading) return;

    try {
      setError("");
      setConversationId(id);
      setMessages([]);

      const response = await fetch(
        `${API_URL}/conversations/${id}/messages`,
        {
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to open conversation.");
      }

      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message);
    }
  };

  // Send message
  const handleSend = async (e, customQuestion) => {
    e?.preventDefault();

    const text = (customQuestion || message).trim();

    if (!text || loading) return;

    setError("");
    setMessage("");

    const temporaryMessage = {
      id: `temp-${Date.now()}`,
      role: "user",
      content: text,
    };

    setMessages((previous) => [...previous, temporaryMessage]);
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/message`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          conversationId,
          message: text,
        }),
      });

      const data = await response.json();

      if (data.conversationId) {
        setConversationId(data.conversationId);
      }

      if (!response.ok) {
        setMessages((previous) => [
          ...previous,
          {
            id: `fallback-${Date.now()}`,
            role: "assistant",
            content:
              data.message ||
              "I cannot process your question right now. Please try again later.",
          },
        ]);

        await loadConversations();
        return;
      }

      if (!data.assistantMessage?.content) {
        throw new Error("AI returned an empty response.");
      }

      setMessages((previous) => [
        ...previous,
        {
          ...data.assistantMessage,
          role: "assistant",
        },
      ]);

      // Automatically refresh conversation history
      await loadConversations();
    } catch (err) {
      setError(err.message);

      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          content:
            "I'm having trouble connecting to my AI service. Please check that the backend and Ollama are running, then try again.",
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  };

  // Delete conversation
  const deleteConversation = async (id, e) => {
    e.stopPropagation();

    if (loading) return;

    if (!window.confirm("Delete this conversation?")) return;

    try {
      const response = await fetch(`${API_URL}/conversations/${id}`, {
        method: "DELETE",
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete conversation.");
      }

      setConversations((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (conversationId === id) {
        handleNewChat();
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C0E] px-3 py-4 text-white sm:px-5">
      <div className="mx-auto max-w-[1450px]">

        {/* HEADER */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.2em] text-[#D6A64D]">
              <Sparkles size={13} />
              SENTINELAI INTELLIGENCE
            </div>

            <h1 className="mt-1 text-2xl font-bold tracking-tight">
              Security Assistant
            </h1>

            <p className="mt-1 text-xs text-[#85868B]">
              Your intelligent cybersecurity companion.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setHistoryOpen((previous) => !previous)}
              className="flex items-center gap-2 rounded-lg border border-[#D6A64D]/25 bg-[#D6A64D]/[0.07] px-3 py-2 text-[11px] font-medium text-[#E8B968] transition hover:bg-[#D6A64D]/15"
            >
              {historyOpen ? (
                <PanelLeftClose size={15} />
              ) : (
                <PanelLeftOpen size={15} />
              )}

              {historyOpen ? "Hide History" : "Show History"}
            </button>

            <button
              onClick={handleNewChat}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg border border-[#D6A64D]/25 bg-[#D6A64D]/[0.07] px-3 py-2 text-[11px] font-medium text-[#E8B968] transition hover:bg-[#D6A64D]/15 disabled:opacity-50"
            >
              <Plus size={14} />
              New Chat
            </button>

            <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34D399]" />
              <span className="text-[10px] text-emerald-300">
                Assistant
              </span>
            </div>
          </div>
        </div>

        {/* MAIN LAYOUT */}
        <div
          className={`grid grid-cols-1 items-start gap-3 ${
            historyOpen
              ? "lg:grid-cols-[210px_minmax(0,1fr)_210px]"
              : "lg:grid-cols-[minmax(0,1fr)_210px]"
          }`}
        >

          {/* CHAT HISTORY */}
          {historyOpen && (
            <aside className="flex max-h-[650px] min-h-[350px] flex-col overflow-hidden rounded-xl border border-white/[0.07] bg-[#121315]">
              <div className="border-b border-white/[0.07] p-3">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[10px] font-bold tracking-[0.15em] text-[#A9A29A]">
                    CHAT HISTORY
                  </p>

                  <button
                    onClick={() => setHistoryOpen(false)}
                    className="text-[#777982] hover:text-white"
                    title="Hide History"
                  >
                    <X size={15} />
                  </button>
                </div>

                <button
                  onClick={handleNewChat}
                  disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D6A64D] px-3 py-2.5 text-xs font-semibold text-[#17120A] transition hover:bg-[#EDC16D] disabled:opacity-50"
                >
                  <Plus size={15} />
                  New Chat
                </button>
              </div>

              <div className="flex items-center justify-between px-3 pb-2 pt-4">
                <p className="text-[9px] font-bold tracking-[0.15em] text-[#777982]">
                  RECENT CHATS
                </p>

                <button
                  onClick={loadConversations}
                  title="Refresh"
                  className="text-[#777982] transition hover:text-[#D6A64D]"
                >
                  <RefreshCw size={12} />
                </button>
              </div>

              <div className="flex-1 space-y-1.5 overflow-y-auto px-2 pb-3">
                {historyLoading ? (
                  <div className="flex justify-center py-6">
                    <LoaderCircle
                      size={18}
                      className="animate-spin text-[#D6A64D]"
                    />
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="px-3 py-8 text-center">
                    <MessageSquare
                      size={23}
                      className="mx-auto mb-2 text-[#55565C]"
                    />
                    <p className="text-[10px] text-[#777982]">
                      No conversations yet.
                    </p>
                    <p className="mt-1 text-[9px] text-[#55565C]">
                      Start chatting to create history.
                    </p>
                  </div>
                ) : (
                  conversations.map((conversation) => (
                    <div
                      key={conversation.id}
                      onClick={() => openConversation(conversation.id)}
                      className={`group flex cursor-pointer items-center gap-2 rounded-lg border p-2 transition ${
                        conversationId === conversation.id
                          ? "border-[#D6A64D]/30 bg-[#D6A64D]/10"
                          : "border-transparent hover:bg-white/[0.04]"
                      }`}
                    >
                      <MessageSquare
                        size={13}
                        className="shrink-0 text-[#D6A64D]"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] text-[#D8D4CA]">
                          {conversation.title || "New Conversation"}
                        </p>

                        <p className="mt-1 text-[9px] text-[#777982]">
                          {conversation.message_count || 0} messages
                        </p>
                      </div>

                      <button
                        onClick={(e) =>
                          deleteConversation(conversation.id, e)
                        }
                        title="Delete"
                        className="rounded p-1 text-[#777982] transition hover:text-red-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-white/[0.07] px-3 py-3">
                <p className="flex items-center gap-2 text-[9px] text-[#777982]">
                  <LockKeyhole size={11} className="text-[#D6A64D]" />
                  Private conversations
                </p>
              </div>
            </aside>
          )}

          {/* CENTER CHAT */}
          <main className="flex h-[calc(100vh-190px)] min-h-[620px] max-h-[850px] min-w-0 flex-col overflow-hidden rounded-xl border border-[#D6A64D]/15 bg-[#121315]">

            {/* CHAT HEADER */}
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.07] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <div className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#D6A64D]/25 bg-[#D6A64D]/10">
                  <Bot size={20} className="text-[#E8B968]" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#121315] bg-emerald-400" />
                </div>

                <div>
                  <p className="text-xs font-semibold">
                    SentinelAI Bot
                  </p>
                  <p className="mt-0.5 text-[9px] text-[#B5A98F]">
                    Local AI · Qwen 2.5
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[9px] text-[#9A927F]">
                <ShieldCheck size={12} className="text-[#D6A64D]" />
                Secure Chat
              </div>
            </div>

            {/* CHAT MESSAGES - INTERNAL SCROLL ONLY */}
            <div
              ref={messagesContainerRef}
              className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4"
            >
              {messages.length === 0 ? (
                <div className="flex min-h-[480px] flex-col items-center justify-center text-center">
                  <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D6A64D]/30 bg-[#D6A64D]/10 shadow-[0_0_35px_rgba(214,166,77,0.12)]">
                    <Bot
                      size={33}
                      className="animate-pulse text-[#E8B968]"
                    />
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-ping rounded-full bg-[#D6A64D]" />
                  </div>

                  <p className="text-[9px] font-bold tracking-[0.2em] text-[#D6A64D]">
                    AI SECURITY COMPANION
                  </p>

                  <h2 className="mt-2 text-xl font-bold">
                    How can I help you?
                  </h2>

                  <p className="mt-2 max-w-sm text-[11px] leading-5 text-[#85868B]">
                    Ask a cybersecurity question or select one of the
                    suggestions below.
                  </p>

                  {/* SUGGESTED QUESTIONS */}
                  <div className="mt-6 grid w-full max-w-[540px] grid-cols-1 gap-2 sm:grid-cols-2">
                    {predefinedQuestions.map((item) => {
                      const Icon = item.icon;

                      return (
                        <button
                          key={item.title}
                          onClick={() =>
                            handleSend(null, item.question)
                          }
                          disabled={loading}
                          className="group flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-white/[0.025] p-2.5 text-left transition hover:border-[#D6A64D]/40 hover:bg-[#D6A64D]/[0.06] disabled:opacity-50"
                        >
                          <span className="rounded-md bg-[#D6A64D]/10 p-2 text-[#D6A64D]">
                            <Icon size={14} />
                          </span>

                          <span className="text-[10px] font-medium text-[#D8D4CA]">
                            {item.title}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                messages.map((item, index) => (
                  <div
                    key={item.id || index}
                    className={`flex items-start gap-2.5 ${
                      item.role === "user"
                        ? "justify-end"
                        : "justify-start"
                    }`}
                  >
                    {item.role === "assistant" && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#D6A64D]/25 bg-[#D6A64D]/10">
                        <Bot
                          size={15}
                          className="text-[#E8B968]"
                        />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] rounded-xl px-3 py-2.5 ${
                        item.role === "user"
                          ? "rounded-tr-sm border border-[#D6A64D]/20 bg-[#D6A64D]/10"
                          : "rounded-tl-sm border border-white/[0.07] bg-[#1A1B1E]"
                      }`}
                    >
                      <p className="mb-1.5 text-[9px] font-semibold text-[#D6A64D]">
                        {item.role === "user" ? "YOU" : "SENTINELAI"}
                      </p>

                      <p className="whitespace-pre-wrap break-words text-xs leading-6 text-[#DDD9D1]">
                        {item.content}
                      </p>
                    </div>

                    {item.role === "user" && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05]">
                        <User size={14} className="text-[#C6C6C6]" />
                      </div>
                    )}
                  </div>
                ))
              )}

              {/* THINKING INDICATOR */}
              {loading && (
                <div className="flex items-center gap-2.5">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D6A64D]/25 bg-[#D6A64D]/10">
                    <Bot
                      size={15}
                      className="animate-pulse text-[#E8B968]"
                    />
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-[#1A1B1E] px-3 py-2.5">
                    <span className="text-[10px] text-[#B5A98F]">
                      Thinking
                    </span>

                    <span className="flex gap-1">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#D6A64D]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#D6A64D] [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#D6A64D] [animation-delay:300ms]" />
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* ERROR */}
            {error && (
              <div className="mx-3 mb-2 flex shrink-0 items-center justify-between gap-2 rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2">
                <p className="text-[10px] text-red-300">{error}</p>

                <button onClick={() => setError("")}>
                  <X size={13} className="text-red-300" />
                </button>
              </div>
            )}

            {/* MESSAGE INPUT */}
            <form
              onSubmit={handleSend}
              className="shrink-0 border-t border-white/[0.07] bg-[#101113] p-3"
            >
              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#191A1D] p-1.5 transition focus-within:border-[#D6A64D]/50">
                <input
                  ref={inputRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ask anything about cybersecurity..."
                  disabled={loading}
                  maxLength={5000}
                  className="min-w-0 flex-1 bg-transparent px-2 py-2 text-xs text-white outline-none placeholder:text-[#696B72] disabled:opacity-50"
                />

                <button
                  type="submit"
                  disabled={!message.trim() || loading}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D6A64D] text-[#17120A] transition hover:bg-[#EDC16D] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {loading ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}
                </button>
              </div>

              <div className="mt-2 flex items-center justify-between px-1">
                <p className="text-[9px] text-[#686A70]">
                  AI responses may need verification.
                </p>

                <p className="text-[9px] text-[#686A70]">
                  {message.length}/5000
                </p>
              </div>
            </form>
          </main>

          {/* RIGHT SIDE ROBOT - TOP POSITION */}
          <aside className="order-first flex flex-col items-center self-start overflow-hidden rounded-xl border border-[#D6A64D]/20 bg-gradient-to-b from-[#211D14] via-[#151515] to-[#111214] px-3 py-4 lg:order-none">
            <div className="flex items-center gap-1.5 text-[9px] font-bold tracking-[0.18em] text-[#D6A64D]">
              <Sparkles size={12} />
              AI COMPANION
            </div>

            {/* ROBOT ANIMATION */}
            <div className="relative mt-4 flex h-40 w-full items-center justify-center">
              <div className="absolute h-32 w-32 animate-pulse rounded-full bg-[#D6A64D]/10 blur-2xl" />

              <div className="absolute h-32 w-32 animate-spin rounded-full border border-dashed border-[#D6A64D]/25 [animation-duration:20s]" />

              <div className="absolute h-24 w-24 rounded-full border border-[#D6A64D]/15" />

              <div className="relative z-10 animate-bounce [animation-duration:3s]">
                {/* ROBOT HEAD */}
                <div className="relative flex h-24 w-28 flex-col items-center justify-center rounded-[28px] border-2 border-[#D6A64D]/60 bg-gradient-to-br from-[#41331D] to-[#171612] shadow-[0_0_30px_rgba(214,166,77,0.2)]">
                  {/* ANTENNA */}
                  <div className="absolute -top-5 left-1/2 h-5 w-0.5 -translate-x-1/2 bg-[#D6A64D]" />

                  <div className="absolute -top-7 left-1/2 h-2.5 w-2.5 -translate-x-1/2 animate-pulse rounded-full bg-[#E8B968] shadow-[0_0_12px_#D6A64D]" />

                  {/* EYES */}
                  <div className="flex items-center gap-6">
                    <div className="h-3.5 w-3.5 animate-pulse rounded-full bg-[#65D9FF] shadow-[0_0_12px_#65D9FF]" />
                    <div className="h-3.5 w-3.5 animate-pulse rounded-full bg-[#65D9FF] shadow-[0_0_12px_#65D9FF]" />
                  </div>

                  {/* MOUTH */}
                  <div className="mt-4 h-1 w-7 rounded-full bg-[#D6A64D]" />

                  {/* EARS */}
                  <div className="absolute -left-2 top-8 h-7 w-2 rounded-l-md border border-[#D6A64D]/50 bg-[#40321C]" />
                  <div className="absolute -right-2 top-8 h-7 w-2 rounded-r-md border border-[#D6A64D]/50 bg-[#40321C]" />
                </div>

                {/* ROBOT BODY */}
                <div className="mx-auto mt-1 h-4 w-16 rounded-b-lg border border-[#D6A64D]/40 bg-[#282318]" />
              </div>

              <Sparkles
                size={13}
                className="absolute left-3 top-3 animate-pulse text-[#D6A64D]"
              />

              <Sparkles
                size={12}
                className="absolute bottom-3 right-3 animate-pulse text-[#65D9FF]"
              />
            </div>

            <h3 className="mt-2 text-base font-bold text-[#E8E3D9]">
              Sentinel Bot
            </h3>

            <p className="mt-1 max-w-[165px] text-center text-[10px] leading-5 text-[#92949B]">
              Your intelligent partner for cybersecurity guidance.
            </p>

            {/* CAPABILITIES */}
            <div className="mt-5 w-full space-y-2">
              <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-2">
                <ShieldCheck size={13} className="text-[#D6A64D]" />
                <span className="text-[10px] text-[#BEB8AC]">
                  Security Awareness
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-2">
                <Mail size={13} className="text-[#D6A64D]" />
                <span className="text-[10px] text-[#BEB8AC]">
                  Phishing Guidance
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-2">
                <LockKeyhole size={13} className="text-[#D6A64D]" />
                <span className="text-[10px] text-[#BEB8AC]">
                  Account Protection
                </span>
              </div>
            </div>

            {/* SECURITY TIP */}
            <div className="mt-4 w-full">
              <div className="rounded-lg border border-[#D6A64D]/20 bg-[#D6A64D]/[0.05] p-3">
                <div className="flex items-center gap-1.5">
                  <ShieldAlert size={12} className="text-[#D6A64D]" />
                  <p className="text-[9px] font-bold text-[#D6A64D]">
                    SECURITY TIP
                  </p>
                </div>

                <p className="mt-1.5 text-[9px] leading-4 text-[#92949B]">
                  Never share passwords, OTPs or private credentials.
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default AIAssistant;
