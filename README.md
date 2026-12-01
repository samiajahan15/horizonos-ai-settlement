# HorizonOS AI

HorizonOS AI is a public synthetic settlement sandbox. The React/Vite workspace uses Zustand browser storage, a deterministic TypeScript dependency planner, React Flow for the graph, and Recharts for scenario timelines.

## Run locally

```sh
npm ci
npm run check
npm test
npm run build
npm run dev
```

Direct URLs require a hosting fallback to index.html. Curated Mode has no environment variables or secrets. Live identity, Lovable Cloud and the AI gateway are not verified or enabled in the browser sandbox. Hosting region is unverified.

## Explore

Start at /app or /demo-user. The four workspaces are /app, /attorney, /nonprofit and /recruiter. Administration and oversight are at /admin, /admin/evals and /audit. Documentation is at /docs, /data, /security and /architecture. The two slide decks are at /presentation and /pitchdeck.

All personas, providers, jobs, applications and events are fictional. Browser-local consent and role switching demonstrate workflows. Never enter sensitive or real personal information. Official source links are reference entry points. General information, not legal advice.

See backend/README.md for the unverified Lovable Cloud starter, its environment variables, and deployment gaps.

## v2.2 Story Mode

Play the approximately one-minute story at /demo-user. It updates sample browser data and visits the corresponding screens. The audit can be downloaded after the last scene. The exact v2.2 brief is embedded from src/content/master-prompt.txt. This release uses custom Tailwind components and Practice mode without a live AI connection.
