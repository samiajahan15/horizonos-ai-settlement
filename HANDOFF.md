# HorizonOS AI — Handoff for the next Claude Code session

Paste this file (or point Claude at it) to continue the work. It describes what exists, how it fits
together, what was verified, and what is left.

## 1. What this is

HorizonOS AI is an "Immigrant Success Operating System" built from a master prompt (v2.2, stored verbatim in
`src/content/master-prompt.txt`). The app is one adaptive settlement plan across nine services: case
management, jobs, credentials, ESL, housing, benefits, document translation, interview prep and community.
It has a deterministic planning engine, an Impact Engine for life changes, orchestrated AI agents with a
compliance check, user-owned memory, and consented hand-offs to Attorney, Nonprofit and Recruiter portals.
There are also Admin and Auditor views.

All data is synthetic. Every route works with no sign-up and no backend.

## 2. Stack

- React 18 + Vite 5 + TypeScript (strict) + Tailwind 3
- shadcn-style primitives written by hand in `src/components/ui/index.tsx` (no shadcn CLI)
- lucide-react, @xyflow/react (plan graph), Recharts, Zod, Zustand (persisted to localStorage)
- Vitest for unit tests
- `supabase/` holds the backend code for Lovable Cloud: an Edge Function and a SQL schema with
  row-level security (RLS). **This code is written but has never been deployed or run.**

## 3. Commands

```bash
npm install
npm run dev         # http://localhost:5173
npm test            # 34 tests (planning + AI safety); all pass
npm run typecheck   # clean
npm run build       # dist/ ; clean
npx vite-node --config vite.config.ts scripts/gen-seed-sql.ts   # regenerate supabase/seed.sql from TS seed
```

## 4. Folder map

```
src/lib/planning/      CORE. Deterministic, unit-tested.
  types.ts             Task, Profile, CountryModule, ImpactRule, PlanDiff…
  graph.ts             Kahn topoSort, findCycle/CycleError (names the loop), deriveStatuses,
                       blockedBy, parallelLanes, criticalPath, downstream, recalcPriorities,
                       nextSteps, diffPlans, completeTask
  generate.ts          generateRoadmap(profile, countryModule) — template selection by profile rules
  impact.ts            proposeImpact (budget_drop | job_offer | new_city | family_joins),
                       proposeProfileSwitch (simulator). Completed steps always preserved; dropped → archived
  planning.test.ts     22 tests
src/countries/         canada.ts (30 templates, Ontario), uk-germany.ts (10 + 10), index.ts (money())
                       Each module has its own impactRules; never shared across countries (tested)
src/lib/ai/
  schema.ts            Zod AgentOutputSchema / OrchestratorInputSchema (shared with edge function)
  compliance.ts        maskPII, checkCompliance (fake citations, guarantee phrases, PII, consent,
                       protected attributes, low confidence, legal topic), detectInjection
  orchestrator.ts      classify → retrieve KB → select agents (max 2) → live call (20 s, 1 retry) or
                       PRACTICE MODE → Zod validate → merge → compliance last; rate limit 20/min
  ai.test.ts           12 tests
src/lib/               matching.ts (fair job matching; protected fields excluded), consent.ts (canShare),
                       rbac.ts (demo RBAC vs serverCan), evals.ts (10 eval cases), metrics.ts, star.ts
                       (STAR interview feedback), areas.ts (fixed icon/colour per service area)
src/seed/              personas.ts (Nadia/Canada, Carlos/UK, Li Wei/Germany), knowledge.ts (30 KB records,
                       only 5 allowed official URLs, searchKnowledge), world.ts (12 providers,
                       6 professionals, 12 jobs, 10 candidates, 12 referrals, 150 audit events),
                       documents.ts (5 sample docs incl. a prompt-injection sample)
src/store/index.ts     Single Zustand store (key "horizonos-demo-v1"): profile, tasks, versions,
                       pendingImpact, memory layers, consents, referrals, reviews, intros, audit,
                       agentRuns, evals, chat + all actions (completeTask, proposeChange, acceptImpact,
                       createReferral, grantReferralConsent, withdrawConsent, advanceReferral,
                       decideReview, requestIntro, consentIntro, recordRuns, exportData, reset…)
src/components/        shell.tsx (SiteShell/AppLayout, role switcher, Reset demo, toaster),
                       task.tsx (TaskDrawer/TaskRow), impact.tsx (global ImpactView + LifeChangeDialog),
                       ai.tsx (AIAnswer, SourceLink, AgentTimeline), consent.tsx, referral.tsx,
                       portal.tsx (ReviewQueue), diagram.tsx (SVG box diagrams), linked.tsx,
                       story.tsx (Story Mode: 17 STEPS + StoryRunner)
src/pages/             Landing, DemoUser, NotFound, app/* (Home, Roadmap, Assistant, Services, Career,
                       Language, HousingBenefits, Documents, Community, Case, Simulator, Referrals,
                       Privacy), portals/* (Attorney, Nonprofit, Recruiter, Admin, Evals),
                       gov/* (Data, Security, Architecture, Audit, Docs, Slides)
supabase/              migrations/…_horizonos_schema.sql (12 tables + staff_roles, RLS, cycle trigger),
                       functions/orchestrator/index.ts (Deno; Lovable AI gateway), seed.sql (generated)
netlify.toml, vercel.json, public/_redirects   SPA hosting configs
```

## 5. Routes (all checked, no console errors)

