# Orbit: career guidance for students

**Live app: https://infriqa-hackathon.onrender.com** (free hosting: the first visit after idle takes about 30 seconds to wake)

Orbit helps a student answer "what should I become, and what do I do next?". It ranks careers by fit, shows the skill gaps for the chosen career, builds a step-by-step project roadmap, sets exams from the student's own goal, and tracks progress. An AI study buddy (Google Gemini) answers doubts and reads uploaded photos, PDFs and text files.

## Problem and solution

Students pick careers from hearsay and then do not know which skills to learn first. Orbit turns that into a plan:

1. **Explore:** careers ranked by fit with the student's interests, work style and skills, with the reasons shown (not a black box).
2. **Assess:** rate skills honestly or check them with a short quiz.
3. **Plan:** gaps for the chosen career become a roadmap of milestones and projects.
4. **Test and track:** exams built from the goal and the gaps, streaks, charts, and a printable portfolio.
5. **Ask:** a docked AI chat (about one fifth of the screen) for study doubts, with file, photo and voice input.

Everything works without an account (progress stays in the browser). Signing in adds sync across devices and the AI chat.

## Architecture

```mermaid
flowchart LR
  B["Browser: static HTML/CSS/JS, no framework"] -->|same-origin API| S["Node.js server"]
  B --> E["Rule-based career engine, guest progress in localStorage"]
  S --> A["Auth: scrypt passwords, sessions, email verification"]
  S --> D[("SQLite: encrypted profile and progress")]
  S --> L["Limits: per-IP, per-user and daily AI budgets"]
  S -->|server-side key| G["Google Gemini API"]
  S --> M["SMTP: confirmation emails"]
  S --> H["/healthz and /api/status"]
```

- **Frontend:** plain JS modules. Strict CSP (no inline script or style), dark theme, an animated scroll-driven intro, a logo ring that spins on scroll, a docked chat panel.
- **Backend:** `server.js` plus `lib/` (auth, db, crypto, ai, mail, rate limits). Dependencies are kept minimal. Gemini is called with `fetch`, with no SDK.
- **AI:** the key stays on the server. Inputs are size-limited (files, text length, turns). Replies are bounded. Free-tier "busy" (429) and blocked-content answers are handled with plain messages.
- **Data:** profile, progress and email are encrypted at rest with `ORBIT_DATA_KEY`.

## Design, Build, Operate

| Pillar | What is in this repo |
|---|---|
| Design | Architecture above; explainable scoring engine in `lib/`; security model (CSP, encrypted storage, bounded AI inputs). |
| Build | Node 22 server, 15 pages, Gemini integration with structured output, file upload to the AI. CI on every push: unit and security tests, plus browser tests in Chromium, Firefox and WebKit with accessibility checks (axe) and a 390 px mobile check. |
| Operate | `/healthz` liveness probe, `/api/status` readiness flags, rate limits, per-user and global daily AI budgets (`ORBIT_AI_USER_DAILY`, `ORBIT_AI_DAILY_LIMIT`), mail budgets, production refuses to start without `ORBIT_DATA_KEY`. |

### Operational measurements

Measured on a production-mode build in a development sandbox, not on the live host:

| Check | Result |
|---|---|
| Server cold start to first healthy response | about 0.13 s |
| Home page load in a real browser (DOMContentLoaded / load) | 0.16 s / 0.23 s |
| Slow main-thread tasks during first load | none |
| Largest script (gzip) | about 8 KB |
| `npm audit` (production dependencies) | 0 vulnerabilities |

Live-host latency, error rate and Gemini usage are not recorded here yet. Record them from the host's metrics and add them before submitting.

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm install
npm start
```

Open `http://localhost:3000`. The demo works without secrets. To enable AI, get a free key at https://aistudio.google.com/apikey and put `GEMINI_API_KEY=...` in a `.env` file next to `server.js` (git ignores it; `npm start` loads it). Free-tier requests may be used by Google to improve its products, so tell students not to share private data. Never put secrets in browser code or commit them. For account features, configure `ORBIT_DATA_KEY` and an SMTP provider; see `.env.example`.

## Quality checks

```sh
npm test
npm run test:e2e
python3 tools/intro-check.py http://localhost:3000   # opening sequence (server must be running)
```

GitHub Actions runs unit/security checks and browser tests on pushes and pull requests.

## Deploy

The live app runs the full Node server on Render (free plan, deploying a branch of this repo). On the free plan the site sleeps when idle and the database is erased on each restart, so use a paid persistent disk for real users.

Set these environment variables on the host (never commit them):

| Variable | Purpose |
|---|---|
| `NODE_ENV=production`, `NODE_VERSION=22`, `TRUST_PROXY=1` | production mode behind the host's proxy |
| `BASE_URL` | the public address, such as `https://infriqa-hackathon.onrender.com` (used in email links) |
| `ORBIT_DATA_KEY` | 64 hex characters that encrypt stored data. Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Never change it after users sign up. |
| `GEMINI_API_KEY` | free key from https://aistudio.google.com/apikey |
| `SMTP_URL` | needed for sign-up in production, for example `smtps://name%40gmail.com:APP_PASSWORD@smtp.gmail.com:465` |

Build command `npm ci`, start command `npm start`, health check path `/healthz`. `/healthz` shows the process is up. `/api/status` shows whether AI and email are configured.

## Hackathon provenance

Orbit existed before the Infriqa challenge ([original project](https://github.com/111Reihan/Orbit)). This repository is the hackathon working copy. Work done during the event: the new scroll-driven opening and merged look, the orbit logo ring, top-right profile menu, docked AI study buddy with file upload, the switch to the free Gemini API, hardened tests and CI across three browsers, and the production deployment. Git history shows the dates.

The AI study buddy is one assistant, not a multi-agent system.
