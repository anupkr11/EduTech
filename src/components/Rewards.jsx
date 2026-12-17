import { useContext, useState, useRef, useEffect } from "react";
import { Bell, Flame, Trophy, Check, ChevronDown } from "lucide-react";
import { ActivityContext } from "../context/activityContext";
const dateFormat = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});
export function Notifications() {
  const { stats, markRead, failed, reload } = useContext(ActivityContext);
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  useEffect(() => {
    if (!open) return;
    function close(e) {
      if (e.key === "Escape" || !root.current?.contains(e.target))
        setOpen(false);
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);
  return (
    <div ref={root} className="ml-auto mr-3 md:ml-4 md:mr-0">
      <button
        aria-label="Notifications"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="relative grid size-11 place-items-center rounded-full bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
      >
        <Bell size={21} />
        {stats?.unread > 0 && (
          <span className="absolute -right-1 -top-1 rounded-full bg-rose-600 px-1.5 text-xs font-semibold text-white">
            {Math.min(99, stats.unread)}
          </span>
        )}
      </button>
      {open && (
        <section className="enter-panel absolute right-3 top-full max-h-[70dvh] w-[min(23rem,94vw)] overflow-auto rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">Notifications</h2>
            {stats?.unread > 0 && (
              <button
                className="text-sm font-semibold text-indigo-700"
                onClick={markRead}
              >
                Mark all read
              </button>
            )}
          </div>
          {failed && (
            <button className="mt-3 underline" onClick={reload}>
              Connection lost · Retry
            </button>
          )}
          {stats?.recent.map((r, i) => (
            <article
              className={
                "mt-2 rounded-xl p-3 text-sm " +
                (r.read ? "bg-slate-50" : "bg-indigo-50")
              }
              key={i}
            >
              <strong className="mr-2 text-indigo-800">
                {r.xp ? "+" + r.xp + " XP" : "Streak"}
              </strong>
              {r.label}
              <time className="mt-1 block text-xs text-slate-600">
                {dateFormat.format(new Date(r.created))} IST
              </time>
            </article>
          ))}
          {!stats?.recent.length && !failed && (
            <p className="mt-3 text-sm text-slate-600">
              {stats
                ? "Your lesson and practice rewards will appear here."
                : "Loading…"}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
export function Rewards() {
  const { stats, failed, reload } = useContext(ActivityContext);
  if (!stats)
    return failed ? (
      <button className="mb-5 text-indigo-700 underline" onClick={reload}>
        Reload learning activity
      </button>
    ) : null;
  const { streak, rank, xp, leaders } = stats;
  return (
    <section
      aria-label="Learning activity"
      className="mb-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="grid items-center gap-5 p-5 sm:grid-cols-2">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-orange-800">
            <Flame size={18} />
            Daily streak
          </div>
          <div className="my-2 flex flex-wrap items-center gap-3">
            <strong className="text-3xl font-bold tracking-tight">
              {streak.count} {streak.count === 1 ? "day" : "days"}
            </strong>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-bold text-indigo-800">
              {xp} XP
            </span>
          </div>
          <p className="text-sm text-slate-600">
            {streak.studied
              ? "Today’s goal is complete. Come back tomorrow."
              : "Complete a new lesson or pass practice today."}
          </p>
        </div>
        <div>
          <div className="flex justify-between gap-1">
            {streak.week.map((done, i) => {
              const d = new Date((streak.today - 6 + i) * 86400000);
              return (
                <div
                  key={i}
                  className="flex flex-col items-center gap-1 text-xs text-slate-600"
                >
                  <span>
                    {i === 6
                      ? "Today"
                      : d.toLocaleDateString("en-US", {
                          weekday: "short",
                          timeZone: "UTC",
                        })}
                  </span>
                  <span
                    aria-label={done ? "Active" : "No activity"}
                    className={
                      "grid size-8 place-items-center rounded-full font-semibold " +
                      (done ? "bg-teal-700 text-white" : "bg-slate-100") +
                      (i === 6 ? " ring-2 ring-indigo-400 ring-offset-2" : "")
                    }
                  >
                    {done ? <Check size={16} /> : d.getUTCDate()}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-right text-xs text-slate-500">
            Last 7 days · Resets at midnight IST
          </p>
        </div>
      </div>
      <details className="group border-t border-slate-100">
        <summary className="flex cursor-pointer items-center gap-2 bg-slate-50 px-5 py-3 font-semibold">
          <Trophy size={18} className="text-amber-700" />
          Leaderboard
          <span className="ml-auto text-sm text-indigo-700">
            {rank ? "Your rank #" + rank : "Unranked"}
          </span>
          <ChevronDown size={17} className="transition group-open:rotate-180" />
        </summary>
        <div className="p-5">
          <h3 className="font-semibold">Top 10 · All courses</h3>
          <ol className="mt-2 space-y-1">
            {leaders.map((p, i) => (
              <li
                key={i}
                className={
                  "flex gap-3 rounded-xl p-3 text-sm " +
                  (p.me
                    ? "bg-indigo-50 font-semibold text-indigo-800"
                    : "bg-slate-50")
                }
              >
                <span>#{i + 1}</span>
                {p.name}
                <strong className="ml-auto">{p.xp} XP</strong>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-slate-600">
            Earn 10 XP per new lesson, 20 for passing a coding challenge and 25
            for an interview score of 7/10 or higher. Each reward counts once.
            Passing practice again keeps your streak going.
          </p>
        </div>
      </details>
    </section>
  );
}
