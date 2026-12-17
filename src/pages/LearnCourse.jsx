import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  CirclePlay,
  Lock,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import Navbar from "../components/Navbar";
import SkillLab from "../components/SkillLab";
import ChatWidget from "../components/ChatWidget";
import API from "../api/api";
import { useAuth } from "../context/authContext";

function LessonPlayer({ lesson }) {
  const [failed, setFailed] = useState(false);
  const [full, setFull] = useState(!lesson.demo);
  const youtube = lesson.video?.match(
    /^https:\/\/www\.youtube\.com\/embed\/([\w-]{11})/,
  );
  return (
    <div className="enter-panel">
      <div className="overflow-hidden rounded-2xl bg-slate-950 text-white shadow-lg">
        {full && youtube ? (
          <iframe
            title={lesson.title}
            className="aspect-video w-full"
            src={lesson.video}
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : !failed && (lesson.demo || lesson.video) ? (
          <video
            controls
            playsInline
            preload="metadata"
            aria-label={lesson.title}
            className="aspect-video w-full"
            src={lesson.demo || lesson.video}
            onError={() => setFailed(true)}
          />
        ) : (
          <div className="p-8">
            <p>Video unavailable. Read the lesson below.</p>
            {lesson.demo && (
              <button className="underline" onClick={() => setFailed(false)}>
                Retry video
              </button>
            )}
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm font-semibold text-indigo-700">
        {lesson.demo && youtube && (
          <button onClick={() => setFull(!full)}>
            {full ? "Back to short demo" : "Watch full tutorial"}
          </button>
        )}
        {youtube && (
          <a
            className="flex items-center gap-1"
            href={"https://www.youtube.com/watch?v=" + youtube[1]}
            target="_blank"
            rel="noreferrer"
          >
            Open YouTube <ExternalLink size={14} />
          </a>
        )}
      </div>
      {lesson.summary && (
        <details className="mt-4 rounded-xl bg-slate-50 p-4 text-slate-700">
          <summary className="cursor-pointer font-semibold">
            Lesson notes
          </summary>
          <p className="my-2">{lesson.summary}</p>
          <p>{lesson.example}</p>
        </details>
      )}
    </div>
  );
}

function Classroom({ id, user }) {
  const [params, setParams] = useSearchParams();
  const [course, setCourse] = useState(null);
  const [resumeIndex, setResumeIndex] = useState(0);
  const [completed, setCompleted] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      API.get("/courses/" + id, options),
      user ? API.get("/progress/my", options) : null,
    ])
      .then(([details, progress]) => {
        setCourse(details.data);
        const saved =
          progress?.data.find((p) => p.courseId?._id === id)
            ?.completedLessons ?? null;
        setCompleted(saved);
        setResumeIndex(
          Math.max(
            0,
            details.data.lessons.findIndex((_, i) => !saved?.includes(i)),
          ),
        );
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError("Could not open the lesson. Refresh to retry.");
      });
    return () => controller.abort();
  }, [id, user]);

  if (!course)
    return (
      <p className="p-10" role="status">
        {error || "Loading lesson…"}
      </p>
    );
  if (!course.lessons?.length)
    return (
      <p className="p-10">
        No lessons published yet. <Link to="/courses">Browse courses</Link>
      </p>
    );
  const enrolled = completed !== null;
  const requested = Number(params.get("lesson"));
  const next = course.lessons.findIndex((_, i) => !completed?.includes(i));
  const index = !enrolled
    ? 0
    : params.has("lesson") &&
        Number.isInteger(requested) &&
        course.lessons[requested]
      ? requested
      : resumeIndex;
  const lesson = course.lessons[index];
  const percent = Math.round(
    (100 * course.lessons.filter((_, i) => completed?.includes(i)).length) /
      course.lessons.length,
  );
  async function complete() {
    setSaving(true);
    setError("");
    try {
      const { data } = await API.patch("/progress/" + id, {
        lessonIndex: index,
      });
      setCompleted(data.completedLessons);
    } catch {
      setError("Progress could not be saved. Please retry.");
    } finally {
      setSaving(false);
    }
  }
  return (
    <main className="mx-auto max-w-7xl px-4 pb-28 md:px-8">
      <ChatWidget
        embedded
        courseId={id}
        lessonIndex={index}
        title={lesson.title}
      />
      <Link
        to={"/courses/" + id}
        className="mb-5 flex items-center gap-2 text-sm font-medium text-indigo-700"
      >
        <ArrowLeft size={16} />
        {course.title}
      </Link>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <article className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {lesson.title}
            </h1>
            <span className="shrink-0 text-sm text-slate-500">
              {index + 1} of {course.lessons.length}
            </span>
          </div>
          <LessonPlayer key={index} lesson={lesson} />
          <div className="mt-5 flex flex-wrap items-center gap-4">
            {!enrolled ? (
              user ? (
                <Link className="action" to={"/payment/" + id}>
                  Unlock full course
                </Link>
              ) : (
                <p>Sign in to enroll and save progress.</p>
              )
            ) : !completed.includes(index) ? (
              <button className="action" disabled={saving} onClick={complete}>
                {saving ? "Saving…" : "Mark as completed"}
              </button>
            ) : (
              <>
                <span className="flex items-center gap-2 text-emerald-700">
                  <CheckCircle2 size={19} />
                  Completed
                </span>
                {next >= 0 ? (
                  <button
                    className="action"
                    onClick={() => setParams({ lesson: next })}
                  >
                    Next lesson <ArrowRight size={16} />
                  </button>
                ) : (
                  <Link className="action" to="/dashboard">
                    View certificate
                  </Link>
                )}
              </>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
        </article>
        <aside className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex justify-between font-bold">
            <h2>Course outline</h2>
            <span className="text-indigo-700">{percent}%</span>
          </div>
          <div className="my-4 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-500 transition-all duration-500"
              style={{ width: percent + "%" }}
            />
          </div>
          {course.lessons.map((item, i) => {
            const locked = !enrolled && i !== 0;
            const Icon = locked
              ? Lock
              : completed?.includes(i)
                ? CheckCircle2
                : CirclePlay;
            return (
              <button
                key={i}
                disabled={locked}
                aria-current={index === i ? "step" : undefined}
                onClick={() => setParams({ lesson: i })}
                className="mb-1 flex w-full items-center gap-3 rounded-xl p-3 text-left text-sm font-medium hover:bg-slate-50 disabled:opacity-50 aria-current:bg-indigo-50 aria-current:text-indigo-700"
              >
                <Icon size={18} className="shrink-0" />
                {item.title}
              </button>
            );
          })}
        </aside>
      </div>
      {enrolled && lesson.topic && (
        <SkillLab key={lesson.topic} courseId={id} topic={lesson.topic} />
      )}
    </main>
  );
}

export default function LearnCourse() {
  const { id } = useParams();
  const { user, isLoading } = useAuth();
  return (
    <div className="min-h-screen bg-slate-50 pt-24 text-slate-900">
      <Navbar />
      {!isLoading && (
        <Classroom key={id + (user?._id || "guest")} id={id} user={user} />
      )}
    </div>
  );
}
