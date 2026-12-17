import ProgramEditor from "./ProgramEditor";
import { revision } from "./revision";
import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Terminal,
  CodeXml,
  MessagesSquare,
  Route,
  Play,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import API from "../api/api";

const modes = [
  ["code", "Code", <CodeXml size={17} />],
  ["play", "Playground", <Terminal size={17} />],
  ["interview", "Interview", <MessagesSquare size={17} />],
  ["plan", "Revision", <Route size={17} />],
];
const primary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-800 disabled:opacity-50";
const print = JSON.stringify;
export default function PracticeStudio({ courseId, checks, target, onResult }) {
  const [items, setItems] = useState(null);
  const [selected, select] = useState(0);
  const [mode, setMode] = useState("code");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retry, reload] = useState(0);
  const path = "/skills/coach/" + courseId;
  useEffect(() => {
    const controller = new AbortController();
    API.get(path, { signal: controller.signal })
      .then(({ data }) => setItems(data))
      .catch(() => {
        if (!controller.signal.aborted) setError("Practice is unavailable.");
      });
    return () => controller.abort();
  }, [path, retry]);
  const handled = useRef(null);
  const exercise = useRef(null);
  useEffect(() => {
    if (
      !items ||
      !target ||
      target === handled.current ||
      target.mode === "check" ||
      busy
    )
      return;
    const index = items.findIndex((item) => item.id === target.id);
    if (index < 0) return;
    const frame = requestAnimationFrame(() => {
      handled.current = target;
      select(index);
      setMode(target.mode);
      setError("");
      if (
        target.mode === "interview" &&
        items[index].score != null &&
        !items[index].responses
      ) {
        setItems((old) =>
          old.map((item, i) =>
            i === index ? { ...item, responses: ["", ""], step: 0 } : item,
          ),
        );
      }
      exercise.current?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [target, items, busy]);
  if (!items)
    return (
      <p className="my-4" role="status">
        {error ? (
          <button
            onClick={() => {
              setError("");
              reload((n) => n + 1);
            }}
          >
            {error} Retry
          </button>
        ) : (
          "Preparing your challenges…"
        )}
      </p>
    );
  if (!items.length) return null;
  const scores = items.filter((x) => Number.isInteger(x.score));
  const metrics = [
    [
      "Coding",
      items.filter((x) => x.tests?.length && x.tests.every((r) => r.passed))
        .length,
      items.length,
      "bg-teal-500",
    ],
    [
      "Quick checks",
      checks.filter((c) => c.last?.passed).length,
      items.length,
      "bg-indigo-500",
    ],
    [
      "Interview average",
      scores.length
        ? Math.round(
            (scores.reduce((n, x) => n + x.score, 0) / scores.length) * 10,
          ) / 10
        : null,
      10,
      "bg-violet-500",
    ],
  ];
  const t = items[selected];
  const plan = revision(items, checks);
  const code = t.draft ?? t.code ?? t.starter;
  const answers = t.responses ?? t.answers ?? ["", ""];
  const step = t.step ?? 0;
  const tests = t.code === code ? t.tests : null;
  const graded = t.score != null && !t.responses;
  function update(changes) {
    setItems((old) =>
      old.map((x) => (x.id === t.id ? { ...x, ...changes } : x)),
    );
  }
  function open(next, index = selected) {
    setError("");
    select(index);
    setMode(next);
  }
  async function follow() {
    setBusy(true);
    setError("");
    try {
      const { data } = await API.post(path + "/" + t.id + "/followup", {
        first: answers[0],
      });
      update({ probe: data.probe, step: 1, responses: [answers[0], ""] });
    } catch {
      setError("Could not get your next question. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    setBusy(true);
    setError("");
    try {
      const { data } = await API.post(
        path + "/" + t.id + "/" + mode,
        mode === "code" ? { code } : { answers, probe: t.probe },
      );
      onResult?.();
      update(
        mode === "code"
          ? data
          : {
              ...data,
              questions: [t.questions[0], data.followup],
              responses: null,
              step: 0,
            },
      );
    } catch (e) {
      setError(e.response?.data?.msg || "Could not save this attempt. Retry.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section
      aria-label="Practice studio"
      ref={exercise}
      className="scroll-mt-24 my-6 overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-sm"
    >
      <header className="bg-linear-to-br from-slate-950 via-indigo-950 to-indigo-800 p-5 text-white sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-2xl font-bold tracking-tight">Practice studio</h2>
          <span className="text-xs font-medium text-indigo-100">
            {
              items.filter(
                (x) => x.tests?.length && x.tests.every((r) => r.passed),
              ).length
            }{" "}
            / {items.length} challenges passed
          </span>
        </div>
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-2xl bg-white/10 p-1">
          {modes.map(([key, label, icon]) => (
            <button
              key={key}
              disabled={busy}
              aria-pressed={mode === key}
              onClick={() => open(key)}
              className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-semibold transition hover:bg-white/15 aria-pressed:bg-white aria-pressed:text-indigo-900 sm:flex-row sm:text-sm"
            >
              {icon}
              {label}
              {key === "plan" && plan.length > 0
                ? " (" + plan.length + ")"
                : ""}
            </button>
          ))}
        </div>
      </header>
      <div className="space-y-5 p-5 sm:p-7">
        <details open className="rounded-2xl bg-slate-50 p-4">
          <summary className="cursor-pointer font-semibold">
            Course progress
          </summary>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {metrics.map(([label, value, max, color]) => (
              <div key={label}>
                <div className="flex justify-between gap-1 text-sm">
                  <span>{label}</span>
                  <strong>
                    {value == null ? "Not started" : value + " / " + max}
                  </strong>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={
                      "h-full rounded-full motion-safe:transition-all " + color
                    }
                    style={{ width: ((value || 0) * 100) / max + "%" }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-600">
            Latest results per lesson · {scores.length} of {items.length}{" "}
            interviews completed
          </p>
        </details>
        {mode !== "play" && mode !== "plan" && (
          <div className="flex flex-wrap gap-2">
            {items.map((x, i) => (
              <button
                key={x.id}
                disabled={busy}
                onClick={() => open(mode, i)}
                aria-pressed={selected === i}
                className="rounded-full border border-slate-200 px-3 py-2 text-sm font-medium aria-pressed:border-indigo-300 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-800"
              >
                {x.title}
              </button>
            ))}
          </div>
        )}
        <div hidden={mode !== "play"}>
          <ProgramEditor courseId={courseId} />
        </div>
        <div
          hidden={mode === "play"}
          key={mode + t.id}
          className="enter-panel space-y-4"
        >
          {mode === "code" ? (
            <>
              <h3 className="text-lg font-semibold">{t.task}</h3>
              <div className="rounded-2xl bg-slate-950 p-4 text-sm text-white">
                <div className="flex items-center justify-between text-xs text-indigo-200">
                  JavaScript · One expression
                  <button
                    disabled={busy}
                    className="flex items-center gap-1 p-1"
                    onClick={() => {
                      update({ draft: t.starter });
                      setError("");
                    }}
                  >
                    <RotateCcw size={13} />
                    Reset
                  </button>
                </div>
                <pre className="my-3 whitespace-pre-wrap break-all text-emerald-300">
                  const {t.name} = {print(t.input)}
                </pre>
                <textarea
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 p-3 font-mono text-base"
                  aria-label="Your expression"
                  rows={2}
                  disabled={busy}
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={300}
                  value={code}
                  onChange={(e) => {
                    update({ draft: e.target.value });
                    setError("");
                  }}
                />
              </div>
              <details className="text-sm text-slate-600">
                <summary className="cursor-pointer">
                  How to write an expression
                </summary>
                <p className="mt-2">
                  Replace the starter with one value or calculation using{" "}
                  {t.name}. Try arithmetic, comparisons, &&, ||, !, indexing or
                  a conditional like <code>n &gt; 0 ? 1 : 0</code>. Omit return,
                  function calls and semicolons.
                </p>
              </details>
              <button
                className={primary}
                disabled={busy || !code.trim()}
                onClick={submit}
              >
                <Play size={16} />
                {busy ? "Running…" : "Run tests"}
              </button>
              {tests?.length > 0 && (
                <div role="status" className="space-y-2">
                  <strong>
                    {tests.filter((x) => x.passed).length} / {tests.length}{" "}
                    tests passed
                  </strong>
                  {tests.map((r, i) => (
                    <div
                      key={i}
                      className={
                        "rounded-xl p-3 font-mono text-sm break-all " +
                        (r.passed
                          ? "bg-emerald-50 text-emerald-900"
                          : "bg-amber-50 text-amber-950")
                      }
                    >
                      {r.passed ? "✓ Pass" : "× Retry"} · {print(r.input)} →{" "}
                      {print(r.actual)}
                      {!r.passed && " · expected " + print(r.expected)}
                    </div>
                  ))}
                  <button
                    className="font-semibold text-indigo-700"
                    onClick={() =>
                      open(tests.every((r) => r.passed) ? "interview" : "plan")
                    }
                  >
                    {tests.every((r) => r.passed)
                      ? "Start mock interview"
                      : "See revision plan"}{" "}
                    →
                  </button>
                </div>
              )}
            </>
          ) : mode === "interview" ? (
            <>
              {graded ? (
                <div className="space-y-4" role="status">
                  <h3 className="text-xl font-bold">
                    Interview score · {t.score}/10
                  </h3>
                  <p className="rounded-xl bg-indigo-50 p-4 break-words">
                    {t.feedback}
                  </p>
                  <details>
                    <summary className="cursor-pointer">Your answers</summary>
                    {t.questions.map((q, i) => (
                      <p className="mt-3 break-words" key={q}>
                        <strong>{q}</strong>
                        <br />
                        {answers[i]}
                      </p>
                    ))}
                  </details>
                  <button
                    className={primary}
                    onClick={() => update({ responses: ["", ""], step: 0 })}
                  >
                    Try again
                  </button>{" "}
                  <button
                    className="p-2 text-indigo-700"
                    onClick={() => open("plan")}
                  >
                    View revision plan →
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-sm font-semibold text-indigo-700">
                    Mock interview · Question {step + 1} of 2
                  </p>
                  <p className="rounded-xl bg-slate-50 p-4 text-slate-700">
                    <strong>Scenario · </strong>
                    {t.example}
                  </p>
                  <label className="block text-lg font-semibold">
                    {step ? t.probe : t.questions[0]}
                    <textarea
                      className="mt-3 w-full rounded-xl border border-slate-300 p-3 text-base font-normal"
                      rows={4}
                      maxLength={1000}
                      disabled={busy}
                      placeholder="Answer in English, Hindi or Hinglish"
                      value={answers[step]}
                      onChange={(e) =>
                        update({
                          responses: answers.map((a, i) =>
                            i === step ? e.target.value : a,
                          ),
                        })
                      }
                    />
                  </label>
                  <p className="text-sm text-slate-600">
                    Answers go to Groq for automated feedback. Keep personal
                    details out. Scores are for practice.
                  </p>
                  {step === 1 && (
                    <button
                      disabled={busy}
                      className="mr-3 p-2"
                      onClick={() => update({ step: 0 })}
                    >
                      Back
                    </button>
                  )}
                  <button
                    disabled={busy || answers[step].trim().length < 3}
                    className={primary}
                    onClick={() => (step === 0 ? follow() : submit())}
                  >
                    {busy
                      ? step
                        ? "Reviewing…"
                        : "Preparing follow-up…"
                      : step
                        ? "Get feedback"
                        : "Next question"}
                    <ArrowRight size={16} />
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <h3 className="text-lg font-semibold">Your revision plan</h3>
              <p className="text-sm text-slate-600">
                Based on your latest failed tests, missed quick checks and
                interview scores below 7/10. Retry to clear each item.
              </p>
              {plan.map(({ t: x, mode: key, reason }) => (
                <article
                  className="space-y-3 rounded-2xl border border-slate-200 p-4"
                  key={x.id + key}
                >
                  <strong>
                    {x.title} ·{" "}
                    {key === "lesson"
                      ? "Quick check"
                      : key === "code"
                        ? "Coding"
                        : "Interview"}
                  </strong>
                  <p className="break-words">{reason}</p>
                  <Link
                    className="mr-4 inline-block py-2 text-indigo-700 underline"
                    to={"/learn/" + courseId + "?lesson=" + x.index}
                  >
                    Review lesson
                  </Link>
                  {key !== "lesson" && (
                    <button
                      className={primary}
                      onClick={() => {
                        if (key === "interview" && !x.responses)
                          setItems((old) =>
                            old.map((item) =>
                              item.id === x.id
                                ? { ...item, responses: ["", ""], step: 0 }
                                : item,
                            ),
                          );
                        open(key, items.indexOf(x));
                      }}
                    >
                      Retry {key}
                    </button>
                  )}
                </article>
              ))}
              {!plan.length && (
                <p className="rounded-xl bg-emerald-50 p-4">
                  No mistakes waiting for review. Try another challenge or
                  interview to check your understanding.
                </p>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
