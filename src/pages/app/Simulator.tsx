import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Bot, Eye, Plus, Trash2 } from 'lucide-react';
import { useStore } from '@/store';
import { COUNTRIES, COUNTRY_LIST, money } from '@/countries';
import { generateRoadmap } from '@/lib/planning/generate';
import { criticalPath } from '@/lib/planning/graph';
import type { CountryId, Profile } from '@/lib/planning/types';
import { JOBS } from '@/seed/world';
import { matchJob } from '@/lib/matching';
import { Badge, Button, Card, PageHeader, SectionTitle } from '@/components/ui';
import { SourceLink } from '@/components/ai';

type Path = 'job_search' | 'bridging';
interface Scenario { country: CountryId; path: Path; budget: Profile['budget'] }

/** Visible, deterministic assumptions (illustrative monthly living costs, per currency). */
const MONTHLY: Record<CountryId, Record<Profile['budget'], number>> = {
  canada: { low: 2200, medium: 3200, high: 4500 },
  uk: { low: 1400, medium: 2000, high: 2800 },
  germany: { low: 950, medium: 1400, high: 2000 },
};
const TRAINING: Record<CountryId, number> = { canada: 3000, uk: 1800, germany: 1200 };
const MONTHS = 6;

function evaluate(base: Profile, sc: Scenario) {
  const mod = COUNTRIES[sc.country];
  const profile: Profile = { ...base, country: sc.country, city: mod.cities[0], arrivalCity: undefined, budget: sc.budget, localExperience: sc.path === 'job_search' };
  const plan = generateRoadmap(profile, mod);
  const cp = criticalPath(plan);
  const byStage = { before: 0, after: 0, long_term: 0 };
  for (const id of cp.path) {
    const t = plan.find((x) => x.id === id)!;
    byStage[t.stage] += t.effort_days;
  }
  const living = MONTHLY[sc.country][sc.budget] * MONTHS;
  const training = sc.path === 'bridging' ? TRAINING[sc.country] : 0;
  const total = living + training;
  const jobs = JOBS.filter((j) => j.country === sc.country);
  const gaps = [...new Set(jobs.flatMap((j) => matchJob({ skills: base.skills, languageLevel: base.languageLevel, occupation: base.occupation }, j).missing))];
  return { profile, plan, cp, byStage, cost: [total * 0.85, total * 1.15] as const, gaps, mod, steps: plan.length };
}

const pathLabel = (p: Path) => (p === 'job_search' ? 'Job search first' : 'Bridging training first');
const label = (sc: Scenario) => `${COUNTRIES[sc.country].name} · ${pathLabel(sc.path)} · ${sc.budget} budget`;

