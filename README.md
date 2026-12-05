# Orbit — Career guidance for students

Orbit helps students explore careers, identify skill gaps, build a learning roadmap, and track progress. It is based on the pre-existing [Orbit project](https://github.com/111Reihan/Orbit); this repository is the Infriqa hackathon working copy. Keep that provenance clear in the final submission and describe which work was completed during the event.

## Product

- Explainable career-fit scores based on interests, work style, and skills.
- Skill assessments, personalized exams, gap analysis, project roadmap, and progress tracking.
- Optional Gemini-powered career coaching and study-doubt chat (free Google AI Studio key); rule-based functionality remains available without an API key.
- Guest demo mode and optional encrypted accounts with synchronized progress.
- Responsive, accessible pages and a printable project portfolio.
- An animated opening (starfield, cloud sea, ORBIT wordmark; scroll or click to fly through the O into the app) shown once per session, skipped for reduced motion and automated browsers, plus hover/press/ripple feedback on all buttons.
- A no-sign-in interactive coach demo at `/demo.html`, with animated replies, sample prompts, and a direct route into onboarding.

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

## Deploy and operate

The included Vercel config deploys the static guest demo. The full Node server (accounts and AI coach) needs a Node host with persistent storage and environment secrets. The server exposes `GET /healthz` as a minimal liveness probe. Do not treat a healthy process as proof that AI or email providers are available; `/api/status` exposes only the app's existing minimal readiness flags.

For the hackathon, deploy the full app on Infriqa, configure secrets there, and capture deployment, health, latency/error, and AI usage/cost evidence during the demo. The repository itself does not claim an Infriqa deployment or measured production results until those have actually been recorded.

## Architecture

```text
Browser (static HTML/CSS/JS)
  ├── Rule-based career engine and local guest progress
  └── Same-origin API
        ├── Node.js HTTP server: security headers, auth, rate limits
        ├── SQLite: encrypted account profile/progress and usage budgets
        └── Optional Gemini API proxy (server-side key; bounded inputs)
```

The AI coach is a single optional assistant, not a multi-agent system. If entering the Agentic AI track, add and document a real multi-agent workflow before claiming that category.

## Hackathon provenance

Orbit existed before the Infriqa challenge. This copy preserves the original product and its tests. Record new work, architecture decisions, deployments, operational measurements, and demo footage separately so reviewers can distinguish the starting point from hackathon progress. Follow organizer rules for previously built projects.
