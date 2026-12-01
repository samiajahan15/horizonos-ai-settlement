import { Database, Globe2, Clock, Server, HardDrive, Bot, ShieldAlert } from 'lucide-react';
import { PortalPage } from '@/components/shell';
import { Badge, Card, PageHeader, SandboxBadge, SectionTitle } from '@/components/ui';
import { Diagram, type Box, type EdgeSpec } from '@/components/diagram';

const W = 150;
const H = 64;
const ER_BOXES: Box[] = [
  { id: 'profiles', x: 20, y: 20, w: W, h: H, label: 'profiles', sub: ['id, session_id, destination', 'is_demo'], tone: 'navy' },
  { id: 'tasks', x: 230, y: 20, w: W, h: H, label: 'settlement_tasks', sub: ['profile_id → profiles', 'status check'], tone: 'teal' },
  { id: 'deps', x: 440, y: 20, w: W, h: H, label: 'task_dependencies', sub: ['task_id, prereq_id', 'trigger: no loops'], tone: 'teal' },
  { id: 'versions', x: 650, y: 20, w: W, h: H, label: 'roadmap_versions', sub: ['profile_id, number', 'reason, snapshot'], tone: 'teal' },
  { id: 'consents', x: 20, y: 150, w: W, h: H, label: 'consents', sub: ['profile_id, recipient', 'fields[], expires_at'], tone: 'emerald' },
  { id: 'referrals', x: 230, y: 150, w: W, h: H, label: 'referrals', sub: ['profile_id, provider_id', 'consent_id, status'], tone: 'emerald' },
  { id: 'providers', x: 440, y: 150, w: W, h: H, label: 'providers', sub: ['name, kind, country', 'is_demo'], tone: 'slate' },
  { id: 'reviews', x: 650, y: 150, w: W, h: H, label: 'review_items', sub: ['kind, queue, status', 'decided_by'], tone: 'amber' },
  { id: 'kb', x: 20, y: 280, w: W, h: H, label: 'knowledge_sources', sub: ['jurisdiction, topic, url', 'tsvector, verification'], tone: 'violet' },
  { id: 'runs', x: 230, y: 280, w: W, h: H, label: 'agent_runs', sub: ['agent, intent, masked_input', 'confidence, verdict'], tone: 'violet' },
  { id: 'audit', x: 440, y: 280, w: W, h: H, label: 'audit_events', sub: ['actor, action, detail', 'is_demo'], tone: 'rose' },
  { id: 'evals', x: 650, y: 280, w: W, h: H, label: 'eval_results', sub: ['name, expected, observed', 'status, kind'], tone: 'rose' },
];
const ER_EDGES: EdgeSpec[] = [
  ['tasks', 'profiles', 'FK'], ['deps', 'tasks', 'FK'], ['versions', 'tasks', 'snapshot', true],
  ['consents', 'profiles', 'FK'], ['referrals', 'consents', 'FK'], ['referrals', 'providers', 'FK'], ['referrals', 'profiles', 'FK'],
  ['reviews', 'runs', 'from', true], ['runs', 'kb', 'cites', true], ['audit', 'runs', 'logs', true], ['evals', 'audit', 'logged', true],
];

const FLOW_BOXES: Box[] = [
  { id: 'user', x: 20, y: 70, w: 140, h: 60, label: 'Your browser', sub: ['demo state saved here'], tone: 'navy' },
  { id: 'edge', x: 230, y: 70, w: 160, h: 60, label: 'Edge Functions', sub: ['Zod, rate limit, maskPII'], tone: 'teal' },
  { id: 'db', x: 470, y: 10, w: 160, h: 60, label: 'Postgres + RLS', sub: ['own rows only'], tone: 'emerald' },
  { id: 'ai', x: 470, y: 130, w: 160, h: 60, label: 'AI gateway', sub: ['minimum, masked context'], tone: 'violet' },
  { id: 'pro', x: 700, y: 70, w: 140, h: 60, label: 'Professionals', sub: ['consented fields only'], tone: 'amber' },
];
const FLOW_EDGES: EdgeSpec[] = [['user', 'edge', 'HTTPS'], ['edge', 'db', 'reads / writes'], ['edge', 'ai', 'masked query'], ['db', 'pro', 'after consent']];

