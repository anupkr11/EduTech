const criteria = [
  { key: "interview", label: "Interview", weight: 40, goal: 0.7 },
  { key: "code", label: "Coding", weight: 35, goal: 1 },
  { key: "check", label: "Quick check", weight: 15, goal: 1 },
];

export function readiness(topics, week) {
  const tasks = [],
    results = [];
  const metrics = criteria.map(({ key, label, weight }) => {
    const done = topics.filter((t) => t[key] != null);
    return {
      label,
      weight,
      count: done.length,
      value: done.length
        ? done.reduce((sum, t) => sum + Number(t[key]), 0) / done.length
        : null,
    };
  });
  metrics.push({
    label: "Consistency",
    weight: 10,
    value: week?.length === 7 ? week.filter(Boolean).length / 7 : null,
  });
  for (const topic of topics) {
    let total = 0,
      weight = 0;
    for (const c of criteria) {
      const value = topic[c.key];
      if (value != null) {
        total += Number(value) * c.weight;
        weight += c.weight;
      }
      if (value == null || Number(value) < c.goal) {
        tasks.push({
          ...topic,
          mode: c.key,
          label: c.label,
          priority: value == null ? 2 : 1,
          fraction: value == null ? null : Number(value),
        });
      }
    }
    if (weight)
      results.push({ ...topic, percent: Math.round((100 * total) / weight) });
  }
  // Work on known gaps first. Follow with new tasks in lesson order.
  tasks.sort(
    (a, b) => a.priority - b.priority || (a.fraction ?? 0) - (b.fraction ?? 0),
  );
  results.sort((a, b) => b.percent - a.percent);
  const available = metrics.filter((m) => m.value != null);
  const points = available.reduce((sum, m) => sum + m.value * m.weight, 0);
  const max = available.reduce((sum, m) => sum + m.weight, 0);
  const score =
    metrics[0].count && metrics[1].count
      ? Math.round((100 * points) / max)
      : null;
  const minimum = results.at(-1);
  return {
    score,
    metrics,
    attempted: results.length,
    tasks,
    days: Math.ceil(tasks.length / 2),
    strongest: results[0]?.percent >= 70 ? results[0] : null,
    weakest:
      minimum &&
      minimum.percent < 100 &&
      minimum.percent !== results[0]?.percent
        ? minimum
        : minimum?.percent < 70
          ? minimum
          : null,
  };
}
