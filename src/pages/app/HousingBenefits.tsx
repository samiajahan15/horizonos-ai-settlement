import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, Circle, HelpCircle, Home as HomeIcon, HandHeart, BedDouble } from 'lucide-react';
import { useStore } from '@/store';
import { COUNTRIES, money } from '@/countries';
import { searchKnowledge } from '@/seed/knowledge';
import { AreaIcon, Badge, Card, PageHeader, SectionTitle, Tabs, Why } from '@/components/ui';
import { LinkedSteps } from '@/components/linked';
import { SourceLink } from '@/components/ai';
import { cn } from '@/lib/cn';

const CHECK = ['Make a budget', 'Know your rights as a tenant', 'Gather references and proof of income', 'Visit before paying anything', 'Read the whole lease', 'Get a receipt for every payment'];

/** Fictional listings; monthly rent amounts are illustrative per currency. */
const LISTINGS = {
  canada: [
    { title: 'Room in shared house', area: 'Scarborough', rent: 950, beds: 'Room' },
    { title: 'Basement apartment', area: 'North York', rent: 1450, beds: '1 bed' },
    { title: 'Condo near transit', area: 'Downtown', rent: 2400, beds: '1 bed' },
    { title: 'Family townhouse', area: 'Mississauga', rent: 2900, beds: '3 bed' },
  ],
  uk: [
    { title: 'Room in shared flat', area: 'Fallowfield', rent: 550, beds: 'Room' },
    { title: 'Terraced house', area: 'Levenshulme', rent: 1100, beds: '2 bed' },
    { title: 'City-centre flat', area: 'Ancoats', rent: 1350, beds: '1 bed' },
  ],
  germany: [
    { title: 'Student dorm room', area: 'Wedding', rent: 420, beds: 'Room' },
    { title: 'Room in shared flat (WG)', area: 'Neukölln', rent: 620, beds: 'Room' },
    { title: 'Small studio', area: 'Friedrichshain', rent: 980, beds: 'Studio' },
  ],
} as const;

