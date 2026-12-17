import {usePlayground} from "../api/usePlayground";
import { useState, useRef, useEffect } from "react";
import { io } from "socket.io-client";
import * as Y from "yjs";
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  Users,
  ArrowUp,
  PhoneOff,
} from "lucide-react";
import API from "../api/api";
import { meeting } from "./meeting";
const btn =
  "rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-50 bg-indigo-600 text-white hover:bg-indigo-500";
const tools =
  "rounded-xl px-3 py-2.5 text-sm font-semibold bg-slate-800 text-white hover:bg-slate-700 aria-pressed:bg-teal-700 disabled:opacity-50";
function Tile({ person, stream, self }) {
  const video = useRef(null);
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    const node = video.current;
    node.srcObject = stream || null;
    if (stream)
      node.play().catch((e) => {
        if (e.name === "NotAllowedError") setBlocked(true);
      });
    return () => {
      node.srcObject = null;
    };
  }, [stream]);
  return (
    <div
      className={
        "relative flex aspect-video items-center justify-center overflow-hidden rounded-2xl bg-slate-800 " +
        (person.screen ? "col-span-full" : "")
      }
    >
      <video
        aria-label={self ? "Local video" : "Remote video"}
        ref={video}
        playsInline
        muted={self}
        autoPlay
        className={
          "absolute inset-0 h-full w-full " +
          (person.screen ? "object-contain" : "object-cover")
        }
      />
      {!(person.video || person.screen) && (
        <div className="absolute inset-0 grid place-items-center bg-linear-to-br from-slate-800 to-indigo-950">
          <span className="grid size-12 place-items-center rounded-full bg-indigo-500 text-xl font-semibold">
            {person.name[0]?.toUpperCase()}
          </span>
        </div>
      )}
      <span className="absolute bottom-2 left-2 flex max-w-[90%] items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-xs text-white">
        {person.audio ? <Mic size={13} /> : <MicOff size={13} />}
        <span className="truncate">
          {self ? "You" : person.name}
          {person.screen ? " · Presenting" : ""}
        </span>
      </span>
      {blocked && (
        <button
          className={"absolute " + btn}
          onClick={() => video.current.play().then(() => setBlocked(false))}
        >
          Play media
        </button>
      )}
    </div>
  );
}
function Board({ lines, send, host }) {
  const last = useRef(null);
  function point(e) {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(
      (v) => Math.min(1, Math.max(0, v)),
    );
  }
  return (
    <>
      <svg
        aria-label="Shared drawing"
        viewBox="0 0 800 450"
        className="w-full cursor-crosshair touch-none rounded-xl bg-white"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = { p: point(e), time: 0 };
        }}
        onPointerMove={(e) => {
          if (!last.current || e.timeStamp - last.current.time < 35) return;
          const p = point(e);
          send("line", [...last.current.p, ...p]);
          last.current = { p, time: e.timeStamp };
        }}
        onPointerUp={(e) => {
          if (last.current) send("line", [...last.current.p, ...point(e)]);
          last.current = null;
        }}
        onPointerCancel={() => (last.current = null)}
      >
        <path
          d={lines
            .map(
              ([x, y, a, b]) =>
                "M" + x * 800 + " " + y * 450 + "L" + a * 800 + " " + b * 450,
            )
            .join(" ")}
          fill="none"
          stroke="#4338ca"
          strokeLinecap="round"
          strokeWidth="4"
        />
      </svg>
      <div className="mt-3 flex items-center justify-between gap-3 text-sm">
        <span>Draw together with a mouse or finger.</span>
        {host && (
          <button className={tools} onClick={() => send("clear")}>
            Clear board
          </button>
        )}
      </div>
    </>
  );
}
function edit(text, value) {
  const old = text.toString();
  let i = 0,
    end = 0;
  while (i < old.length && i < value.length && old[i] === value[i]) i++;
  while (
    end < Math.min(old.length, value.length) - i &&
    old.at(-1 - end) === value.at(-1 - end)
  )
    end++;
  text.doc.transact(() => {
    if (old.length - i - end) text.delete(i, old.length - i - end);
    if (value.length - i - end)
      text.insert(i, value.slice(i, value.length - end));
  });
}
export default function Classroom({ course, onClose }) {
  const enabled = usePlayground();
  const dialog = useRef(null),
    session = useRef(null),
    chat = useRef(null);
  const [code, setCode] = useState(""),
    [room, setRoom] = useState(null),
    [pending, setPending] = useState(false);
  const [people, setPeople] = useState([]),
    [media, setMedia] = useState({}),
    [streams, setStreams] = useState({});
  const [messages, setMessages] = useState([]),
    [message, setMessage] = useState(""),
    [tab, setTab] = useState("Chat");
  const [source, setSource] = useState(""),
    [lines, setLines] = useState([]),
    [notice, warn] = useState("");
  const [running, runState] = useState(false),
    [output, showOutput] = useState(null),
    [switching, switchingState] = useState(false);
  function stop() {
    const current = session.current;
    session.current = null;
    if (!current) return;
    current.call.close();
    current.socket.removeAllListeners();
    current.socket.disconnect();
    current.doc.destroy();
  }
  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => {
      stop();
      el.close();
    };
  }, []);
  useEffect(() => {
    if (chat.current) chat.current.scrollTop = chat.current.scrollHeight;
  }, [messages, tab]);
  function join(target) {
    setPending(true);
    warn("");
    const url = new URL(API.defaults.baseURL, location.href);
    const token = JSON.parse(
      localStorage.getItem("edulearn_user") || "{}",
    )?.token;
    const socket = io(url.origin, {
      path: url.pathname.replace(/\/$/, "") + "/live",
      auth: { token, courseId: course._id, code: target },
      transports:
        url.origin === location.origin ? ["polling"] : ["websocket", "polling"],
      reconnection: false,
      timeout: 15000,
      forceNew: true,
    });
    const doc = new Y.Doc(),
      text = doc.getText("code");
    const show = (id, stream) =>
      setStreams((old) => ({ ...old, [id]: stream }));
    const call = meeting(
      socket,
      show,
      (stream, state) => {
        show(socket.id, stream);
        setMedia(state);
      },
      warn,
    );
    session.current = { socket, doc, text, call };
    function fail(reason) {
      stop();
      setRoom(null);
      setPending(false);
      setMedia({});
      setStreams({});
      setPeople([]);
      setTab("Chat");
      setMessage("");
      showOutput(null);
      warn(reason);
    }
    socket.on("connect_error", (e) => fail(e.message));
    socket.on("disconnect", () =>
      fail("Room disconnected. Rejoin to continue."),
    );
    socket.on("roomError", fail);
    socket.on("people", setPeople);
    socket.on("ready", (data) => {
      Y.applyUpdate(doc, new Uint8Array(data.doc), "remote");
      setSource(text.toString());
      text.observe(() => setSource(text.toString()));
      doc.on("update", (update, origin) => {
        if (origin !== "remote") socket.emit("edit", update);
      });
      setRoom({ id: socket.id, code: data.code });
      setPending(false);
      setMessages(data.messages);
      setLines(data.lines);
    });
    socket.on("message", (m) => setMessages((old) => [...old.slice(-49), m]));
    socket.on("line", (line) => setLines((old) => [...old.slice(-1799), line]));
    socket.on("clear", () => setLines([]));
    socket.on("edit", (u) => Y.applyUpdate(doc, new Uint8Array(u), "remote"));
  }
  async function toggle(kind) {
    warn("");
    switchingState(true);
    try {
      await session.current.call.toggle(kind);
    } catch {
      warn(
        "Media unavailable. Check browser permissions or continue with chat.",
      );
    } finally {
      switchingState(false);
    }
  }
  function send(event, value) {
    session.current?.socket.emit(event, value);
  }
  async function run() {
    runState(true);
    try {
      const { data } = await API.post(
        "/programs/run",
        { language: "javascript", courseId: course._id, source, stdin: "" },
        { timeout: 24000 },
      );
      showOutput({ source, text: data.output || "(no output)" });
    } catch (e) {
      showOutput({ source, text: e.response?.data?.msg || "Run failed." });
    } finally {
      runState(false);
    }
  }
  function leave() {
    stop();
    onClose();
  }
  return (
    <dialog
      ref={dialog}
      onCancel={leave}
      aria-label="Course room"
      className={
        "m-auto max-h-[96dvh] w-[96vw] overflow-y-auto overscroll-contain rounded-3xl bg-slate-950 p-4 text-white shadow-2xl backdrop:bg-slate-950/75 sm:p-6 " +
        (room ? "max-w-6xl" : "max-w-lg")
      }
    >
      <header className="mb-5 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold tracking-widest text-teal-300 uppercase">
            {room
              ? room.code === "class"
                ? "Live class"
                : "Room · " + room.code
              : "Study together"}
          </p>
          <h2 className="mt-1 text-xl font-bold">{course.title}</h2>
        </div>
        <button
          onClick={leave}
          className="flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-2 text-sm font-semibold"
        >
          <PhoneOff size={16} />
          {room ? "Leave" : "Close"}
        </button>
      </header>
      {notice && (
        <p
          role="alert"
          className="mb-4 rounded-lg bg-amber-100 p-3 text-sm text-amber-950"
        >
          {notice}
        </p>
      )}
      {!room ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-300">
            Up to four enrolled learners. Camera and mic start off. Media uses a
            direct peer connection. Chat, code and drawings disappear when
            everyone leaves.
          </p>
          <button
            className={btn + " w-full"}
            disabled={pending}
            onClick={() => join("class")}
          >
            Join live class
          </button>
          <div className="space-y-3 rounded-2xl bg-slate-900 p-4">
            <h3 className="flex items-center gap-2 font-semibold">
              <Users size={18} />
              Private study room
            </h3>
            <button
              className={tools + " w-full"}
              disabled={pending}
              onClick={() => join("new")}
            >
              Create study room
            </button>
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                join(code);
              }}
            >
              <input
                className="min-w-0 flex-1 rounded-xl border border-slate-600 p-2"
                aria-label="Room code"
                placeholder="8-character code"
                value={code}
                maxLength={8}
                onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
              />
              <button
                className={btn}
                disabled={pending || !/^[A-F0-9]{8}$/.test(code)}
              >
                Join room
              </button>
            </form>
          </div>
          {pending && <p role="status">Connecting…</p>}
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
          <div className="min-w-0">
            <div className="mb-3 flex items-center justify-between gap-2 text-sm text-slate-300">
              <span>{people.length} / 4 connected</span>
              {room.code !== "class" && (
                <button
                  className={tools}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(room.code);
                      warn("Room code copied.");
                    } catch {
                      warn("Room code: " + room.code);
                    }
                  }}
                >
                  Copy code
                </button>
              )}
            </div>
            <div
              className={
                "grid gap-2 " + (people.length > 1 ? "grid-cols-2" : "")
              }
            >
              {people.map((p) => (
                <Tile
                  key={p.id}
                  person={p}
                  stream={streams[p.id]}
                  self={p.id === room.id}
                />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {[
                ["audio", "Mic", <Mic size={16} className="mr-1 inline" />],
                ["video", "Camera", <Video size={16} className="mr-1 inline" />],
                ["screen", "Share screen", <MonitorUp size={16} className="mr-1 inline" />],
              ].map(([kind, title, icon]) =>
                kind === "screen" &&
                !navigator.mediaDevices?.getDisplayMedia ? null : (
                  <button
                    disabled={switching || (kind === "video" && media.screen)}
                    key={kind}
                    className={tools}
                    aria-pressed={!!media[kind]}
                    onClick={() => toggle(kind)}
                  >
                    {icon}
                    {title}
                    {media[kind] ? " on" : ""}
                  </button>
                ),
              )}
            </div>
            {people.length === 1 && (
              <p className="mt-4 text-center text-sm text-slate-300">
                {room.code === "class"
                  ? "Waiting for classmates to join this course."
                  : "Share the room code with another learner in this course."}
              </p>
            )}
          </div>
          <div className="min-w-0 rounded-2xl bg-slate-900 p-3">
            <nav className="mb-3 flex gap-1">
              {["Chat", "Code", "Board"].map((n) => (
                <button
                  className={tools + " flex-1"}
                  aria-pressed={tab === n}
                  key={n}
                  onClick={() => setTab(n)}
                >
                  {n}
                </button>
              ))}
            </nav>
            {tab === "Chat" ? (
              <>
                <div
                  role="log"
                  ref={chat}
                  className="h-52 space-y-2 overflow-auto sm:h-72"
                >
                  {!messages.length && (
                    <p className="p-5 text-center text-sm text-slate-400">
                      Ask a question or share a study goal.
                    </p>
                  )}
                  {messages.map((m, i) => (
                    <div
                      key={i}
                      className={
                        "w-fit max-w-[90%] rounded-2xl px-3 py-2 text-sm break-words " +
                        (m.from === room.id
                          ? "ml-auto bg-indigo-700"
                          : "bg-slate-800")
                      }
                    >
                      <strong className="block text-xs text-teal-200">
                        {m.name}
                      </strong>
                      {m.text}
                    </div>
                  ))}
                </div>
                <form
                  className="mt-2 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (message.trim()) send("message", message);
                    setMessage("");
                  }}
                >
                  <input
                    aria-label="Room message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Send a message"
                    maxLength={600}
                    className="min-w-0 flex-1 rounded-xl bg-slate-800 px-3"
                  />
                  <button aria-label="Send message" className={btn}>
                    <ArrowUp size={16} />
                  </button>
                </form>
              </>
            ) : tab === "Code" ? (
              <>
                <label className="text-sm text-teal-200">
                  Shared JavaScript
                  <textarea
                    value={source}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    maxLength={12000}
                    placeholder="console.log('Hello')"
                    onChange={(e) => edit(session.current.text, e.target.value)}
                    className="mt-2 h-52 w-full rounded-xl bg-slate-950 p-3 font-mono text-base sm:h-64"
                  />
                </label>
                <button
                  className={btn}
                  disabled={!enabled || running || !source.trim()}
                  onClick={run}
                >
                  {running ? "Running…" : "Run code"}
                </button>
                <span className="ml-2 text-xs text-slate-300">
                  {enabled === false ? "Running code is unavailable on this server." : "Only you see output"}
                </span>
                {output?.source === source && (
                  <pre className="mt-3 max-h-36 overflow-auto rounded-xl bg-slate-950 p-3 text-sm">
                    {output.text}
                  </pre>
                )}
              </>
            ) : (
              <Board
                lines={lines}
                send={send}
                host={people[0]?.id === room.id}
              />
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
