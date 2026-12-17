import { test, expect } from "@playwright/test";
import { env } from "node:process";

test.use({
  channel: env.E2E_BROWSER,
  launchOptions: {
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  },
});
test("two learners share a study room and join class", async ({ browser }) => {
  test.skip(
    !env.E2E_URL || !env.E2E_EMAIL || !env.E2E_PASSWORD,
    "Set QA credentials for a learner enrolled in SQL",
  );
  test.setTimeout(180000);
  const errors = [];
  const click = (page, name) =>
    page.getByRole("button", { name, exact: true }).click();
  async function open() {
    const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p.setDefaultTimeout(18000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      // Use a generated test pattern instead of capturing the desktop.
      navigator.mediaDevices.getDisplayMedia = async () => {
        const canvas = document.createElement("canvas");
        canvas.width = 320;
        canvas.height = 240;
        const ctx = canvas.getContext("2d");
        const stream = canvas.captureStream(12);
        const timer = setInterval(() => {
          if (!stream.active) clearInterval(timer);
          ctx.fillStyle = "green";
          ctx.fillRect(0, 0, 320, 240);
        }, 100);
        return stream;
      };
    });
    await p.goto(env.E2E_URL, { waitUntil: "domcontentloaded" });
    await click(p, "Toggle navigation");
    await click(p, "Login");
    await p.getByPlaceholder("Email", { exact: true }).fill(env.E2E_EMAIL);
    await p
      .getByPlaceholder("Password", { exact: true })
      .fill(env.E2E_PASSWORD);
    await click(p, "Login");
    await p
      .getByLabel("Practice course")
      .selectOption({ label: "SQL & Database Management" });
    await click(p, "Open classroom");
    return p;
  }
  const [a, b] = await Promise.all([open(), open()]);
  await click(a, "Create study room");
  const header = a.getByText(/Room · [0-9A-F]{8}/);
  await expect(header).toBeVisible({ timeout: 15000 });
  const code = (await header.textContent()).slice(-8);
  await b.getByLabel("Room code").fill(code);
  await click(b, "Join room");
  await expect(a.getByText("2 / 4 connected")).toBeVisible({ timeout: 15000 });
  await a.getByLabel("Room message").fill("Ready to study");
  await click(a, "Send message");
  await expect(b.getByRole("log")).toContainText("Ready to study", {
    timeout: 10000,
  });
  await click(a, "Camera");
  await click(a, "Mic");
  const remote = b.getByLabel("Remote video");
  await expect
    .poll(() => remote.evaluate((v) => v.videoWidth), { timeout: 18000 })
    .toBeGreaterThan(0);
  await expect
    .poll(
      () =>
        remote.evaluate((v) =>
          v.srcObject.getAudioTracks().some((t) => !t.muted),
        ),
      { timeout: 10000 },
    )
    .toBe(true);
  await click(a, "Share screen");
  await expect
    .poll(() => remote.evaluate((v) => v.videoWidth), { timeout: 15000 })
    .toBe(320);
  await click(a, "Share screen on");
  await click(a, "Mic on");
  const room = (p) => p.getByRole("dialog");
  for (const p of [a, b]) await click(room(p), "Code");
  const editor = (p) => p.getByLabel("Shared JavaScript");
  await editor(a).fill("console.log(42)");
  await expect(editor(b)).toHaveValue("console.log(42)", { timeout: 12000 });
  await editor(b).fill("console.log(77)");
  await expect(editor(a)).toHaveValue("console.log(77)", { timeout: 12000 });
  await click(a, "Run code");
  await expect(room(a).getByText("77", { exact: true })).toBeVisible({
    timeout: 25000,
  });
  for (const p of [a, b]) await click(room(p), "Board");
  await a.getByLabel("Shared drawing").scrollIntoViewIfNeeded();
  const box = await a.getByLabel("Shared drawing").boundingBox();
  await a.mouse.move(box.x + 15, box.y + 15);
  await a.mouse.down();
  await a.mouse.move(box.x + 80, box.y + 60, { steps: 5 });
  await a.mouse.up();
  await expect(
    b.locator('svg[aria-label="Shared drawing"] path'),
  ).toHaveAttribute("d", /^M/, { timeout: 10000 });
  await click(a, "Clear board");
  await expect(
    b.locator('svg[aria-label="Shared drawing"] path'),
  ).toHaveAttribute("d", "", { timeout: 10000 });
  await click(a, "Leave");
  await expect(b.getByText("1 / 4 connected")).toBeVisible({ timeout: 10000 });
  await click(b, "Leave");
  for (const p of [a, b]) {
    await click(p, "Open classroom");
    await click(p, "Join live class");
  }
  await expect(b.getByText("2 / 4 connected")).toBeVisible({ timeout: 15000 });
  await expect(b.getByRole("log")).not.toContainText("Ready to study");
  await expect
    .poll(() => room(b).evaluate((d) => d.scrollWidth - d.clientWidth))
    .toBe(0);
  for (const p of [a, b]) {
    await click(p, "Leave");
    await p.close();
  }
  expect(errors).toEqual([]);
});
