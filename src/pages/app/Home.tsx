import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, MapPin, RefreshCw, Sparkles, Users } from 'lucide-react';
import { computeMetrics } from '@/lib/metrics';
import { useStore } from '@/store';
import { nextSteps, blockedBy, downstream } from '@/lib/planning/graph';
import { STAGES } from '@/lib/planning/types';
import { AREAS, STAGE_LABEL, plural } from '@/lib/areas';
import { COUNTRY_LIST, COUNTRIES } from '@/countries';
import { PERSONAS } from '@/seed/personas';
import { PROVIDERS } from '@/seed/world';
import { AreaIcon, Badge, Button, Card, ProgressRing, SandboxBadge, SectionTitle, Why } from '@/components/ui';
import { TaskDrawer, TaskRow } from '@/components/task';
import { LifeChangeDialog } from '@/components/impact';
import { AgentTimeline } from '@/components/ai';
import { cn } from '@/lib/cn';

function Journey({ progress }: { progress: ReturnType<typeof computeMetrics>['stageProgress'] }) {
  const tasks = useStore((s) => s.tasks);
  const next = nextSteps(tasks)[0];
  const here = next?.stage ?? 'long_term';
  return (
    <div className="card p-6" data-story="journey">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your journey</h2>
        <Why>Your plan has three stages. “You are here” follows your next ready step.</Why>
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {STAGES.map((st, i) => {
          const p = progress[st];
          const current = st === here;
          const past = STAGES.indexOf(here) > i;
          return (
            <li key={st} className="relative">
              <div className="flex items-center">
                <span className={cn('z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ring-4 ring-white', past ? 'bg-emerald-500 text-white' : current ? 'bg-teal-600 text-white' : 'bg-slate-200 text-slate-500')}>
                  {past ? <CheckCircle2 className="h-5 w-5" aria-hidden /> : i + 1}
                </span>
                {i < 2 && <span className={cn('h-1 flex-1', past ? 'bg-emerald-400' : 'bg-slate-200')} aria-hidden />}
              </div>
              <div className="mt-3 pr-2">
                <div className="text-sm font-semibold text-navy-800">{STAGE_LABEL[st]}</div>
                <div className="text-xs text-slate-500">{p.done} of {p.total} done</div>
                {current && <Badge tone="teal" className="mt-2"><MapPin className="h-3 w-3" aria-hidden /> You are here</Badge>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default function Home() {
  const s = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [life, setLife] = useState(false);
  const metrics = computeMetrics(s);
  const p = metrics.planProgress;
  const ready = nextSteps(s.tasks);
  const next = [...ready].sort((a, b) => (b.priority === 'high' ? 1 : 0) - (a.priority === 'high' ? 1 : 0) || downstream(b.id, s.tasks).length - downstream(a.id, s.tasks).length)[0];
  const blocked = s.tasks.filter((t) => t.status === 'locked' && !t.suggested).sort((a, b) => downstream(b.id, s.tasks).length - downstream(a.id, s.tasks).length).slice(0, 3);
  const helpers = PROVIDERS.filter((x) => x.country === s.profile.country).slice(0, 3);
  const suggested = s.tasks.filter((t) => t.suggested);
  const country = COUNTRIES[s.profile.country];
  const persona = PERSONAS.find((x) => x.id === s.personaId);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <SandboxBadge />
          <h1 className="mt-3 text-3xl font-bold sm:text-4xl">Hi {persona?.name.split(' ')[0] ?? 'there'} 👋</h1>
          <p className="mt-1 text-slate-600">{s.profile.occupation} · moving to {s.profile.city}, {country.name}</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <label className="text-sm">
            <span className="sr-only">Demo profile</span>
            <select value={s.personaId} onChange={(e) => s.loadPersona(e.target.value)} className="h-10 w-full max-w-full rounded-xl border-0 bg-white px-3 text-sm ring-1 ring-slate-200 sm:w-auto" aria-label="Choose a demo profile">
              {PERSONAS.map((x) => <option key={x.id} value={x.id}>{x.name} — {x.profile.occupation}, {x.profile.city}</option>)}
            </select>
          </label>
          <label className="text-sm" data-story="country">
            <span className="sr-only">Destination</span>
            <select value={s.profile.country} onChange={(e) => s.setCountry(e.target.value as never)} className="h-10 w-full rounded-xl border-0 bg-white px-3 text-sm ring-1 ring-slate-200 sm:w-auto" aria-label="Choose destination country">
              {COUNTRY_LIST.map((c) => <option key={c.id} value={c.id}>{c.name}{c.depth === 'light' ? ' (lighter coverage)' : ` (${c.region})`}</option>)}
            </select>
          </label>
        </div>
      </div>

      <Journey progress={metrics.stageProgress} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex flex-col justify-between bg-navy-800 text-white ring-0 lg:col-span-2">
          <div>
            <div className="text-sm font-medium text-teal-300">Your next step</div>
            {next ? (
              <>
                <div className="mt-3 flex items-start gap-4">
                  <AreaIcon area={next.category} size="lg" />
                  <div>
                    <h2 className="text-2xl font-bold text-white">{next.title}</h2>
                    <p className="mt-1 text-navy-100">{next.why}</p>
                  </div>
                </div>
                <p className="mt-4 text-sm text-navy-100">
                  {downstream(next.id, s.tasks).length ? `Finishing this moves ${plural(downstream(next.id, s.tasks).length, 'later step')} closer.` : 'A quick win for your plan.'}
                </p>
              </>
            ) : (
              <h2 className="mt-3 text-2xl font-bold text-white">Everything ready is done. Great work!</h2>
            )}
          </div>
          {next && (
            <Button size="lg" className="mt-6 w-full sm:w-auto" onClick={() => setOpen(next.id)}>
              Open this step <ArrowRight className="h-5 w-5" aria-hidden />
            </Button>
          )}
        </Card>
        <Card className="flex flex-col items-center justify-center text-center">
          <ProgressRing pct={p.pct} label="done" />
          <div className="mt-3 text-sm text-slate-600">{p.done} of {plural(p.total, 'step')} finished</div>
          <Link to="/app/roadmap" className="link mt-2 text-sm">See my whole plan</Link>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <SectionTitle><span className="flex items-center gap-2"><Lock className="h-5 w-5 text-slate-400" aria-hidden />What’s blocking you</span></SectionTitle>
          {blocked.length ? (
            <ul className="space-y-3">
              {blocked.map((t) => (
                <li key={t.id}>
                  <button onClick={() => setOpen(t.id)} className="text-left">
                    <div className="font-medium text-navy-800">{t.title}</div>
                    <div className="text-sm text-slate-500">Waiting for: {blockedBy(t, s.tasks).map((b) => b.title).join(', ')}</div>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Nothing is blocked. Every step left is ready.</p>
          )}
        </Card>
        <Card>
          <SectionTitle><span className="flex items-center gap-2"><Users className="h-5 w-5 text-teal-600" aria-hidden />Who can help</span></SectionTitle>
          <ul className="space-y-3">
            {helpers.map((h) => (
              <li key={h.id} className="flex items-center gap-3">
                <AreaIcon area={h.areas[0]} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-navy-800">{h.name}</div>
                  <div className="text-xs text-slate-500">{h.kind} · fictional</div>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/app/referrals" className="link mt-4 inline-block text-sm">Ask for a referral</Link>
        </Card>
        <Card className="flex flex-col justify-between bg-teal-50 ring-teal-100" data-story="life-change">
          <div>
            <RefreshCw className="h-7 w-7 text-teal-700" aria-hidden />
            <h3 className="mt-3 text-lg font-semibold">What if life changes?</h3>
            <p className="mt-1 text-sm text-teal-900">Budget, job, city or family. See exactly what changes before you agree.</p>
          </div>
          <Button variant="navy" className="mt-4" onClick={() => setLife(true)}>Try a change</Button>
        </Card>
      </div>

      {suggested.length > 0 && (
        <Card>
          <SectionTitle><span className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-violet-600" aria-hidden />Suggested by the assistant</span></SectionTitle>
          <p className="mb-3 text-sm text-slate-600">These are not in your plan until you accept them.</p>
          <div className="space-y-2">{suggested.map((t) => <TaskRow key={t.id} t={t} onOpen={setOpen} />)}</div>
        </Card>
      )}

      <Card>
        <SectionTitle action={<Badge>Simulated in this demo</Badge>}>Agent activity</SectionTitle>
        <p className="mb-4 text-sm text-slate-600">Which assistant worked on your plan and answers, and what the safety check decided.</p>
        <AgentTimeline runs={s.agentRuns} limit={4} />
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        {(['case', 'jobs', 'housing'] as const).map((a) => (
          <Link key={a} to={AREAS[a].route} className="card flex items-center gap-3 p-4 hover:ring-teal-300">
            <AreaIcon area={a} />
            <span className="font-medium text-navy-800">{AREAS[a].label}</span>
          </Link>
        ))}
      </div>

      <TaskDrawer id={open} onClose={() => setOpen(null)} />
      <LifeChangeDialog open={life} onClose={() => setLife(false)} />
    </div>
  );
}