export default function Simulator() {
  const s = useStore();
  const [scenarios, setScenarios] = useState<Scenario[]>([
    { country: s.profile.country, path: 'job_search', budget: s.profile.budget },
    { country: s.profile.country, path: 'bridging', budget: s.profile.budget },
  ]);
  const [explain, setExplain] = useState(false);
  const results = useMemo(() => scenarios.map((sc) => evaluate(s.profile, sc)), [scenarios, s.profile]);
  const chart = results.map((r, i) => ({ name: `Scenario ${i + 1}`, 'Before arrival': r.byStage.before, 'After arrival': r.byStage.after, 'Long-term': r.byStage.long_term }));
  const update = (i: number, patch: Partial<Scenario>) => setScenarios((x) => x.map((sc, k) => (k === i ? { ...sc, ...patch } : sc)));

  const tradeoffs = (() => {
    if (results.length < 2) return [];
    const [a, b] = results;
    const out: string[] = [];
    const faster = a.cp.days <= b.cp.days ? 1 : 2;
    out.push(`Scenario ${faster} has the shorter key path (about ${Math.min(a.cp.days, b.cp.days)} vs ${Math.max(a.cp.days, b.cp.days)} days of effort, illustrative).`);
    if (scenarios[0].path !== scenarios[1].path) out.push('Bridging training adds cost and time up front, but can close gaps that employers or regulators look for. Job search first may bring income sooner, often in roles below your full profession.');
    if (scenarios[0].budget !== scenarios[1].budget) out.push('A lower budget adds affordable-housing and free-class steps, which take effort but protect your savings.');
    if (scenarios[0].country !== scenarios[1].country) out.push('Different countries have different rules, languages and regulators. Coverage for UK and Germany is lighter in this demo.');
    out.push('None of this predicts approval, job offers or recognition. It compares effort and illustrative costs only.');
    return out;
  })();

  return (
    <div className="space-y-6">
      <PageHeader title="Pathway Simulator" subtitle="Compare up to three paths side by side. All numbers are illustrative and every assumption is shown." />
      <div className="rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">We never rank countries by approval chances. This tool compares steps, effort, illustrative costs and skill gaps only.</div>

      <div className="grid gap-4 lg:grid-cols-3">
        {scenarios.map((sc, i) => {
          const r = results[i];
          const same = sc.country === s.profile.country;
          return (
            <Card key={i} className="flex flex-col p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Scenario {i + 1}</h2>
                {scenarios.length > 2 && <Button variant="ghost" size="icon" aria-label={`Remove scenario ${i + 1}`} onClick={() => setScenarios((x) => x.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /></Button>}
              </div>
              <div className="space-y-2 text-sm">
                <label className="flex items-center justify-between gap-2">Destination
                  <select value={sc.country} onChange={(e) => update(i, { country: e.target.value as CountryId })} className="rounded-lg border-0 bg-slate-100 px-2 py-1 ring-1 ring-slate-200">{COUNTRY_LIST.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                </label>
                <label className="flex items-center justify-between gap-2">Path
                  <select value={sc.path} onChange={(e) => update(i, { path: e.target.value as Path })} className="rounded-lg border-0 bg-slate-100 px-2 py-1 ring-1 ring-slate-200"><option value="job_search">Job search first</option><option value="bridging">Bridging training first</option></select>
                </label>
                <label className="flex items-center justify-between gap-2">Budget
                  <select value={sc.budget} onChange={(e) => update(i, { budget: e.target.value as Profile['budget'] })} className="rounded-lg border-0 bg-slate-100 px-2 py-1 ring-1 ring-slate-200"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
                </label>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Steps</dt><dd className="text-xl font-bold text-navy-800">{r.steps}</dd></div>
                <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Key path effort</dt><dd className="text-xl font-bold text-navy-800">{r.cp.days} days</dd></div>
                <div className="col-span-2 rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">First {MONTHS} months, cost range</dt><dd className="text-lg font-bold text-navy-800">{money(r.cost[0], sc.country)} – {money(r.cost[1], sc.country)}</dd></div>
              </dl>
              <div className="mt-3">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Skill gaps seen in listings</div>
                <div className="mt-1 flex flex-wrap gap-1">{r.gaps.length ? r.gaps.slice(0, 5).map((g) => <Badge key={g} tone="amber">{g}</Badge>) : <span className="text-sm text-slate-500">None found</span>}</div>
              </div>
              <div className="mt-3 text-xs text-slate-500">
                <div className="font-semibold">Sources</div>
                {r.mod.resources.slice(0, 1).map((x) => <SourceLink key={x.sourceId} id={x.sourceId} />)}
              </div>
              <div className="mt-auto pt-4">
                <Button variant="secondary" className="w-full" disabled={!same} onClick={() => s.previewScenario(r.profile, `Switching to “${label(sc)}”`)}><Eye className="h-4 w-4" aria-hidden /> Preview impact on my plan</Button>
                {!same && <p className="mt-1 text-xs text-slate-500">To preview, first change your destination on Home.</p>}
              </div>
            </Card>
          );
        })}
        {scenarios.length < 3 && (
          <button onClick={() => setScenarios((x) => [...x, { country: x[0].country === 'canada' ? 'uk' : 'canada', path: 'job_search', budget: 'low' }])} className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-slate-500 hover:border-teal-400 hover:text-teal-700">
            <Plus className="h-6 w-6" aria-hidden /> Add a third scenario
          </button>
        )}
      </div>

      <Card>
        <SectionTitle>Effort on the key path, by stage (illustrative days)</SectionTitle>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart} layout="vertical" margin={{ left: 10, right: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 12, fill: '#334155' }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Before arrival" stackId="a" fill="#1b3156" radius={[4, 0, 0, 4]} />
              <Bar dataKey="After arrival" stackId="a" fill="#0d9488" />
              <Bar dataKey="Long-term" stackId="a" fill="#10b981" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <SectionTitle>Assumptions (shown so you can check them)</SectionTitle>
          <ul className="space-y-1 text-sm text-slate-700">
            <li>• Living costs per month (illustrative): {COUNTRY_LIST.map((c) => `${c.name} ${money(MONTHLY[c.id].low, c.id)} / ${money(MONTHLY[c.id].medium, c.id)} / ${money(MONTHLY[c.id].high, c.id)} for low / medium / high`).join('; ')}.</li>
            <li>• Bridging training cost (illustrative): {COUNTRY_LIST.map((c) => money(TRAINING[c.id], c.id)).join(', ')}.</li>
            <li>• Cost range = {MONTHS} months of living cost plus training, ±15%.</li>
            <li>• “Job search first” assumes you skip bridging steps for now.</li>
            <li>• Effort days are rough examples from plan templates, not official times.</li>
          </ul>
        </Card>
        <Card>
          <SectionTitle action={<Badge tone="violet"><Bot className="h-3 w-3" aria-hidden /> AI-generated · practice mode</Badge>}>Trade-offs</SectionTitle>
          {explain ? <ul className="space-y-2 text-sm text-slate-700">{tradeoffs.map((t) => <li key={t}>• {t}</li>)}</ul> : <Button onClick={() => setExplain(true)}>Explain the trade-offs</Button>}
        </Card>
      </div>
    </div>
  );
}