const PROCESSORS = [
  { icon: HardDrive, name: 'Your browser (localStorage)', gets: 'All demo state: profile, plan, chat, consents', status: 'Live', tone: 'emerald' as const },
  { icon: Server, name: 'Static web host', gets: 'Page requests only. No profile data.', status: 'Depends on deployment', tone: 'slate' as const },
  { icon: Database, name: 'Lovable Cloud (Postgres, Edge Functions)', gets: 'Profile, tasks, consents, referrals, audit — when connected', status: 'Not connected in this build', tone: 'amber' as const },
  { icon: Bot, name: 'Lovable AI gateway (model provider)', gets: 'Masked question + small profile snapshot (job, stage, language, budget, skills, next steps)', status: 'Not connected in this build', tone: 'amber' as const },
];

const RETENTION = [
  ['Chat messages', '90 days', 'Then deleted'],
  ['Audit events', '1 year', 'Needed for accountability'],
  ['Agent run logs', '90 days', 'Masked input only'],
  ['Consents', 'Until expiry + 1 year', 'Proof of what you agreed to'],
  ['Profile and plan', 'Until you delete', 'Delete any time in Privacy'],
  ['Demo state in browser', 'Until you reset', 'Reset demo clears it'],
];

export default function DataPage() {
  return (
    <PortalPage>
      <PageHeader eyebrow={<SandboxBadge />} title="Data, flows & residency" subtitle="What we store, where it goes, and for how long." />
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="p-5"><Globe2 className="h-6 w-6 text-teal-600" aria-hidden /><div className="mt-2 font-semibold text-navy-800">Hosting region</div><Badge tone="amber" className="mt-1">Not verified</Badge><p className="mt-2 text-sm text-slate-600">No backend region is confirmed for this build. We will show the real region once a deployment is verified.</p></Card>
        <Card className="p-5"><ShieldAlert className="h-6 w-6 text-teal-600" aria-hidden /><div className="mt-2 font-semibold text-navy-800">Certifications</div><Badge className="mt-1">None claimed</Badge><p className="mt-2 text-sm text-slate-600">We do not claim GDPR, PIPEDA or other certification. The design follows privacy-by-default principles.</p></Card>
        <Card className="p-5"><Clock className="h-6 w-6 text-teal-600" aria-hidden /><div className="mt-2 font-semibold text-navy-800">Retention</div><Badge tone="teal" className="mt-1">Chat 90 days · Audit 1 year</Badge><p className="mt-2 text-sm text-slate-600">Full table below.</p></Card>
      </div>
      <Card className="mb-6">
        <SectionTitle>How data moves</SectionTitle>
        <Diagram title="Data flow" width={860} height={200} boxes={FLOW_BOXES} edges={FLOW_EDGES} />
      </Card>
      <Card className="mb-6">
        <SectionTitle action={<Badge>Schema in supabase/migrations</Badge>}>Database tables</SectionTitle>
        <Diagram title="Entity relationship diagram" width={820} height={360} boxes={ER_BOXES} edges={ER_EDGES} />
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Who processes data</SectionTitle>
          <ul className="space-y-3">
            {PROCESSORS.map((p) => (
              <li key={p.name} className="flex gap-3">
                <p.icon className="mt-0.5 h-5 w-5 shrink-0 text-navy-600" aria-hidden />
                <div><div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-navy-800">{p.name}<Badge tone={p.tone}>{p.status}</Badge></div><div className="text-sm text-slate-600">{p.gets}</div></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionTitle>How long we keep it</SectionTitle>
          <table className="w-full text-left text-sm">
            <tbody>{RETENTION.map(([a, b, c]) => <tr key={a} className="border-b border-slate-100"><td className="py-2 font-medium text-navy-800">{a}</td><td className="py-2"><Badge tone="teal">{b}</Badge></td><td className="py-2 text-slate-500">{c}</td></tr>)}</tbody>
          </table>
        </Card>
      </div>
    </PortalPage>
  );
}
