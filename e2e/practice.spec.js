import { test, expect } from "@playwright/test";
import { env } from "node:process";
test.use({ channel: env.E2E_BROWSER, viewport: { width: 390, height: 844 } });
test("enrolled learner practice", async ({ page }) => {
  test.skip(
    !env.E2E_EMAIL || !env.E2E_PASSWORD || !env.E2E_URL,
    "Needs a QA account enrolled in SQL",
  );
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(env.E2E_URL, { waitUntil: "domcontentloaded" });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Toggle navigation");
  await click("Login");
  await page.getByPlaceholder("Email", { exact: true }).fill(env.E2E_EMAIL);
  await page
    .getByPlaceholder("Password", { exact: true })
    .fill(env.E2E_PASSWORD);
  await click("Login");
  await page
    .getByLabel("Practice course")
    .selectOption({ label: "SQL & Database Management" });
  const studio = page.getByRole("region", { name: "Practice studio" });
  const code = studio.getByLabel("Your expression");
  await expect(code).toHaveValue(/row/, { timeout: 20000 });
  await code.fill("row.active && row.age >= 18");
  await click("Run tests");
  await expect(studio.getByText("4 / 4 tests passed")).toBeVisible({
    timeout: 15000,
  });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390);
  await expect(studio.getByText("Course progress")).toBeVisible();
  await click("Playground");
  for (const lang of ["python", "javascript", "cpp", "java"]) {
    await studio.getByLabel("Programming language").selectOption(lang);
    await studio.getByLabel("Standard input").fill("9");
    await click("Run program");
    await expect(studio.getByRole("status")).toContainText("81", {
      timeout: 25000,
    });
    await page.waitForTimeout(3100);
  }
  await click("Interview");
  const again = studio.getByRole("button", { name: "Try again" });
  if (await again.isVisible()) await again.click();
  const answer = studio.getByPlaceholder(
    "Answer in English, Hindi or Hinglish",
  );
  await answer.fill(
    "SELECT name FROM students WHERE score > 80 filters the rows before projecting names.",
  );
  await click("Next question");
  await expect(studio.getByText(/Question 2 of 2/)).toBeVisible({
    timeout: 18000,
  });
  await answer.fill(
    "WHERE filters each row, so 80 is excluded. Use >= 80 to include it. NULL does not satisfy this comparison.",
  );
  await click("Get feedback");
  await expect(studio.getByText(/Interview score/)).toBeVisible({
    timeout: 30000,
  });
  await studio.getByRole("button", { name: /View revision plan/ }).click();
  await expect(studio.getByText("Your revision plan")).toBeVisible();
  await page.setViewportSize({ width: 1366, height: 850 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page
    .getByLabel("Practice course")
    .selectOption({ label: "SQL & Database Management" });
  await expect(code).toHaveValue(/row.active/, { timeout: 15000 });
  await click("Interview");
  await expect(studio.getByText(/Interview score/)).toBeVisible();
  expect(errors).toEqual([]);
});