`/`, `/app`, `/app/roadmap`, `/app/assistant`, `/app/services`, `/app/career` (?tab=jobs|credentials|interview),
`/app/language`, `/app/housing-benefits` (?tab=housing|benefits), `/app/documents`, `/app/community`,
`/app/case`, `/app/simulator`, `/app/referrals`, `/app/privacy`, `/demo-user`, `/demo-admin`, `/attorney`,
`/nonprofit`, `/recruiter`, `/admin` (?tab=overview|agents|kb|reviews|referrals|audit|health),
`/admin/evals`, `/data`, `/security`, `/architecture`, `/presentation` (8 slides), `/pitchdeck` (12),
`/audit`, `/docs` (?tab=user|admin|api|matrix|decisions|limits|prompt), `/prompt`,
`/documentation` (redirects to /docs), and a 404 page for unknown routes.

## 6. Verified vs not verified

| Item | Status |
| --- | --- |
| Type-check, build, 34 unit tests | Pass |
| All routes on desktop; no horizontal overflow at 375 px | Checked in browser |
| Story Mode, all 17 steps with spotlight | Played end to end |
| Task completion, unlock toast, Impact view, assistant (practice mode) | Checked by hand |
| `/prompt` text equals master-prompt.txt (14,964 chars) | Checked |
| Evals: 9 automated pass; cross-session = "not executed" (needs a live DB) | Honest by design |
| Edge Function, SQL/RLS, Lovable AI gateway | **Not deployed, not verified** |
| GitHub push / Netlify deploy | **Not done** (user chose not to push to GitHub) |
| Hosting region | Shown as "Not verified" on /data |

## 7. Decisions already made (also listed in /docs → Decisions)

- No Lovable Cloud was available here, so the app runs fully in the browser. The assistant uses a labelled
  "Practice mode: answers come from saved guidance".
- Archived prerequisites no longer block the steps that depend on them.
- Priority recalculation raises a step if it is on the critical path, unlocks 3 or more steps, or has a
  deadline within 14 or 45 days. The template priority is the minimum.
- Life-change rules are defined per country module.
- Costs, rents and effort days are illustrative and labelled that way. No fees, thresholds or processing
  times appear anywhere.
- Recruiter introductions need the candidate's consent and then an admin's approval in the review queue.
- On phones, My Plan opens as the checklist by default. The graph view is used at 640 px and wider.
- The simulator can preview impact only for the current destination country.

## 8. Gotchas found during the build

- **Keep `useEffect` bodies as blocks.** An expression-bodied effect such as
  `useEffect(() => window.scrollTo(0,0))` crashed the minified build on route change with
  "n is not a function".
- `useNavigate()` returns a new function after every navigation. StoryRunner stores it in a ref so its
  effect doesn't re-run and cancel the spotlight.
- The spotlight uses `outline`, not a Tailwind `ring`, because the pulse animation overrides `box-shadow`.
- `.gitattributes` forces LF line endings so the master prompt stays exact. Don't remove it.
- On this machine the Claude app's dev-server launcher couldn't see the project files (sandboxed path).
  Run `npx vite preview --port 4173` yourself and attach to that instead.

## 9. Next steps (suggested)

1. **Deploy to Netlify.** `netlify.toml` is ready (build: `npm ci && npm test && npm run build`, publish:
   `dist`, SPA redirect). Without GitHub, there are two options:
   - Run `npx netlify-cli login`, then `npx netlify-cli deploy --prod --dir=dist` (the user does the login).
   - Or drag the `dist/` folder onto app.netlify.com/drop.
2. **Optional backend.** Apply `supabase/migrations`, then `supabase/seed.sql`. Deploy
   `supabase/functions/orchestrator` with `LOVABLE_API_KEY`, `SUPABASE_URL` and
   `SUPABASE_SERVICE_ROLE_KEY`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Then run the
   cross-session RLS eval for real and update the capability matrix in `src/pages/gov/Docs.tsx`.
3. **P1 work from the prompt.** Deepen the UK and Germany modules (more templates and sources), add German
   ESL exercises, and add richer analytics.
4. **Keep it honest.** Only change a capability-matrix row (in `/docs` and the README) after the thing is
   actually verified.

## 10. Git

There is a local repo on branch `main` with 3 commits: the app build, the LF line-ending rule and the
Netlify config. It has no remote.

11. Local portal improvements
This permanent copy comes from the Claude workspace that served localhost:4173.
The Attorney and Admin review queues have Pending and Decided filters.
The provider views check active consent for the exact referral and recipient before showing referral details or counting the referral.
Fictional seeded referrals remain visible in their demo portal. Legal clinic referrals are excluded from the nonprofit queue.
The store rechecks consent before approving an interview introduction. A withdrawn or expired consent cannot be used to approve it.
Regression coverage is in src/lib/consent.test.ts. These are browser demo rules. Backend verification is tracked separately.
This copy contains no Git remote. Use npm run preview -- --port 4174 after building.

12. v3 local build
The master prompt now matches the supplied v3.0 text. The header and footer share four navigation groups, and inner pages show breadcrumbs. Docs includes a glossary.
Story Mode has an opt-in Voice control. It uses an installed English device voice, and pauses or cancels speech when the story pauses or closes.
The browser and Edge source share a personal-information masker. Browser tests and live database tests are reported separately.
Review decisions wait five seconds before being applied. Revise and Reject need a reason. The provider queue uses active consent and country scope; the examples include expired and withdrawn consent.
The app, admin and audit reuse the same metrics calculation. Unchanged plans do not add versions.
Run npm run typecheck, npm test, npm run build, and npm run preview -- --port 4174 for the local project. Live Lovable Cloud, RLS, and the Edge Function still need a configured environment to verify.
