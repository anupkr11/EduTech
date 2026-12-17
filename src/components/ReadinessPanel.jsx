import { useContext, useEffect, useState } from "react";
import { ArrowRight, Target } from "lucide-react";
import API from "../api/api";
import { ActivityContext } from "../context/activityContext";
import { readiness } from "./readiness";

export default function ReadinessPanel({ revision, onStart }) {
  const { stats } = useContext(ActivityContext);
  const [topics, setTopics] = useState([]);
  const [retry, again] = useState(0);
  const [error, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    API.get("/skills/readiness", { signal: controller.signal, timeout: 12000 })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setTopics(data);
          fail(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, [revision, retry]);
  if (error)
    return (
      <button
        className="mb-5 text-indigo-700 underline"
        onClick={() => again((n) => n + 1)}
      >
        Reload interview readiness
      </button>
    );
  if (!topics.length) return null;
  const { score, attempted, metrics, strongest, weakest, tasks, days } =
    readiness(topics, stats?.streak.week);
  return (
    <section
      aria-label="Interview readiness"
      className="mb-6 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <div className="flex items-center gap-2">
            <Target className="text-indigo-600" size={21} />
            <h2 className="text-xl font-bold">Interview readiness</h2>
          </div>
          <div className="my-4 flex items-center gap-4">
            <div className="relative grid size-24 shrink-0 place-items-center">
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                className="absolute inset-0 -rotate-90"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="43"
                  stroke="#e0e7ff"
                  fill="none"
                  strokeWidth="9"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="43"
                  stroke="#4f46e5"
                  strokeWidth="9"
                  fill="none"
                  pathLength="100"
                  strokeDasharray="100"
                  strokeDashoffset={100 - (score ?? 0)}
                  className="motion-safe:transition-all motion-safe:duration-700"
                />
              </svg>
              <strong
                aria-live="polite"
                className="text-2xl font-bold tracking-tight text-indigo-900"
              >
                {score === null ? "—" : score + "%"}
              </strong>
            </div>
            <div className="min-w-0">
              <strong className="block text-sm">
                {attempted} of {topics.length} topics attempted
              </strong>
              <p className="mt-1 text-sm text-slate-600">
                {score === null
                  ? "Complete a coding challenge and a mock interview to unlock your score."
                  : attempted < topics.length
                    ? "Early estimate based on attempted topics."
                    : "Based on your latest practice results."}
              </p>
            </div>
          </div>
          <div className="space-y-1 text-sm">
            {strongest && (
              <p>
                <span className="font-semibold text-teal-800">
                  Strongest ·{" "}
                </span>
                {strongest.title} ({strongest.percent}%)
              </p>
            )}
            {weakest && (
              <p>
                <span className="font-semibold text-amber-800">
                  Focus on ·{" "}
                </span>
                {weakest.title} ({weakest.percent}%)
              </p>
            )}
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-semibold text-indigo-700">
              How the score works
            </summary>
            <ul className="my-3 space-y-2">
              {metrics.map((m) => (
                <li key={m.label} className="flex justify-between gap-2">
                  <span>
                    {m.label} · {m.weight}% weight
                  </span>
                  <strong>
                    {m.value === null
                      ? "Pending"
                      : Math.round(m.value * 100) + "%"}
                  </strong>
                </li>
              ))}
            </ul>
            <p className="text-slate-600">
              Latest results across enrolled courses count. Coding uses the
              fraction of tests passed per challenge. Consistency counts active
              days out of seven. Missing results are excluded and the remaining
              weights scale to 100%. This practice score cannot predict a hiring
              decision.
            </p>
          </details>
        </div>
        <div className="rounded-2xl bg-indigo-50 p-4">
          <h3 className="font-bold text-indigo-950">Today’s practice</h3>
          {days ? (
            <p className="mt-1 text-sm text-slate-600">
              {tasks.length} tasks left · About {days}{" "}
              {days === 1 ? "day" : "days"} at two per day
            </p>
          ) : (
            <p className="mt-2 text-sm">
              All targets met. Use Practice Studio to sharpen your answers.
            </p>
          )}
          <div className="mt-3 grid gap-2">
            {tasks.slice(0, 2).map((t) => (
              <button
                key={t.courseId + t.id + t.mode}
                onClick={() => onStart(t)}
                className="flex items-center justify-between gap-2 rounded-xl border border-indigo-100 bg-white p-3 text-left text-sm shadow-sm transition hover:border-indigo-400"
              >
                <span>
                  <span className="block text-xs text-slate-600">
                    {t.course}
                  </span>
                  <strong className="block">{t.title}</strong>
                  <span className="text-indigo-700">
                    {t.fraction === null ? "Start" : "Retry"}{" "}
                    {t.label.toLowerCase()}
                    {t.fraction !== null
                      ? " · " + Math.round(t.fraction * 100) + "%"
                      : ""}
                  </span>
                </span>
                <ArrowRight
                  aria-hidden="true"
                  size={18}
                  className="shrink-0 text-indigo-600"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
