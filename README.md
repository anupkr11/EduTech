<h1 align="center">EduLearn</h1>

<p align="center"><strong>Watch a lesson. Solve a challenge. Explain your answer in a mock interview.</strong></p>

<p align="center">
  <a href="https://edu-tech-alpha-two.vercel.app/"><strong>Live demo</strong></a> &nbsp;·&nbsp;
  <a href="https://edu-tech-alpha-two.vercel.app/courses">Course catalog</a> &nbsp;·&nbsp;
  <a href="https://github.com/anupkr11/EduTech_Backend">Backend</a> &nbsp;·&nbsp;
  <a href="#run-locally">Run locally</a>
</p>

<p align="center">
  <a href="https://github.com/anupkr11/EduTech/actions/workflows/check.yml"><img src="https://github.com/anupkr11/EduTech/actions/workflows/check.yml/badge.svg?branch=main" alt="Frontend checks and deployment"></a>
  <img src="https://img.shields.io/badge/React-19-111838?logo=react" alt="React 19">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-111838?logo=tailwindcss" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Live_rooms-WebRTC-111838?logo=webrtc" alt="WebRTC study rooms">
</p>

[![EduLearn homepage with the SQL lesson preview open](docs/edulearn.png)](https://edu-tech-alpha-two.vercel.app/)

EduLearn is a full-stack learning platform built around a simple question. **Can you apply what you just watched?** Each lesson connects to a practical exercise, a two-question interview and a revision plan that changes as you improve.

## Try it in the browser

**No account needed.** Open the [live demo](https://edu-tech-alpha-two.vercel.app/), select **SQL** and play *Joins & Queries*. Before the answer appears, predict what a left join returns when a student has no submissions.

**With an enrolled account**, open **Dashboard → Practice Studio**. In SQL Basics, try a filter that accepts users older than 18. The test for an 18-year-old shows why `>` and `>=` matter. Correct the expression and the missed case drops out of your revision plan.

| Practice Studio | Interview readiness |
| --- | --- |
| ![SQL mock interview with a score and feedback](docs/practice.png) | ![Readiness score, topic coverage and daily practice targets](docs/readiness.png) |
| The interviewer follows up on your first answer, then scores both responses. | The dashboard shows how much material you attempted and which topic to tackle next. |

## What you can do

| Area | Experience |
| --- | --- |
| **Lessons** | Browse 14 courses, watch 31 narrated demos, resume unfinished lessons and download a completion certificate. |
| **Tutor** | Ask questions in English, Hindi or Hinglish with the current course and lesson as context. |
| **Coding** | Test JavaScript expressions against lesson-specific cases. The local playground also runs Python, JavaScript, C++17 and Java 17 programs. |
| **Live classrooms** | Join a course room or invite up to three classmates with a private code. Share video, audio, a screen, a whiteboard and a collaborative JavaScript editor. |
| **Learning activity** | Earn XP, track a daily streak, compare anonymized rankings and receive live notifications. |

### How readiness works

The score unlocks after one graded coding challenge and one interview. It uses the latest results from enrolled courses. Interviews contribute **40%**, coding **35%**, quick checks **15%** and consistency **10%**. Missing categories are excluded and the remaining weights scale to 100%.

The dashboard shows topic coverage alongside the score. A learner who has attempted two of eight topics can see how limited the estimate is. The study plan prioritizes missed tasks and estimates the time needed at two tasks per day. The score measures practice performance and cannot predict a hiring decision.

[Scoring logic](src/components/readiness.js) · [Revision rules](src/components/revision.js) · [Readiness tests](test/readiness.test.js)

## Architecture

This repository contains the React client, browser tests, Docker Compose configuration and local monitoring. The [Node.js API](https://github.com/anupkr11/EduTech_Backend) handles enrollment, assessment, rooms and learning events.

| Layer | Tools |
| --- | --- |
| Interface | React 19, Vite, Tailwind CSS, React Router |
| Collaboration | WebRTC for media, Socket.IO for signaling and chat, Yjs for concurrent edits |
| API and data | Express, MongoDB, Mongoose, JWT |
| Integrations | Groq for tutoring and interviews, Stripe Checkout in test mode |
| Local infrastructure | Docker, Apache Kafka, Redis, Prometheus |
| Delivery | Playwright, GitHub Actions, Vercel and Render |

> [!NOTE]
> The hosted demo runs on Vercel and Render. Full program execution needs the separate local Docker worker. The hosted app still supports graded expression challenges. Kafka, Redis and Prometheus are included in the local Compose setup.

## Run locally

Use Node.js 22.15 or later and Docker with Compose. Start from a new directory so the two checkouts sit side by side.

```sh
git clone https://github.com/anupkr11/EduTech.git frontend
git clone https://github.com/anupkr11/EduTech_Backend.git backend
cd frontend
node -e "require('node:fs').writeFileSync('../backend/.env', 'JWT_SECRET=' + require('node:crypto').randomBytes(32).toString('hex') + '\n', {flag:'wx'})"
docker compose --env-file ../backend/.env up -d --build
```

The secret generator creates a new file and refuses to overwrite an existing one. If you already have a backend `.env`, keep it and ensure it contains `JWT_SECRET`.

Open [the app](http://localhost:5173), [API health](http://localhost:5000/api/health) or [Prometheus targets](http://127.0.0.1:9090/targets).

A fresh MongoDB volume starts empty. Follow the [sample course instructions](https://github.com/anupkr11/EduTech_Backend#add-a-local-course) to populate the catalog. Add optional keys for interviews and test checkout using the [backend configuration guide](https://github.com/anupkr11/EduTech_Backend#configuration).

<details>
<summary><strong>Use an existing MongoDB instance on Windows</strong></summary>

From the frontend directory, use the host override instead of the bundled database.

```sh
docker compose --env-file ../backend/.env -p edulearn -f compose.yaml -f compose.host.yaml up -d --build
```

The API connects to the `edulearn` database at `host.docker.internal:27017`. Use the same flags with `down` to stop the stack.

</details>

<details>
<summary><strong>Run only the frontend against a local API</strong></summary>

Create `.env.local` in the frontend root with `VITE_API_BASE_URL=http://localhost:5000/api`. Without this override, the client uses the hosted API. Keep all provider credentials in the backend.

```sh
npm ci
npm run dev
```

</details>

## Verify changes

```sh
npm ci
node --test test/*.test.js
npm run build
```

For [browser tests](e2e), install Chromium with `npx playwright install chromium`. Set `E2E_URL`, `E2E_EMAIL` and `E2E_PASSWORD` for a dedicated test account enrolled in SQL and React. Then run `npx playwright test e2e --workers=1 --timeout=180000`. These tests update the account’s practice history. The complete suite needs the compiler worker and Groq.

[Deployment checks](.github/workflows/check.yml) · [Monitoring guide](monitoring/README.md) · [Compiler setup](https://github.com/anupkr11/EduTech_Backend/tree/main/runner)

---

Built by **Anup Kumar** · [GitHub](https://github.com/anupkr11) · [LinkedIn](https://www.linkedin.com/in/anup-kumar-06186b20b/)