function Housing() {
  const p = useStore((s) => s.profile);
  const [income, setIncome] = useState(p.country === 'germany' ? 1200 : p.country === 'uk' ? 2400 : 4000);
  const [done, setDone] = useState<Record<string, boolean>>(() => JSON.parse(localStorage.getItem('horizonos-housing') ?? '{}'));
  useEffect(() => {
    localStorage.setItem('horizonos-housing', JSON.stringify(done));
  }, [done]);
  const max = income * 0.3;
  const cur = COUNTRIES[p.country].currency;
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <SectionTitle action={<Why label="Why 30%?">A common rule of thumb is to spend about 30% of income on rent. It is a guide, not a rule — your situation may differ.</Why>}>Rent calculator</SectionTitle>
          <label htmlFor="income" className="text-sm font-medium text-navy-800">Monthly income after tax ({cur}, example)</label>
          <input id="income" type="number" min={0} step={50} value={income} onChange={(e) => setIncome(Math.max(0, Number(e.target.value)))} className="mt-2 h-11 w-full rounded-xl border-0 px-3 ring-1 ring-slate-300 focus:ring-2 focus:ring-teal-500" />
          <input type="range" min={0} max={p.country === 'canada' ? 10000 : 6000} step={50} value={income} onChange={(e) => setIncome(Number(e.target.value))} className="mt-4 w-full accent-teal-600" aria-label="Income slider" />
          <div className="mt-4 rounded-2xl bg-teal-50 p-4 text-center">
            <div className="text-sm text-teal-800">Suggested rent up to</div>
            <div className="text-3xl font-bold text-teal-900">{money(max, p.country)}<span className="text-base font-medium"> /month</span></div>
            <div className="text-xs text-teal-700">Illustrative only</div>
          </div>
        </Card>
        <Card>
          <SectionTitle>Renting checklist</SectionTitle>
          <ul className="space-y-1">
            {CHECK.map((c) => (
              <li key={c}>
                <button onClick={() => setDone((d) => ({ ...d, [c]: !d[c] }))} aria-pressed={!!done[c]} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-slate-50">
                  {done[c] ? <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden /> : <Circle className="h-5 w-5 text-slate-300" aria-hidden />}
                  <span className="text-sm">{c}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <div>
        <SectionTitle action={<Badge tone="amber">Simulated listings</Badge>}>Places to look at (fictional)</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LISTINGS[p.country].map((l) => {
            const ok = l.rent <= max;
            return (
              <Card key={l.title} className="p-5">
                <div className="flex items-center gap-3"><BedDouble className="h-5 w-5 text-teal-600" aria-hidden /><span className="font-semibold text-navy-800">{l.title}</span></div>
                <div className="mt-1 text-sm text-slate-500">{l.area} · {l.beds}</div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-lg font-bold text-navy-800">{money(l.rent, p.country)}<span className="text-sm font-normal text-slate-500">/mo</span></span>
                  <Badge tone={ok ? 'emerald' : 'amber'}>{ok ? 'Within budget' : 'Above budget'}</Badge>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
      <Card>
        <SectionTitle>Official information</SectionTitle>
        <div className="grid gap-1 sm:grid-cols-2">{searchKnowledge('housing rent tenant', { country: p.country, topic: 'housing' }).map((k) => <SourceLink key={k.id} id={k.id} />)}</div>
      </Card>
      <LinkedSteps areas={['housing']} />
    </div>
  );
}

const CATEGORIES = [
  { title: 'Health coverage', q: ['When can I apply?', 'Which documents do I need?', 'Is there a waiting period?'] },
  { title: 'Family and children', q: ['Are there supports for children?', 'Does my status affect access?'] },
  { title: 'Work and income', q: ['What happens if I lose my job?', 'How do I report income?'] },
  { title: 'Taxes', q: ['Do I need to file a tax return in my first year?', 'Which credits should I ask about?'] },
  { title: 'Housing support', q: ['Is there local help with rent?', 'Who manages affordable housing waitlists?'] },
  { title: 'Language and training', q: ['Are free classes available to me?', 'Is childcare offered during class?'] },
];

function Benefits() {
  const p = useStore((s) => s.profile);
  const sources = searchKnowledge('benefits health support family public funds insurance', { country: p.country });
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-900 ring-1 ring-rose-100">
        HorizonOS never tells you that you qualify for a benefit. Each program has its own rules. Use these questions with a settlement worker or the official site.
        {p.country === 'uk' && ' Some UK visas limit access to public funds — check before applying for anything.'}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CATEGORIES.map((c) => (
          <Card key={c.title} className="p-5">
            <div className="flex items-center gap-2 font-semibold text-navy-800"><HandHeart className="h-5 w-5 text-rose-600" aria-hidden />{c.title}</div>
            <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Questions to investigate</div>
            <ul className="mt-1 space-y-1 text-sm text-slate-700">{c.q.map((q) => <li key={q} className="flex gap-2"><HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />{q}</li>)}</ul>
          </Card>
        ))}
      </div>
      <Card>
        <SectionTitle>Where to check</SectionTitle>
        <div className="grid gap-1 sm:grid-cols-2">{sources.map((k) => <SourceLink key={k.id} id={k.id} />)}</div>
      </Card>
      <LinkedSteps areas={['benefits']} />
    </div>
  );
}

export default function HousingBenefits() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as 'housing' | 'benefits') ?? 'housing';
  return (
    <div>
      <PageHeader eyebrow={<span className="flex gap-2"><AreaIcon area="housing" size="sm" /><AreaIcon area="benefits" size="sm" /></span>} title="Housing & Benefits" subtitle="Find a place you can afford, and learn what support to look into." />
      <Tabs className={cn('mb-6')} value={tab} onChange={(v) => setParams({ tab: v })} tabs={[{ id: 'housing', label: 'Housing', icon: <HomeIcon className="h-4 w-4" /> }, { id: 'benefits', label: 'Benefits', icon: <HandHeart className="h-4 w-4" /> }]} />
      {tab === 'housing' ? <Housing /> : <Benefits />}
    </div>
  );
}
