import { test, expect } from "@playwright/test";
import { env } from "node:process";
test.use({ channel: env.E2E_BROWSER, viewport: { width: 390, height: 844 } });
test("readiness targets open the correct course and update after a retry", async ({
  page,
}) => {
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
  const panel = page.getByRole("region", { name: "Interview readiness" });
  await expect(panel).toBeVisible();
  await panel.getByText("How the score works").click();
  await expect(panel.getByText(/Interview · 40%/)).toBeVisible();
  await code.fill("row.active && row.age > 18");
  await click("Run tests");
  const target = panel.getByRole("button", {
    name: /SQL Basics.*Retry coding/,
  });
  await expect(target).toBeVisible({ timeout: 18000 });
  await page
    .getByLabel("Practice course")
    .selectOption({ label: "Complete React Development" });
  await target.click();
  await expect(code).toHaveValue("row.active && row.age > 18", {
    timeout: 15000,
  });
  await code.fill("row.active && row.age >= 18");
  await click("Run tests");
  await expect(studio.getByText("4 / 4 tests passed")).toBeVisible({
    timeout: 15000,
  });
  await expect(target).toHaveCount(0, { timeout: 15000 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});
