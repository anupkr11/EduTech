import PracticeStudio from "./PracticeStudio";
import { useCallback, useEffect, useState, useRef } from "react";
import API from "../api/api";

const button =
  "rounded-lg bg-indigo-700 px-4 py-2 font-semibold text-white disabled:opacity-50";
const field = "mt-2 block w-full rounded-lg border border-slate-400 p-3";

function Exercise({ concept, onDone }) {
  const [explanation, explain] = useState("");
  const [attempt, setAttempt] = useState(null);
  const [reflection, reflect] = useState("");
  const [answer, select] = useState("");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (attempt) {
        const { data } = await API.post(
          "/skills/attempt/" + attempt.id + "/finish",
          { reflection, answer: Number(answer) },
        );
        setResult(data);
        onDone();
      } else {
        const { data } = await API.post("/skills/" + concept.id + "/start", {
          explanation,
        });
        setAttempt(data);
      }
    } catch (err) {
      setError(
        err.response?.data?.msg || "Could not save your attempt. Try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (result)
    return (
      <div role="status" className="rounded-xl bg-indigo-50 p-4">
        <strong>{result.passed ? "Demonstrated" : "Needs practice"}</strong>
        <p>Correct answer: {result.correct}</p>
        <p>{result.notes}</p>
      </div>
    );
  return (
    <form onSubmit={submit} className="enter-panel space-y-4">
      <label className="block font-medium">
        {attempt ? attempt.probe : concept.prompt}
        <textarea
          key={attempt?.id || "start"}
          className={field}
          rows={3}
          required
          minLength={3}
          maxLength={1500}
          value={attempt ? reflection : explanation}
          placeholder="English, Hindi or Hinglish"
          onChange={(e) => (attempt ? reflect : explain)(e.target.value)}
        />
      </label>
      {attempt && (
        <fieldset>
          <legend className="font-semibold">{attempt.question}</legend>
          {attempt.code && (
            <pre className="my-3 overflow-x-auto rounded-lg bg-slate-900 p-3 text-sm text-white">
              {attempt.code}
            </pre>
          )}
          {attempt.options.map((option, index) => (
            <label
              key={option}
              className="my-2 flex items-center gap-3 rounded-xl border border-slate-200 p-3 has-checked:border-indigo-500 has-checked:bg-indigo-50"
            >
              <input
                type="radio"
                name="prediction"
                required
                value={index}
                checked={answer === String(index)}
                onChange={(e) => select(e.target.value)}
              />{" "}
              {option}
            </label>
          ))}
        </fieldset>
      )}
      {error && <p role="alert">{error}</p>}
      <button className={button} disabled={busy}>
        {busy ? "Saving…" : attempt ? "Check answer" : "Ask me a follow-up"}
      </button>
    </form>
  );
}

export default function SkillLab({ courseId, topic, studio, target, onResult }) {
  const [concepts, setConcepts] = useState([]);
  const [active, setActive] = useState(null);
  const [error, setError] = useState("");
  const [round, setRound] = useState(0);
  const refresh = useCallback(
    () =>
      API.get("/skills", { params: { courseId, topic } })
        .then(({ data }) => {
          setConcepts(data);
          setError("");
        })
        .catch(() => setError("Practice could not load. Please retry.")),
    [courseId, topic],
  );
  useEffect(() => {
    refresh();
  }, [refresh]);
  function open(concept) {
    setActive(concept);
    setRound((n) => n + 1);
  }
  const handled=useRef(null);
  const checkPanel=useRef(null);
  useEffect(()=>{
    if(target?.mode!=="check"||target===handled.current)return;
    const concept=concepts.find(item=>item.id===target.id);
    if(!concept)return;
    const frame=requestAnimationFrame(()=>{
      handled.current=target;
      setActive(concept);
      setRound(n=>n+1);
      checkPanel.current?.scrollIntoView({block:"start"});
    });
    return ()=>cancelAnimationFrame(frame);
  },[target,concepts]);
  const mistakes = concepts.filter((c) => c.last?.passed === false);
  return (
    <>{studio && <PracticeStudio courseId={courseId} target={target} onResult={onResult} checks={concepts}/>}<section
      ref={checkPanel} id="skill-lab"
      className="my-8 space-y-5 rounded-2xl border border-indigo-200 bg-white p-6 scroll-mt-24"
    >
      <h2 className="text-2xl font-bold">
        {courseId ? "Lesson practice" : "React Skill Lab"}
      </h2>
      <p>
        Explain a concept in your own words, then answer a follow-up and a quick
        check.
      </p>
      {error && (
        <p role="alert">
          {error}{" "}
          <button className="underline" onClick={refresh}>
            Retry
          </button>
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {concepts.map((c) => (
          <button
            key={c.id}
            onClick={() => open(c)}
            aria-pressed={active?.id === c.id}
            className="rounded-xl border border-indigo-200 px-4 py-3 text-left transition hover:-translate-y-1 hover:bg-indigo-50 aria-pressed:bg-indigo-700 aria-pressed:text-white"
          >
            <strong>{c.title}</strong>
            <small className="block">
              {c.last
                ? c.last.passed
                  ? "Demonstrated"
                  : "Needs practice"
                : "Start practice"}
            </small>
          </button>
        ))}
      </div>
      {active && <Exercise key={round} concept={active} onDone={()=>{refresh();onResult?.()}} />}
      {mistakes.length > 0 && (
        <div>
          <h3 className="font-bold">Meri galtiyan</h3>
          {mistakes.map((c) => (
            <div key={c.id} className="mt-2 border-l-4 border-amber-400 pl-3">
              <strong>{c.title}</strong>
              <p className="break-words">
                Your explanation: {c.last.explanation}
              </p>
              <button
                className="text-indigo-700 underline"
                onClick={() => open(c)}
              >
                Try another example
              </button>
            </div>
          ))}
        </div>
      )}
    </section></>
  );
}
