const print = JSON.stringify;
export function revision(items, checks) {
  return items.flatMap((t) => {
    const failed = t.tests?.filter((r) => !r.passed) || [];
    const tasks = [];
    if (failed.length)
      tasks.push({
        t,
        mode: "code",
        reason:
          "Trace " +
          print(failed[0].input) +
          " by hand. You need " +
          print(failed[0].expected) +
          " but got " +
          print(failed[0].actual) +
          ".",
      });
    if (t.score < 7)
      tasks.push({
        t,
        mode: "interview",
        reason: t.score + "/10 · " + t.feedback,
      });
    if (checks.some((c) => c.id === t.id && c.last?.passed === false))
      tasks.push({
        t,
        mode: "lesson",
        reason: "Revisit the quick check. " + t.example,
      });
    return tasks;
  });
}
