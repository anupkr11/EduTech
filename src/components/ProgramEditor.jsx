import {usePlayground} from "../api/usePlayground";
import { useState } from "react";
import API from "../api/api";
const templates = {
  python: ["Python", "n = int(input())\nprint(n * n)"],
  javascript: [
    "JavaScript",
    'const n = Number(require("fs").readFileSync(0, "utf8"));\nconsole.log(n * n);',
  ],
  cpp: [
    "C++17",
    "#include <iostream>\nint main() {\n  int n;\n  std::cin >> n;\n  std::cout << n * n;\n}",
  ],
  java: [
    "Java 17",
    "import java.util.Scanner;\npublic class Main {\n  public static void main(String[] args) {\n    int n = new Scanner(System.in).nextInt();\n    System.out.println(n * n);\n  }\n}",
  ],
};
export default function ProgramEditor({ courseId }) {
  const enabled = usePlayground();
  const [language, choose] = useState("python");
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(false);
  const {
    source = templates[language][1],
    stdin = "7",
    result,
  } = drafts[language] || {};
  function change(patch) {
    setDrafts((all) => ({
      ...all,
      [language]: { ...all[language], result: null, ...patch },
    }));
  }
  async function run() {
    setBusy(true);
    try {
      const { data } = await API.post(
        "/programs/run",
        { courseId, language, source, stdin },
        { timeout: 24000 },
      );
      change({ result: data });
    } catch (e) {
      change({
        result: {
          ok: false,
          output: e.response?.data?.msg || "Run failed. Please retry.",
        },
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-semibold">Playground</h3>
        <select
          disabled={busy}
          className="rounded-lg border border-slate-300 bg-white p-2"
          aria-label="Programming language"
          value={language}
          onChange={(e) => choose(e.target.value)}
        >
          {Object.entries(templates).map(([key, [name]]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <p className="text-sm text-slate-600">
        Run your own program or try squaring a number. Free practice doesn’t
        change your lesson score. {language === "java" && "Use class Main."}
      </p>
      <div className="rounded-2xl bg-slate-950 p-3 text-white">
        <div className="flex justify-between text-xs text-slate-300">
          <span>3s runtime · No network</span>
          <button
            disabled={busy}
            onClick={() =>
              change({ source: templates[language][1], stdin: "7" })
            }
          >
            Reset example
          </button>
        </div>
        <textarea
          aria-label="Program source"
          className="mt-3 block min-h-52 w-full rounded-lg bg-slate-900 p-3 font-mono text-base text-emerald-200"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          disabled={busy}
          value={source}
          maxLength={12000}
          onChange={(e) => change({ source: e.target.value })}
        />
      </div>
      <label className="block text-sm font-medium">
        Standard input
        <textarea
          className="mt-2 block w-full rounded-xl border border-slate-300 p-3 font-mono text-base"
          rows={2}
          maxLength={2000}
          value={stdin}
          disabled={busy}
          onChange={(e) => change({ stdin: e.target.value })}
        />
      </label>
      <button
        disabled={!enabled || busy || !source.trim()}
        className="rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white disabled:opacity-60"
        onClick={run}
      >
        {busy ? "Running program…" : "Run program"}
      </button>
      {enabled === false && <p role="status">Running full programs requires a connected compiler. Lesson challenges are still available under Code.</p>}
      {result && !busy && (
        <div
          role="status"
          className={
            "rounded-xl p-4 " + (result.ok ? "bg-emerald-50" : "bg-rose-50")
          }
        >
          <strong>{result.ok ? "Output" : "Run failed"}</strong>
          <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all">
            {result.output || "(no output)"}
          </pre>
        </div>
      )}
    </div>
  );
}
