import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Code2, Copy, FileText, Grid3x3, Scale, Settings, AlertTriangle, Check } from 'lucide-react';
import prompt from '@/content/master-prompt.txt?raw';
import { PortalPage } from '@/components/shell';
import { Badge, Button, Card, PageHeader, SandboxBadge, SectionTitle, Tabs } from '@/components/ui';

type Tab = 'user' | 'admin' | 'api' | 'matrix' | 'decisions' | 'limits' | 'prompt' | 'glossary';

type Cap = 'Live and tested' | 'Sandbox' | 'Simulated' | 'Planned' | 'Not verified';
const CAP_TONE: Record<Cap, 'emerald' | 'teal' | 'blue' | 'violet' | 'amber'> = { 'Live and tested': 'emerald', Sandbox: 'teal', Simulated: 'blue', Planned: 'violet', 'Not verified': 'amber' };

const MATRIX: [string, Cap, string][] = [
  ['Planning engine (topological sort, loops, status, lanes, key path, priorities, versions, diff)', 'Live and tested', 'Unit tests in src/lib/planning/planning.test.ts'],
  ['Impact Engine (budget, job offer, new city, family)', 'Live and tested', 'Unit tests; progress is preserved'],
  ['Roadmap generation (Canada 30, UK 10, Germany 10 templates)', 'Live and tested', 'Country rules never shared — tested'],
  ['Graph and checklist views, task drawer', 'Live and tested', 'Built and checked in a browser'],
  ['Story Mode (17 steps)', 'Live and tested', 'Runs fully in the browser'],
  ['Compliance checks, maskPII, injection detector', 'Live and tested', 'Unit tests in src/lib/ai/ai.test.ts'],
  ['Evaluation suite — 9 automated tests', 'Live and tested', 'Run in browser at /admin/evals'],
  ['Evaluation — cross-session access', 'Not verified', 'Needs a live database with RLS'],
  ['Assistant in practice mode (rules + saved guidance)', 'Sandbox', 'Labelled “Practice mode” in the UI'],
  ['Orchestrator Edge Function + Lovable AI gateway', 'Not verified', 'Code in supabase/functions/orchestrator; not deployed from this build'],
  ['Postgres schema, RLS policies, cycle trigger', 'Not verified', 'SQL in supabase/migrations; not applied to a live project'],
  ['Portals, referrals, consents, reviews', 'Simulated', 'Fictional organisations; state in your browser'],
  ['Job matching and candidate ranking', 'Simulated', 'Fictional jobs and candidates; fairness test is live'],
  ['Document translation', 'Simulated', 'Fixed unofficial samples; never certified'],
  ['Hosting region / data residency', 'Not verified', 'Shown as “Not verified” on /data'],
  ['Real provider integrations, certified translation, embeddings, SSO', 'Planned', 'P2 — documented only'],
];

const DECISIONS = [
  'Lovable Cloud and its AI gateway are not available in this build environment. The app runs fully in the browser; the Edge Function and SQL are included and marked “Not verified”.',
  'shadcn/ui components are written locally in the same style (Button, Card, Badge, Tabs, Drawer, Modal) because the CLI was not used.',
  'Plan state lives in Zustand persisted to localStorage, seeded from /src/seed. Reset demo clears it.',
  'Archived prerequisites stop blocking their dependants: archived means “no longer needed”.',
  'Priority recalculation raises steps on the key path, steps that unlock 3+ others, and near deadlines. Template priority is the floor.',
  'Life-change priority rules are written per country module (Canada, UK, Germany) so no country reuses another’s rules.',
  'Practice-mode answers come from fixed guidance per topic plus knowledge-base search. They never claim to be live AI.',
  'Effort days, costs and rents are illustrative and labelled so. No fees, thresholds or processing times are stated anywhere.',
  'Knowledge-base links use only the five allowed official entry points.',
  'Demo personas (Nadia, Carlos, Li Wei) have names for storytelling; the profile model itself stores no name or email.',
  'The Pathway Simulator previews impact only for the current destination; changing country is done on Home so plans never mix countries.',
  'Recruiter introductions need candidate consent and an admin approval in the review queue.',
  'Review decisions wait five seconds so the reviewer can undo them. The local build uses browser storage and the hosting and live backend checks remain separate.',
];

