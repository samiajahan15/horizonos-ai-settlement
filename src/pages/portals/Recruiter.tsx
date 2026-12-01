import { useState } from 'react';
import { Briefcase, EyeOff, Send, Users, ShieldCheck } from 'lucide-react';
import { useStore } from '@/store';
import { CANDIDATES, JOBS, PROFESSIONALS } from '@/seed/world';
import { rankCandidates, MATCH_FIELDS, PROTECTED_FIELDS } from '@/lib/matching';
import { PortalPage } from '@/components/shell';
import { PortalHeader } from '@/components/portal';
import { Badge, Button, Card, ProgressBar, SectionTitle, Stat } from '@/components/ui';

const INTRO_LABEL = { consent_requested: 'Waiting for candidate consent', consented: 'Consented — waiting for human approval', approved: 'Approved — introduction sent (simulated)', declined: 'Declined or withdrawn' } as const;
const INTRO_TONE = { consent_requested: 'amber', consented: 'blue', approved: 'emerald', declined: 'slate' } as const;

export default function Recruiter() {
  const s = useStore();
  const [jobId, setJobId] = useState('jb-01');
  const jurisdiction = PROFESSIONALS.find((person) => person.role === 'recruiter')?.country;
  const jobs = JOBS.filter((entry) => entry.country === jurisdiction);
  const candidates = CANDIDATES.filter((entry) => entry.country === jurisdiction);
  const job = jobs.find((j) => j.id === jobId) ?? jobs[0];
  const ranked = rankCandidates(job, candidates);
  return (
    <PortalPage>
      <PortalHeader icon={<Briefcase className="h-7 w-7" />} title="Recruiter portal" subtitle="Opted-in candidates, explained skills matches and consented introductions." who="Priya Natarajan, Fictional Talent Partners" />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Opted-in candidates" value={candidates.filter((c) => c.optedIn).length} icon={<Users className="h-5 w-5" />} hint="Fictional" />
        <Stat label="Intro requests" value={s.intros.length} icon={<Send className="h-5 w-5" />} />
        <Stat label="Approved intros" value={s.intros.filter((i) => i.status === 'approved').length} icon={<ShieldCheck className="h-5 w-5" />} />
      </div>
      <Card className="mb-6 bg-navy-50 ring-navy-100">
        <div className="flex flex-col gap-4 md:flex-row">
          <EyeOff className="h-6 w-6 shrink-0 text-navy-700" aria-hidden />
          <div className="text-sm text-navy-800">
            <strong>Fair matching.</strong> Matching reads only: {MATCH_FIELDS.map((f) => (f === 'languageLevel' ? 'language level' : f === 'yearsExperience' ? 'years of experience' : f)).join(', ')}.
            It never reads {PROTECTED_FIELDS.join(', ')}. Nobody is rejected automatically — every candidate gets reasons and next steps.
          </div>
        </div>
      </Card>
      <label className="mb-4 flex items-center gap-3 text-sm font-medium text-navy-800">Job
        <select value={jobId} onChange={(e) => setJobId(e.target.value)} className="h-10 rounded-xl border-0 bg-white px-3 ring-1 ring-slate-300">
          {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} — {j.city}</option>)}
        </select>
      </label>
      <div className="grid gap-4 lg:grid-cols-2" data-story="candidates">
        {ranked.map(({ candidate: c, result: m }) => {
          const intro = s.intros.find((i) => i.candidateId === c.id && i.jobId === jobId);
          return (
            <Card key={c.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-navy-800">{c.alias}</div>
                  <div className="text-sm text-slate-500">{c.occupation} · {c.yearsExperience} years · {c.languageLevel} language</div>
                </div>
                <Badge tone={m.fit === 'Strong match' ? 'emerald' : m.fit === 'Partial match' ? 'blue' : 'slate'}>{m.fit}</Badge>
              </div>
              <ProgressBar pct={Math.round(m.score * 100)} className="my-3" />
              <div className="flex flex-wrap gap-1">{m.matched.map((k) => <Badge key={k} tone="emerald">{k}</Badge>)}{m.missing.map((k) => <Badge key={k} tone="amber">to build: {k}</Badge>)}</div>
              <ul className="mt-3 space-y-1 text-sm text-slate-600">{m.reasons.map((r) => <li key={r}>• {r}</li>)}</ul>
              <div className="mt-4">
                {intro ? <Badge tone={INTRO_TONE[intro.status]}>{INTRO_LABEL[intro.status]}</Badge> : (
                  <Button size="sm" onClick={() => { s.requestIntro(c.id, jobId); s.showToast('Request sent to the candidate. Nothing is shared until they agree.', 'info'); }}><Send className="h-4 w-4" aria-hidden /> Request interview introduction</Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      <SectionTitle>{' '}</SectionTitle>
      <p className="text-xs text-slate-500">Candidates who did not opt in are never shown. Introductions need the candidate’s consent and a human approval.</p>
    </PortalPage>
  );
}
