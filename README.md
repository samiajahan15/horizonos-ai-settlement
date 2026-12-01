# HorizonOS AI — Beyond Borders. Beyond Arrival.

An AI-native **Immigrant Success Operating System**: one adaptive settlement plan across nine services
(case management, jobs, credentials, ESL, housing, benefits, translation, interview prep, community),
with a deterministic planning engine, an Impact Engine for life changes, orchestrated AI agents with a
compliance check, user-owned memory, and consented hand-offs to attorneys, nonprofits and recruiters.

> **Sandbox / Simulated.** All people, organisations, cases and jobs are fictional. General information, not legal advice.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # planning + AI-safety unit tests (vitest)
npm run typecheck
npm run build      # outputs dist/ (static; SPA fallback via public/_redirects or vercel.json)
```

Open `/demo-user` and press **Play the story** for the 60-second walkthrough.

## What is real and what is simulated

| Capability | Status |
| --- | --- |
| Planning engine (Kahn sort, loop rejection naming the loop, status derivation, lanes, key path, downstream impact, priority recalculation, versions + diff) | Live and tested |
| Impact Engine (budget drop, job offer, new city, family joins) — preserves completed steps | Live and tested |
| Country modules: Canada/Ontario 30 templates, UK 10, Germany 10; rules never shared | Live and tested |
| Compliance checks, `maskPII()`, document-injection detector, evaluation suite (9 automated) | Live and tested |
| Assistant | Sandbox — **practice mode** (rules + saved guidance) unless a backend is configured |
| Orchestrator Edge Function (`supabase/functions/orchestrator`) + Lovable AI gateway | Not verified — written, not deployed |
| Postgres schema, RLS, cycle trigger (`supabase/migrations`) | Not verified — written, not applied |
| Portals, referrals, consents, reviews, job matching, translations | Simulated (fictional data, browser state) |
| Hosting region | Not verified |
| Real integrations, certified translation, embeddings, SSO | Planned (P2) |

## Structure

```
src/lib/planning     deterministic engine (graph.ts, generate.ts, impact.ts) + tests
src/lib/ai           schema (Zod), compliance + maskPII, orchestrator with practice fallback + tests
src/countries        typed country modules (templates, sources, impact rules, coverage limits)
src/seed             personas, knowledge base (30 records), providers, jobs, candidates, referrals, audit
src/store            Zustand store persisted to localStorage (per browser)
src/pages            app/*, portals/*, gov/* (data, security, architecture, audit, docs, slides)
src/content          master-prompt.txt (shown verbatim at /docs → Master prompt and /prompt)
supabase/            migrations (schema + RLS), functions/orchestrator, seed.sql (generated)
```

## Connecting a backend (optional)

1. Apply `supabase/migrations/*.sql`, then `supabase/seed.sql` (regenerate with `npx vite-node scripts/gen-seed-sql.ts`).
2. Deploy `supabase/functions/orchestrator` with server env vars `LOVABLE_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the web app (see `.env.example`).

Without these, every route still works; the assistant says it is in practice mode.

## Business model

Free for immigrants. Paid workspaces for professionals and agencies. We never sell data.

## Decisions and limitations

See `/docs` → *Decisions* and *Limitations* in the running app.