const LIMITS = [
  'No live AI: answers come from saved guidance and rules (practice mode).',
  'No live database: all data is in your browser and is fictional.',
  'Translations are unofficial and limited to built-in samples.',
  'UK and Germany modules are lighter: 10 templates each and fewer sources.',
  'Not legal, immigration, financial or employment advice.',
  'Does not decide eligibility, equivalency or visa outcomes — ever.',
  'Hosting region and certifications are not verified or claimed.',
];

export default function Docs({ initialTab }: { initialTab?: Tab }) {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? initialTab ?? 'user';
  const [copied, setCopied] = useState(false);
  return (
    <PortalPage>
      <PageHeader eyebrow={<SandboxBadge />} title="Documentation" subtitle="Guides, the Edge Function reference, an honest capability matrix and the master prompt." />
      <Tabs
        className="mb-6"
        value={tab}
        onChange={(v) => setParams({ tab: v })}
        tabs={[
          { id: 'user', label: 'User guide', icon: <BookOpen className="h-4 w-4" /> },
          { id: 'admin', label: 'Admin guide', icon: <Settings className="h-4 w-4" /> },
          { id: 'api', label: 'Edge function', icon: <Code2 className="h-4 w-4" /> },
          { id: 'matrix', label: 'Capabilities', icon: <Grid3x3 className="h-4 w-4" /> },
          { id: 'decisions', label: 'Decisions', icon: <Scale className="h-4 w-4" /> },
          { id: 'limits', label: 'Limitations', icon: <AlertTriangle className="h-4 w-4" /> },
          { id: 'glossary', label: 'Glossary', icon: <BookOpen className="h-4 w-4" /> },
          { id: 'prompt', label: 'Master prompt', icon: <FileText className="h-4 w-4" /> },
        ]}
      />

      {tab === 'user' && <Card className="mb-4"><SectionTitle>Start here</SectionTitle><div className="flex flex-wrap gap-4 text-sm font-semibold text-teal-800"><Link to="/demo-user">Play the story</Link><Link to="/app">Open Home</Link><Link to="/pitchdeck">See the pitch deck</Link></div></Card>}
      {tab === 'glossary' && <div className="grid gap-4 sm:grid-cols-2">{[['Step dependency','An earlier step you need to finish first.'],['Key path','The longest chain of linked steps in your plan.'],['Consent','Your permission to share specific information with one recipient for a set time.'],['Practice mode','Answers use saved guidance and rules.'],['Referral','A request for help from a provider.'],['Row-level security','Database rules that limit which records an account can read or change.']].map(([title,description])=><Card key={title}><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-slate-700">{description}</p></Card>)}</div>}
      {tab === 'user' && (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['1. Start', 'Open the app. A demo profile is loaded. Pick another profile or destination on Home.'],
            ['2. Your next step', 'Home shows one big next step. Open it to see why it matters and what it unlocks.'],
            ['3. My Plan', 'Map view shows the order of steps left to right. Checklist view groups them by stage. Both stay in sync.'],
            ['4. Life changes', 'Click “What if life changes?”. Review every change and the reason. Accept or keep your plan.'],
            ['5. Ask HorizonOS', 'Ask questions. Answers show sources, limits and “Why this?”. Legal questions go to a person.'],
            ['6. Services', 'Nine services, each linked to your plan: case, jobs, credentials, language, housing, benefits, documents, interview, community.'],
            ['7. Referrals', 'Ask an organisation for help. Choose exactly which fields to share, and for how long. Withdraw any time.'],
            ['8. Privacy', 'See, edit, download or delete everything that is remembered.'],
          ].map(([t, d]) => <Card key={t} className="p-5"><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></Card>)}
        </div>
      )}

      {tab === 'admin' && (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ['Switch portals', 'Use “View as” in the top bar. This changes the view only and never grants access.'],
            ['Admin console', 'KPIs, agent activity, knowledge base (mark sources stale), review queue, referrals, audit trail and health.'],
            ['Evaluations', 'Run the suite at /admin/evals. Results show expected, observed, status, type and time.'],
            ['Audit report', '/audit builds a scorecard from live state. Download JSON or print.'],
            ['Connect a backend', 'Apply supabase/migrations, deploy supabase/functions/orchestrator, set LOVABLE_API_KEY on the server, and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY for the web app.'],
            ['Reset', 'Reset demo (top bar) returns everything to the seeded state.'],
          ].map(([t, d]) => <Card key={t} className="p-5"><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></Card>)}
        </div>
      )}

      {tab === 'api' && (
        <Card>
          <SectionTitle action={<Badge tone="amber">Not verified — not deployed from this build</Badge>}>POST /functions/v1/orchestrator</SectionTitle>
          <div className="space-y-4 text-sm text-slate-700">
            <p>Input (validated with Zod): <code className="rounded bg-slate-100 px-1">query</code>, <code className="rounded bg-slate-100 px-1">country</code>, <code className="rounded bg-slate-100 px-1">profile_snapshot</code> (occupation, stage, language level, budget, regulated, skills), <code className="rounded bg-slate-100 px-1">active_tasks</code> (titles).</p>
            <p>Pipeline: classify intent → full-text search of knowledge_sources → select up to 2 specialist agents → call the AI gateway (20 s timeout, 1 retry) → Zod-validate each output → merge (lowest confidence wins, review flag sticks) → Trust & Compliance checks → response.</p>
            <p>Output: <code className="rounded bg-slate-100 px-1">{'{ outputs: AgentOutput[] }'}</code> where each has agent_id, intent, summary, actions[], source_ids[], limitations, confidence (high / medium / low), review_required, task_changes[].</p>
            <p>Safety: 20 requests per minute per session; masked logging; safe error messages; secrets only in server environment variables.</p>
            <p>Fallback: if the call fails or returns invalid output, the web app uses practice mode and labels every answer so.</p>
          </div>
        </Card>
      )}

      {tab === 'matrix' && (
        <Card>
          <SectionTitle>Capability matrix</SectionTitle>
          <div className="mb-4 flex flex-wrap gap-2">{(Object.keys(CAP_TONE) as Cap[]).map((c) => <Badge key={c} tone={CAP_TONE[c]}>{c}</Badge>)}</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <tbody>{MATRIX.map(([f, c, n]) => <tr key={f} className="border-t border-slate-100 align-top"><td className="py-2 pr-3 font-medium text-navy-800">{f}</td><td className="py-2 pr-3"><Badge tone={CAP_TONE[c]}>{c}</Badge></td><td className="py-2 text-slate-500">{n}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'decisions' && (
        <Card>
          <SectionTitle>Decisions made during the build</SectionTitle>
          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">{DECISIONS.map((d) => <li key={d}>{d}</li>)}</ol>
        </Card>
      )}

      {tab === 'limits' && (
        <Card>
          <SectionTitle>Limitations</SectionTitle>
          <ul className="space-y-2 text-sm text-slate-700">{LIMITS.map((d) => <li key={d} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />{d}</li>)}</ul>
        </Card>
      )}

      {tab === 'prompt' && (
        <Card>
          <SectionTitle action={<Button size="sm" variant="secondary" onClick={() => { navigator.clipboard.writeText(prompt).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? 'Copied' : 'Copy'}</Button>}>Master prompt v2.2 (exact text)</SectionTitle>
          <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap rounded-xl bg-navy-900 p-5 font-mono text-xs leading-relaxed text-navy-50">{prompt}</pre>
        </Card>
      )}
    </PortalPage>
  );
}
