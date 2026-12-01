import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Briefcase, CheckCircle2, Circle, GraduationCap, MessagesSquare, Send, Target } from 'lucide-react';
import { useStore } from '@/store';
import { JOBS } from '@/seed/world';
import { matchJob } from '@/lib/matching';
import { money } from '@/countries';
import { starFeedback, SAMPLE_STAR, interviewQuestions, type StarFeedback } from '@/lib/star';
import { AreaIcon, Badge, Button, Card, PageHeader, ProgressBar, SectionTitle, Tabs, Why } from '@/components/ui';
import { LinkedSteps } from '@/components/linked';
import { ConsentDialog } from '@/components/consent';
import { cn } from '@/lib/cn';

type Tab = 'jobs' | 'credentials' | 'interview';

function Jobs() {
  const s = useStore();
  const [intro, setIntro] = useState<string | null>(null);
  const jobs = JOBS.filter((j) => j.country === s.profile.country);
  const ranked = useMemo(
    () => jobs.map((j) => ({ j, m: matchJob({ skills: s.profile.skills, languageLevel: s.profile.languageLevel, occupation: s.profile.occupation }, j) })).sort((a, b) => b.m.score - a.m.score),
    [jobs, s.profile],
  );
  const gaps = [...new Set(ranked.flatMap((r) => r.m.missing))].slice(0, 6);
  const job = JOBS.find((j) => j.id === intro);
  const perHour = s.profile.country === 'germany';
  return (
    <div className="space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <SectionTitle>Skills you bring</SectionTitle>
          <div className="flex flex-wrap gap-2">{s.profile.skills.map((k) => <Badge key={k} tone="emerald">{k}</Badge>)}</div>
          <p className="mt-3 text-sm text-slate-500">These come from your profile. We never add experience you don’t have.</p>
        </Card>
        <Card>
          <SectionTitle>Skills to build</SectionTitle>
          {gaps.length ? <div className="flex flex-wrap gap-2">{gaps.map((k) => <Badge key={k} tone="amber">{k}</Badge>)}</div> : <p className="text-sm text-slate-500">No gaps found in these listings.</p>}
          <p className="mt-3 text-sm text-slate-500">Seen in fictional job listings for your area.</p>
        </Card>
      </div>
      <div data-story="job-matches">
        <SectionTitle action={<Why label="How matching works">We compare only skills, language level and the job’s needs. Name, age, gender, nationality, religion and photos are never used. Nobody is auto-rejected.</Why>}>Matched jobs (fictional)</SectionTitle>
        <div className="grid gap-4 lg:grid-cols-2">
          {ranked.map(({ j, m }) => (
            <Card key={j.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-navy-800">{j.title}</div>
                  <div className="text-sm text-slate-500">{j.employer} · {j.city}</div>
                </div>
                <Badge tone={m.fit === 'Strong match' ? 'emerald' : m.fit === 'Partial match' ? 'blue' : 'slate'}>{m.fit}</Badge>
              </div>
              <ProgressBar pct={Math.round(m.score * 100)} className="my-3" />
              <ul className="space-y-1 text-sm text-slate-600">{m.reasons.map((r) => <li key={r}>• {r}</li>)}</ul>
              <div className="mt-3 text-sm text-slate-500">Pay (illustrative): {money(j.payRange[0], j.country)}–{money(j.payRange[1], j.country)}{perHour ? ' per hour' : ' per year'}</div>
              <div className="mt-3 rounded-xl bg-teal-50 p-3 text-sm text-teal-900"><Target className="mr-1 inline h-4 w-4" aria-hidden />Next: {m.nextStep}</div>
              <Button variant="secondary" size="sm" className="mt-3" onClick={() => setIntro(j.id)}><Send className="h-4 w-4" aria-hidden /> Ask for an introduction</Button>
            </Card>
          ))}
        </div>
      </div>
      <ConsentDialog
        open={!!intro}
        req={job ? { recipient: `${job.employer}’s recruiter`, purpose: `Introduction for “${job.title}”`, fields: ['Skills summary', 'Language level', 'Years of experience'] } : null}
        onClose={() => setIntro(null)}
        onGrant={() => {
          const id = s.requestIntro(({ nadia: 'cd-01', carlos: 'cd-08', liwei: 'cd-09' } as Record<string, string>)[s.personaId] ?? 'cd-01', intro!);
          useStore.getState().consentIntro(id);
          setIntro(null);
          s.showToast('Consent saved. A person will approve the introduction before anything is sent.', 'info');
        }}
      />
      <LinkedSteps areas={['jobs']} />
    </div>
  );
}

const DOCS = ['Degree certificate', 'Official transcripts', 'Course outlines', 'Employment letters', 'Language test result', 'Professional licence from home country'];

function Credentials() {
  const p = useStore((s) => s.profile);
  const [have, setHave] = useState<Record<string, boolean>>(() => JSON.parse(localStorage.getItem('horizonos-cred') ?? '{"Degree certificate":true,"Employment letters":true}'));
  useEffect(() => {
    localStorage.setItem('horizonos-cred', JSON.stringify(have));
  }, [have]);
  const count = DOCS.filter((d) => have[d]).length;
  const gaps = [
    { label: 'Professional licence', status: p.regulated ? 'Likely needed — check your regulator' : 'Not usually needed for your job', warn: p.regulated },
    { label: 'Local work experience', status: p.localExperience ? 'You have some' : 'None yet — bridging or mentoring can help', warn: !p.localExperience },
    { label: 'Language for work', status: p.languageLevel === 'advanced' ? 'Strong' : 'Keep practising workplace language', warn: p.languageLevel !== 'advanced' },
    { label: 'Documents ready', status: `${count} of ${DOCS.length} gathered`, warn: count < DOCS.length },
  ];
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-violet-50 p-4 text-sm text-violet-900 ring-1 ring-violet-100">
        HorizonOS does not decide if your credentials are equal to local ones. Only official assessors and regulators do that. This tool helps you get organised.
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <SectionTitle>Document organiser</SectionTitle>
          <ul className="space-y-2">
            {DOCS.map((d) => (
              <li key={d}>
                <button onClick={() => setHave((h) => ({ ...h, [d]: !h[d] }))} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-slate-50" aria-pressed={!!have[d]}>
                  {have[d] ? <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden /> : <Circle className="h-5 w-5 text-slate-300" aria-hidden />}
                  <span className={cn('text-sm', have[d] ? 'text-navy-800' : 'text-slate-600')}>{d}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">Tick what you have. Use fictional samples in this demo — never upload real IDs.</p>
        </Card>
        <Card>
          <SectionTitle>Gap check</SectionTitle>
          <ul className="space-y-3">
            {gaps.map((g) => (
              <li key={g.label} className="flex items-start gap-3">
                <span className={cn('mt-1 h-2.5 w-2.5 shrink-0 rounded-full', g.warn ? 'bg-amber-500' : 'bg-emerald-500')} aria-hidden />
                <div><div className="text-sm font-medium text-navy-800">{g.label}</div><div className="text-sm text-slate-500">{g.status}</div></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <LinkedSteps areas={['credentials']} />
    </div>
  );
}

function Interview() {
  const p = useStore((s) => s.profile);
  const log = useStore((s) => s.log);
  const [params] = useSearchParams();
  const qs = interviewQuestions(p.occupation);
  const [qi, setQi] = useState(0);
  const [answer, setAnswer] = useState('');
  const [fb, setFb] = useState<StarFeedback | null>(null);
  useEffect(() => {
    if (params.get('story')) {
      setAnswer(SAMPLE_STAR);
      setFb(starFeedback(SAMPLE_STAR));
    }
  }, [params]);
  return (
    <div className="space-y-6">
      <Card data-story="interview">
        <SectionTitle action={<Badge>Practice — feedback from rules, not a person</Badge>}>Mock interview</SectionTitle>
        <div className="rounded-2xl bg-fuchsia-50 p-4 ring-1 ring-fuchsia-100">
          <div className="text-xs font-semibold uppercase tracking-wide text-fuchsia-700">Question {qi + 1} of {qs.length}</div>
          <div className="mt-1 text-lg font-semibold text-navy-800">{qs[qi]}</div>
        </div>
        <label htmlFor="star" className="mt-4 block text-sm font-medium text-navy-800">Your answer (use Situation, Task, Action, Result)</label>
        <textarea id="star" value={answer} onChange={(e) => setAnswer(e.target.value)} rows={6} className="mt-2 w-full rounded-xl border-0 p-3 ring-1 ring-slate-300 focus:ring-2 focus:ring-teal-500" placeholder="In my last job, …" />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={() => { setFb(starFeedback(answer)); log('interview.practised', 'Practised a STAR answer'); }} disabled={!answer.trim()}>Get feedback</Button>
          <Button variant="secondary" onClick={() => { setAnswer(SAMPLE_STAR); setFb(null); }}>Use a sample answer</Button>
          <Button variant="ghost" onClick={() => { setQi((qi + 1) % qs.length); setAnswer(''); setFb(null); }}>Next question</Button>
        </div>
        {fb && (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="grid grid-cols-4 gap-2">
              {fb.parts.map((x) => (
                <div key={x.key} className={cn('rounded-xl p-3 text-center ring-1', x.found ? 'bg-emerald-50 ring-emerald-200' : 'bg-slate-50 ring-slate-200')}>
                  <div className={cn('text-2xl font-bold', x.found ? 'text-emerald-700' : 'text-slate-400')}>{x.key}</div>
                  <div className="text-xs text-slate-600">{x.label}</div>
                </div>
              ))}
              <div className="col-span-4 text-sm text-slate-600">Score {fb.score}/100 · {fb.words} words</div>
            </div>
            <ul className="space-y-1 text-sm text-slate-700">{fb.tips.map((t) => <li key={t}>• {t}</li>)}</ul>
          </div>
        )}
      </Card>
      <LinkedSteps areas={['interview']} />
    </div>
  );
}

export default function Career() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'jobs';
  return (
    <div>
      <PageHeader
        eyebrow={<span className="flex gap-2"><AreaIcon area="jobs" size="sm" /><AreaIcon area="credentials" size="sm" /><AreaIcon area="interview" size="sm" /></span>}
        title="Career & Learning"
        subtitle="Explained job matches, credential prep and interview practice. We never promise a job."
      />
      <Tabs
        className="mb-6"
        value={tab}
        onChange={(v) => setParams({ tab: v })}
        tabs={[
          { id: 'jobs', label: 'Jobs', icon: <Briefcase className="h-4 w-4" /> },
          { id: 'credentials', label: 'Credentials', icon: <GraduationCap className="h-4 w-4" /> },
          { id: 'interview', label: 'Interview', icon: <MessagesSquare className="h-4 w-4" /> },
        ]}
      />
      {tab === 'jobs' ? <Jobs /> : tab === 'credentials' ? <Credentials /> : <Interview />}
    </div>
  );
}
