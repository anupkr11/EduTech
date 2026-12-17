import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { useLocation } from "react-router-dom";
import {
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import API from "../api/api";
import { useAuth } from "../context/authContext";

const Markdown = lazy(() => import("react-markdown"));

function Answer({ text }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy answer", text);
    }
  }
  return (
    <div className="tutor-answer">
      <Suspense fallback={<p className="whitespace-pre-wrap">{text}</p>}>
        <Markdown skipHtml disallowedElements={["img"]}>
          {text}
        </Markdown>
      </Suspense>
      <button
        onClick={copy}
        className="mt-2 flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-700"
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function Conversation({ courseId, lessonIndex, title }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const thread = useRef(null);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages, open, error, busy]);

  async function send(question, retry = false) {
    const message = question.trim();
    if (!message || busy) return;
    const history = retry ? messages.slice(0, -1) : messages;
    const next = [...history, { role: "user", content: message }];
    setMessages(next);
    setInput("");
    setError("");
    setBusy(true);
    request.current = new AbortController();
    try {
      const { data } = await API.post(
        "/ai/chat",
        {
          message,
          courseId,
          lessonIndex,
          history: history.slice(-6),
        },
        { signal: request.current.signal, timeout: 28000 },
      );
      setMessages([...next, { role: "assistant", content: data.reply }]);
    } catch (err) {
      if (!request.current.signal.aborted)
        setError(err.response?.data?.msg || "Connection interrupted.");
    } finally {
      setBusy(false);
    }
  }

  const suggestions = courseId
    ? [
        "Explain with an example",
        "Quiz me on this topic",
        "Hinglish mein samjhao",
      ]
    : [
        "Help me choose a course",
        "Plan a study session",
        "Explain React props",
      ];
  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Ask tutor"
          className="tutor-launch fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-indigo-700 p-4 font-semibold text-white shadow-xl transition hover:-translate-y-1 sm:px-5"
        >
          <Sparkles size={21} />
          <span className="hidden sm:inline">Ask tutor</span>
        </button>
      )}
      {open && (
        <aside
          aria-label="Study tutor"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
          className="enter-panel fixed inset-x-3 bottom-3 z-[60] ml-auto flex h-[min(610px,92dvh)] max-w-[410px] flex-col overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl sm:right-6 sm:bottom-6"
        >
          <header className="flex items-center gap-3 bg-gradient-to-br from-indigo-950 to-indigo-700 p-4 text-white">
            <Sparkles className="text-teal-200" />
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold">EduLearn Tutor</h2>
              <p className="truncate text-xs text-indigo-100">
                {title || "Study help"}
              </p>
            </div>
            <button
              aria-label="Clear chat"
              disabled={busy}
              onClick={() => {
                setMessages([]);
                setError("");
                setInput("");
              }}
            >
              <RotateCcw size={17} />
            </button>
            <button aria-label="Close tutor" onClick={() => setOpen(false)}>
              <X />
            </button>
          </header>
          <div
            ref={thread}
            role="log"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50 p-4 text-sm leading-6 text-slate-800"
          >
            {!messages.length && (
              <div className="pt-4">
                <BookOpen className="mb-3 text-indigo-600" />
                <h3 className="mb-4 text-xl font-bold leading-snug">
                  {title
                    ? "What would you like to understand about " + title + "?"
                    : "What are you learning today?"}
                </h3>
                {suggestions.map((item) => (
                  <button
                    key={item}
                    className="mb-2 block rounded-xl border border-indigo-100 bg-white px-3 py-2 text-left font-medium text-indigo-700 transition hover:translate-x-1 hover:border-indigo-400"
                    onClick={() => send(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
            {messages.map((msg, i) =>
              msg.role === "user" ? (
                <p
                  key={i}
                  className="enter-panel ml-auto w-fit max-w-[90%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-indigo-700 px-4 py-2 text-white [overflow-wrap:anywhere]"
                >
                  {msg.content}
                </p>
              ) : (
                <Answer key={i} text={msg.content} />
              ),
            )}
            {busy && (
              <p
                role="status"
                className="motion-safe:animate-pulse text-indigo-700"
              >
                Thinking…
              </p>
            )}
            {error && (
              <p role="alert">
                {error}{" "}
                <button
                  className="underline"
                  onClick={() => send(messages.at(-1).content, true)}
                >
                  Retry
                </button>
              </p>
            )}
          </div>
          <form
            className="flex items-end gap-2 border-t border-slate-200 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <textarea
              aria-label="Ask a question"
              className="min-w-0 flex-1 resize-none rounded-xl bg-slate-100 p-3"
              rows={2}
              maxLength={2000}
              placeholder="Ask in English, Hindi or Hinglish"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send(input);
                }
              }}
            />
            <button
              aria-label="Send question"
              disabled={busy || !input.trim()}
              className="rounded-xl bg-indigo-700 p-3 text-white disabled:opacity-40"
            >
              <ArrowUp />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}

export default function ChatWidget({
  courseId,
  lessonIndex,
  title,
  embedded = false,
}) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  if (!embedded && /^\/(learn\/|courses\/|dashboard$)/.test(pathname))
    return null;
  return (
    <Conversation
      key={[user?._id, pathname, courseId, lessonIndex].join(":")}
      courseId={courseId}
      lessonIndex={lessonIndex}
      title={title}
    />
  );
}
