import test from "node:test";
import assert from "node:assert/strict";
import { readiness } from "../src/components/readiness.js";
const week = [true, true, true, true, true, true, true];
test("new learners see actions without a made-up score", () => {
  const result = readiness([{ id: "intro" }, { id: "hooks" }], week);
  assert.equal(result.score, null);
  assert.equal(result.strongest, null);
  assert.equal(result.weakest, null);
  assert.equal(result.days, 3);
  assert.equal(result.tasks.length, 6);
});
test("retries come before unattempted tasks and zero scores count", () => {
  const result = readiness(
    [
      { id: "new" },
      { id: "weak", code: 0.5, check: false, interview: 0 },
      { id: "strong", code: 1, check: true, interview: 1 },
    ],
    week,
  );
  assert.equal(result.strongest.id, "strong");
  assert.equal(result.weakest.id, "weak");
  assert.equal(result.tasks[0].id, "weak");
  assert.equal(result.attempted, 2);
  assert.equal(result.score, 64);
  assert.equal(result.days, 3);
});
test("missing dimensions are excluded and passed work clears the plan", () => {
  assert.equal(readiness([{ code: 1, interview: 1 }]).score, 100);
  assert.equal(
    readiness([{ code: 1, interview: 0.7, check: true }], week).days,
    0,
  );
  assert.equal(
    readiness([{ code: 1, interview: 0.7, check: true }], week).score,
    88,
  );
  assert.equal(
    readiness(
      [{ code: 1, interview: 0.7, check: true }],
      week.map(() => false),
    ).score,
    78,
  );
  assert.equal(readiness([{ code: 1, check: true }], week).score, null);
});
