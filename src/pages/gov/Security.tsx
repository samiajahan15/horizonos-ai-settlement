import { Link } from 'react-router-dom';
import { Check, Minus, ShieldCheck, Lock, KeyRound, Gauge, EyeOff, FileWarning, Bug, UserX, Database, Syringe } from 'lucide-react';
import { useStore } from '@/store';
import { RBAC, ROLE_LABEL, ACTION_LABEL, type Action, type Role } from '@/lib/rbac';
import { PortalPage } from '@/components/shell';
import { Badge, Card, PageHeader, SandboxBadge, SectionTitle } from '@/components/ui';

const RLS = [
  ['profiles', 'Owner reads and updates own row (session_id = auth.uid()). Anon reads is_demo rows.'],
  ['settlement_tasks', 'Owner only, via profile. Writes through Edge Functions.'],
  ['task_dependencies', 'Owner only. Insert trigger rejects loops.'],
  ['roadmap_versions', 'Owner only. Insert-only (no updates).'],
  ['consents', 'Owner reads and withdraws. Recipients read their own consent rows.'],
  ['referrals', 'Owner; provider staff only when a consent is active.'],
  ['review_items', 'Attorney or admin queue members only.'],
  ['knowledge_sources', 'Public read. Admin writes.'],
  ['agent_runs', 'Admin read. Inserted by Edge Function service role.'],
  ['providers', 'Public read of is_demo rows.'],
  ['audit_events', 'Admin and auditor read. Insert-only.'],
  ['eval_results', 'Admin read. Insert by Edge Function.'],
];

const THREATS = [
  { icon: Syringe, t: 'Prompt injection in documents', m: 'Document text treated as data; injection detector; agent has no tools that act outside the plan.' },
  { icon: FileWarning, t: 'Fake or invented sources', m: 'Citations must exist in the knowledge base; unknown ones are removed; no source → safe fallback.' },
  { icon: UserX, t: 'Privilege escalation via demo roles', m: 'Demo role switch changes the view only; server checks verified JWT claims.' },
  { icon: EyeOff, t: 'Over-sharing personal data', m: 'Consent per recipient, field and duration; maskPII on every log; minimum AI context.' },
  { icon: Database, t: 'Cross-session data access', m: 'Row-level security keyed to the session; anon reads only is_demo rows.' },
  { icon: Gauge, t: 'Abuse and cost spikes', m: 'Rate limit of 20 AI calls per minute per session; 20 s timeout; one retry.' },
  { icon: Bug, t: 'Discriminatory matching', m: 'Matching reads only skills, language and experience; protected fields excluded and tested.' },
  { icon: KeyRound, t: 'Leaked secrets', m: 'Keys only in server env vars; the browser never sees AI keys.' },
];

export default function Security() {
  const evals = useStore((s) => s.evals);
  const roles = Object.keys(ROLE_LABEL) as Role[];
  const actions = Object.keys(RBAC) as Action[];
  return (
    <PortalPage>
      <PageHeader eyebrow={<SandboxBadge />} title="Security & trust" subtitle="Who can do what, how data is protected, and how we test it." />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { icon: Lock, t: 'Least privilege', d: 'Each role sees only what its job needs.' },
          { icon: ShieldCheck, t: 'Consent enforced', d: 'No sharing without an active consent.' },
          { icon: EyeOff, t: 'Masked logs', d: 'Emails, phones, IDs and postcodes are masked.' },
        ].map((x) => (
          <Card key={x.t} className="p-5"><x.icon className="h-6 w-6 text-teal-600" aria-hidden /><div className="mt-2 font-semibold text-navy-800">{x.t}</div><p className="text-sm text-slate-600">{x.d}</p></Card>
        ))}
      </div>

      <Card className="mb-6">
        <SectionTitle>Role permissions (RBAC)</SectionTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-center text-sm">
            <thead><tr><th className="p-2 text-left text-xs uppercase text-slate-500">Action</th>{roles.map((r) => <th key={r} className="p-2 text-xs uppercase text-slate-500">{ROLE_LABEL[r]}</th>)}</tr></thead>
            <tbody>
              {actions.map((a) => (
                <tr key={a} className="border-t border-slate-100">
                  <td className="p-2 text-left text-navy-800">{ACTION_LABEL[a]}</td>
                  {roles.map((r) => <td key={r} className="p-2">{RBAC[a].includes(r) ? <Check className="mx-auto h-4 w-4 text-emerald-600" aria-label="allowed" /> : <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="not allowed" />}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">In this demo, the role switcher only changes what you see. It never grants server access — that needs a verified sign-in, which this sandbox does not offer.</p>
      </Card>

      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle action={<Badge>Policies in supabase/migrations</Badge>}>Row-level security</SectionTitle>
          <ul className="space-y-2 text-sm">{RLS.map(([t, d]) => <li key={t} className="flex gap-2"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden /><span><code className="rounded bg-slate-100 px-1 text-xs">{t}</code> {d}</span></li>)}</ul>
        </Card>
        <Card>
          <SectionTitle>Threat model</SectionTitle>
          <ul className="space-y-3">{THREATS.map((x) => <li key={x.t} className="flex gap-3"><x.icon className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden /><div><div className="text-sm font-semibold text-navy-800">{x.t}</div><div className="text-sm text-slate-600">{x.m}</div></div></li>)}</ul>
        </Card>
      </div>

      <Card>
        <SectionTitle action={<Link to="/admin/evals" className="link text-sm">Run them</Link>}>Security tests</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2">
          {evals.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
              <span className="text-navy-800">{e.name}</span>
              <Badge tone={e.status === 'passed' ? 'emerald' : e.status === 'failed' ? 'rose' : 'slate'}>{e.status}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </PortalPage>
  );
}
