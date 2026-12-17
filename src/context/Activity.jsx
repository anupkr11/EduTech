import { useState, useEffect } from "react";
import { ActivityContext } from "./activityContext";
import API from "../api/api";

export default function Activity({ userId, children }) {
  const [snapshot, setStats] = useState(null);
  const stats = snapshot?.owner === userId ? snapshot : null;
  const [toast, show] = useState(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!userId) return;
    let stopped = false,
      socket,
      hide,
      update,
      request = 0;
    async function load() {
      const current = ++request;
      try {
        const { data } = await API.get("/activity", { timeout: 10000 });
        if (!stopped && request === current) {
          setStats({ ...data, owner: userId });
          setFailed(false);
        }
      } catch {
        if (!stopped && request === current) setFailed(true);
      }
    }
    function refresh() {
      clearTimeout(update);
      update = setTimeout(load, 120);
    }
    load();
    import("socket.io-client")
      .then(({ io }) => {
        if (stopped) return;
        const url = new URL(API.defaults.baseURL, location.href);
        const token = JSON.parse(
          localStorage.getItem("edulearn_user") || "{}",
        )?.token;
        socket = io(url.origin + "/activity", {
          path: url.pathname.replace(/\/$/, "") + "/live",
          auth: { token },
          transports:
            url.origin === location.origin
              ? ["polling"]
              : ["websocket", "polling"],
          forceNew: true,
        });
        socket.on("connect", refresh);
        socket.on("ranking", refresh);
        socket.on("earned", (event) => {
          show({ ...event, owner: userId });
          clearTimeout(hide);
          hide = setTimeout(() => show(null), 4500);
          refresh();
        });
      })
      .catch(() => {});
    const poll = setInterval(() => {
      if (
        !document.hidden &&
        (!socket?.connected ||
          statsDay() !== Math.floor((Date.now() + 19800000) / 86400000))
      )
        refresh();
    }, 30000);
    let day = Math.floor((Date.now() + 19800000) / 86400000);
    function statsDay() {
      const previous = day;
      day = Math.floor((Date.now() + 19800000) / 86400000);
      return previous;
    }
    window.addEventListener("focus", refresh);
    return () => {
      stopped = true;
      socket?.disconnect();
      clearTimeout(hide);
      clearTimeout(update);
      clearInterval(poll);
      window.removeEventListener("focus", refresh);
    };
  }, [userId, retry]);
  async function markRead() {
    const until = stats?.recent[0]?.created;
    if (!until) return;
    try {
      await API.post("/activity/read", { until });
      setStats((old) =>
        old && old.owner === userId && old.recent[0]?.created === until
          ? {
              ...old,
              unread: 0,
              recent: old.recent.map((r) => ({ ...r, read: true })),
            }
          : old,
      );
    } catch {
      setFailed(true);
    }
  }
  return (
    <ActivityContext.Provider
      value={{ stats, markRead, failed, reload: () => setRetry((n) => n + 1) }}
    >
      {children}
      {toast && toast.owner === userId && (
        <div
          role="status"
          className="enter-panel pointer-events-none fixed inset-x-4 top-24 z-[70] mx-auto max-w-md rounded-2xl bg-slate-950 px-5 py-4 text-sm font-medium text-white shadow-xl"
        >
          <strong className="mr-3 text-teal-300">
            {toast.xp ? "+" + toast.xp + " XP" : "Streak updated"}
          </strong>
          {toast.label}
        </div>
      )}
    </ActivityContext.Provider>
  );
}
