import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, BookOpen, ClipboardCheck, Gauge, HeartPulse, LayoutDashboard, ListChecks, Send, ShieldCheck, Timer, Unlock, RefreshCw, ThumbsUp, Library, UserCheck, FlaskConical, PlayCircle } from 'lucide-react';
import { useStore } from '@/store';
import { KNOWLEDGE } from '@/seed/knowledge';
import { REFERRAL_FLOW, REFERRAL_LABEL, PROVIDERS } from '@/seed/world';
import { computeMetrics, coverageMatrix } from '@/lib/metrics';
import { LIVE_CONFIGURED } from '@/lib/ai/orchestrator';
import { consentActive, expiresOn } from '@/lib/consent';
import { AREAS } from '@/lib/areas';
import { countryName } from '@/lib/ai/orchestrator';
import { PortalPage } from '@/components/shell';
import { PortalHeader, ReviewQueue } from '@/components/portal';
import { AgentTimeline } from '@/components/ai';
import { Badge, Button, Card, SectionTitle, Stat, Tabs } from '@/components/ui';
import { startStory } from '@/components/story';
import { cn } from '@/lib/cn';

type Tab = 'overview' | 'agents' | 'kb' | 'reviews' | 'referrals' | 'audit' | 'health';

export function AuditTable({ limit = 50 }: { limit?: number }) {
  const audit = useStore((s) => s.audit);
  const [q, setQ] = useState('');
  const [onlyReal, setOnlyReal] = useState(false);
  const rows = audit.filter((a) => (!onlyReal || !a.synthetic) && (!q || `${a.action} ${a.detail} ${a.actor}`.toLowerCase().includes(q.toLowerCase()))).slice(0, limit);
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter events" aria-label="Filter audit events" className="h-9 rounded-lg border-0 px-3 text-sm ring-1 ring-slate-300" />
        <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={onlyReal} onChange={(e) => setOnlyReal(e.target.checked)} /> Only events from this browser</label>
        <span className="text-xs text-slate-500">{audit.length} events total</span>
      </div>
      <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">When</th><th className="px-3 py-2">Who</th><th className="px-3 py-2">What</th><th className="px-3 py-2">Kind</th></tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="border-t border-slate-100">
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{new Date(a.at).toLocaleString('en-CA', { dateStyle: 'short', timeStyle: 'short' })}</td>
                <td className="px-3 py-2">{a.actor}</td>
                <td className="px-3 py-2 text-navy-800">{a.detail}</td>
                <td className="px-3 py-2">{a.synthetic ? <Badge>synthetic</Badge> : <Badge tone="teal">this demo</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Overview() {
  const s = useStore();
  const m = computeMetrics(s);
  const refData = REFERRAL_FLOW.map((st) => ({ name: REFERRAL_LABEL[st], value: s.referrals.filter((r) => r.status === st).length })).filter((d) => d.value);
  const COLORS = ['#94a3b8', '#f59e0b', '#3b82f6', '#6366f1', '#0d9488', '#14b8a6', '#10b981', '#059669'];
  const auditByActor = Object.entries(s.audit.reduce<Record<string, number>>((acc, a) => ({ ...acc, [a.actor]: (acc[a.actor] ?? 0) + 1 }), {})).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 7);
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat label="Time to first action" value={m.timeToFirstAction ? `${m.timeToFirstAction}s` : '—'} hint="This browser session" icon={<Timer className="h-5 w-5" />} />
        <Stat label="Steps completed / unlocked" value={`${m.completed} / ${m.unlocked}`} icon={<Unlock className="h-5 w-5" />} />
        <Stat label="Plan adaptations" value={m.adaptations} icon={<RefreshCw className="h-5 w-5" />} />
        <Stat label="Referral completion" value={`${m.referralCompletion}%`} hint="Includes synthetic seed rows" icon={<Send className="h-5 w-5" />} />
        <Stat label="Helpful answers" value={m.helpful === null ? '—' : `${m.helpful}%`} hint="From thumbs up/down" icon={<ThumbsUp className="h-5 w-5" />} />
        <Stat label="Source coverage" value={`${m.coverage}%`} hint="Country × service cells with a source" icon={<Library className="h-5 w-5" />} />
        <Stat label="Human review rate" value={`${m.reviewRate}%`} icon={<UserCheck className="h-5 w-5" />} />
        <Stat label="Eval pass rate" value={`${m.evalPass}%`} hint={`${m.evalsExecuted} automated checks run in browser`} icon={<FlaskConical className="h-5 w-5" />} />
        <Stat label="Active consents" value={m.activeConsents} icon={<ShieldCheck className="h-5 w-5" />} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Referrals by status</SectionTitle>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={refData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {refData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">{refData.map((d, i) => <span key={d.name} className="flex items-center gap-1"><span className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{d.name} ({d.value})</span>)}</div>
        </Card>
        <Card>
          <SectionTitle>Audit events by actor</SectionTitle>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={auditByActor} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#0d9488" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
      <div data-story="admin-activity" className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle>Latest agent activity</SectionTitle>
          <AgentTimeline runs={s.agentRuns} limit={3} compact />
        </Card>
        <Card>
          <SectionTitle>Consents and recent audit events</SectionTitle>
          <ul className="mb-4 space-y-2">
            {s.consents.slice(0, 3).map((c) => <li key={c.id} className="flex items-center gap-2 text-sm"><ShieldCheck className={cn('h-4 w-4', consentActive(c) ? 'text-emerald-600' : 'text-slate-400')} aria-hidden />{c.recipient}: {c.fields.join(', ')} · expires {expiresOn(c)} {consentActive(c) ? '' : c.withdrawnAt ? '(withdrawn)' : '(expired)'}</li>)}
            {!s.consents.length && <li className="text-sm text-slate-500">No consents in this browser yet.</li>}
          </ul>
          <ul className="space-y-1 border-t border-slate-100 pt-3">
            {s.audit.filter((a) => !a.synthetic).slice(0, 6).map((a) => <li key={a.id} className="text-sm text-slate-700">• {a.detail}</li>)}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function KB() {
  const stale = useStore((s) => s.staleSources);
  const mark = useStore((s) => s.markStale);
  const [country, setCountry] = useState<'all' | 'canada' | 'uk' | 'germany'>('all');
  const rows = KNOWLEDGE.filter((k) => country === 'all' || k.country === country);
  const matrix = coverageMatrix();
  return (
    <div className="space-y-6">
      <Card>
        <SectionTitle>Coverage map</SectionTitle>
        <div className="overflow-x-auto">
          <table className="text-center text-xs">
            <thead><tr><th className="p-1" />{Object.values(AREAS).map((a) => <th key={a.id} className="p-1 font-medium text-slate-500">{a.short}</th>)}</tr></thead>
            <tbody>
              {matrix.map((r) => (
                <tr key={r.country}>
                  <th className="p-1 pr-3 text-left font-medium text-navy-800">{countryName(r.country)}</th>
                  {r.cells.map((c) => <td key={c.area} className="p-1"><span className={cn('inline-flex h-8 w-12 items-center justify-center rounded-lg font-semibold', c.count >= 2 ? 'bg-teal-500 text-white' : c.count === 1 ? 'bg-teal-100 text-teal-800' : 'bg-slate-100 text-slate-400')}>{c.count || '—'}</span></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-slate-500">Empty cells mean the assistant will say it has no verified information and point to a professional.</p>
      </Card>
      <div className="flex items-center gap-3">
        <Tabs value={country} onChange={setCountry} tabs={[{ id: 'all', label: 'All' }, { id: 'canada', label: 'Canada' }, { id: 'uk', label: 'UK' }, { id: 'germany', label: 'Germany' }]} />
        <span className="text-sm text-slate-500">{rows.length} sources</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map((k) => {
          const isStale = stale.includes(k.id);
          return (
            <Card key={k.id} className="p-4">
              <div className="flex items-start justify-between gap-2">
                <a href={k.url} target="_blank" rel="noopener noreferrer" className="font-medium text-navy-800 hover:underline">{k.title}</a>
                <Badge tone={isStale ? 'amber' : 'emerald'}>{isStale ? 'Needs re-check' : 'Reference entry point'}</Badge>
              </div>
              <p className="mt-1 text-sm text-slate-600">{k.summary}</p>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{k.jurisdiction} · {AREAS[k.topic as keyof typeof AREAS]?.short ?? k.topic}</span>
                <Button size="sm" variant="ghost" onClick={() => mark(k.id, !isStale)}>{isStale ? 'Mark current' : 'Mark stale'}</Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function Health() {
  const s = useStore();
  const rows = [
    { name: 'Web app', status: 'Live', note: 'This page is running', ok: true },
    { name: 'Planning engine', status: 'Live and tested', note: 'Runs in your browser; unit tests in the repo', ok: true },
    { name: 'Demo state', status: 'Live', note: 'Saved in this browser (localStorage)', ok: true },
    { name: 'AI orchestrator', status: LIVE_CONFIGURED ? 'Configured' : 'Practice mode', note: LIVE_CONFIGURED ? 'Edge function URL is set; each answer says if it was live' : 'No backend connected; answers come from saved guidance', ok: LIVE_CONFIGURED },
    { name: 'Database (Postgres + RLS)', status: 'Not verified', note: 'Schema and policies are in the repo; not deployed from this build', ok: false },
    { name: 'Evaluation suite', status: `${s.evals.filter((e) => e.status === 'passed').length} passed`, note: `${s.evals.filter((e) => e.status === 'not executed').length} not executed (need live database)`, ok: true },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {rows.map((r) => (
        <Card key={r.name} className="p-5">
          <div className="flex items-center gap-2"><HeartPulse className={cn('h-5 w-5', r.ok ? 'text-emerald-600' : 'text-amber-600')} aria-hidden /><span className="font-semibold text-navy-800">{r.name}</span></div>
          <Badge tone={r.ok ? 'emerald' : 'amber'} className="mt-2">{r.status}</Badge>
          <p className="mt-2 text-sm text-slate-600">{r.note}</p>
        </Card>
      ))}
    </div>
  );
}

function ReferralsTab() {
  const refs = useStore((s) => s.referrals);
  return (
    <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-2">Client</th><th className="px-3 py-2">Provider</th><th className="px-3 py-2">Service</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Kind</th></tr></thead>
        <tbody>
          {refs.map((r) => (
            <tr key={r.id} className="border-t border-slate-100">
              <td className="px-3 py-2">{r.client}</td>
              <td className="px-3 py-2">{PROVIDERS.find((p) => p.id === r.providerId)?.name}</td>
              <td className="px-3 py-2">{AREAS[r.area].short}</td>
              <td className="px-3 py-2"><Badge tone="blue">{REFERRAL_LABEL[r.status]}</Badge></td>
              <td className="px-3 py-2">{r.seeded ? <Badge>synthetic</Badge> : <Badge tone="teal">this demo</Badge>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Admin({ demo }: { demo?: boolean }) {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'overview';
  const runs = useStore((s) => s.agentRuns);
  const tabs = useMemo(
    () => [
      { id: 'overview' as const, label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
      { id: 'agents' as const, label: 'Agents', icon: <Activity className="h-4 w-4" /> },
      { id: 'kb' as const, label: 'Knowledge', icon: <BookOpen className="h-4 w-4" /> },
      { id: 'reviews' as const, label: 'Reviews', icon: <ClipboardCheck className="h-4 w-4" /> },
      { id: 'referrals' as const, label: 'Referrals', icon: <Send className="h-4 w-4" /> },
      { id: 'audit' as const, label: 'Audit', icon: <ListChecks className="h-4 w-4" /> },
      { id: 'health' as const, label: 'Health', icon: <Gauge className="h-4 w-4" /> },
    ],
    [],
  );
  return (
    <PortalPage>
      <PortalHeader icon={<Gauge className="h-7 w-7" />} title={demo ? 'Admin demo' : 'Admin console'} subtitle="KPIs, agents, knowledge, reviews, referrals, audit and health." who="Platform admin (fictional)" />
      {demo && (
        <Card className="mb-6 flex flex-col gap-4 bg-teal-50 ring-teal-100 sm:flex-row sm:items-center">
          <div className="flex-1 text-sm text-teal-900"><strong>Guided admin demo.</strong> Every tab works on the live demo state in your browser. Play the story to fill it with fresh activity, or run the evaluation suite.</div>
          <Button onClick={startStory}><PlayCircle className="h-4 w-4" aria-hidden /> Play the story</Button>
          <Link to="/admin/evals"><Button variant="secondary">Open evaluations</Button></Link>
        </Card>
      )}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={(v) => setParams({ tab: v })} tabs={tabs} />
        <Link to="/admin/evals" className="link text-sm">Evaluation suite →</Link>
      </div>
      {tab === 'overview' && <Overview />}
      {tab === 'agents' && <Card><SectionTitle action={<Badge>{LIVE_CONFIGURED ? 'Live when marked' : 'All simulated in this build'}</Badge>}>Agent activity timeline</SectionTitle><AgentTimeline runs={runs} limit={30} /></Card>}
      {tab === 'kb' && <KB />}
      {tab === 'reviews' && <Card><SectionTitle>Admin review queue</SectionTitle><ReviewQueue queue="admin" actor="Admin" /></Card>}
      {tab === 'referrals' && <ReferralsTab />}
      {tab === 'audit' && <Card><SectionTitle>Audit trail</SectionTitle><AuditTable limit={100} /></Card>}
      {tab === 'health' && <Health />}
    </PortalPage>
  );
}
