import { test, expect } from "@playwright/test";
import { env } from "node:process";
test.use({ channel: env.E2E_BROWSER, viewport: { width: 390, height: 844 } });
test("daily activity, rewards and repeat submissions", async ({ page }) => {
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
  const panel = page.getByRole("region", { name: "Learning activity" });
  await expect(panel.getByText(/Today’s goal is complete/)).toBeVisible({
    timeout: 15000,
  });
  await panel.getByText("Leaderboard", { exact: false }).first().click();
  await expect(
    panel.getByRole("listitem").filter({ hasText: "You" }),
  ).toBeVisible({ timeout: 12000 });
  const badge = panel.getByText(/^\d+ XP$/).first();
  const points = await badge.textContent();
  await click("Notifications");
  await expect(
    page
      .getByRole("article")
      .filter({ hasText: /Coding challenge passed · SQL Basics/ }),
  ).toBeVisible();
  const read = page.getByRole("button", { name: "Mark all read" });
  if (await read.isVisible()) {
    await read.click();
    await expect(read).toBeHidden({ timeout: 10000 });
  }
  await click("Notifications");
  const saved = page.waitForResponse(
    (r) => r.url().endsWith("/sql/code") && r.status() === 200,
  );
  await click("Run tests");
  await saved;
  await expect(page.getByRole("button", { name: "Run tests" })).toBeEnabled({
    timeout: 12000,
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(badge).toHaveText(points, { timeout: 15000 });
  await expect(page.getByRole("button", { name: "Notifications" })).toHaveText(
    "",
  );
  expect(errors).toEqual([]);
});
