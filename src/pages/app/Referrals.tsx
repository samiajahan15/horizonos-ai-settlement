import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Inbox, Send, ShieldCheck, Undo2, Briefcase } from 'lucide-react';
import { useStore } from '@/store';
import { CANDIDATES, JOBS, PROVIDERS } from '@/seed/world';
import { SERVICE_AREAS, type ServiceArea } from '@/lib/planning/types';
import { AREAS } from '@/lib/areas';
import { consentActive, expiresOn } from '@/lib/consent';
import { AreaIcon, Badge, Button, Card, EmptyState, PageHeader, SectionTitle } from '@/components/ui';
import { ConsentDialog } from '@/components/consent';
import { ReferralStepper } from '@/components/referral';
import { cn } from '@/lib/cn';

const FIELD_OPTIONS = ['Destination city', 'Service needed', 'Language level', 'Budget range', 'Household size', 'Occupation', 'Skills summary'];

export default function Referrals() {
  const s = useStore();
  const [params] = useSearchParams();
  const providers = PROVIDERS.filter((p) => p.country === s.profile.country);
  const [providerId, setProviderId] = useState(params.get('provider') ?? providers[0]?.id ?? '');
  const [area, setArea] = useState<ServiceArea>((params.get('area') as ServiceArea) ?? 'community');
  const [purpose, setPurpose] = useState('');
  const [fields, setFields] = useState<string[]>(['Destination city', 'Service needed', 'Language level']);
  const [consentFor, setConsentFor] = useState<string | null>(null);
  const mine = s.referrals.filter((r) => !r.seeded);
  const pendingIntros = s.intros.filter((i) => i.status === 'consent_requested');
  const pending = useMemo(() => mine.find((r) => r.id === consentFor), [mine, consentFor]);
  const provider = PROVIDERS.find((p) => p.id === providerId);

  function submit() {
    const id = s.createReferral({ providerId, area, purpose: purpose.trim() || `${AREAS[area].label} help`, fields });
    setConsentFor(id);
    setPurpose('');
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Referrals" subtitle="Ask a (fictional) organisation for help. You choose exactly what to share, and for how long." />

      {pendingIntros.length > 0 && (
        <Card className="ring-teal-200">
          <SectionTitle><span className="flex items-center gap-2"><Briefcase className="h-5 w-5 text-sky-600" aria-hidden />Introduction requests</span></SectionTitle>
          {pendingIntros.map((i) => {
            const job = JOBS.find((j) => j.id === i.jobId);
            const cand = CANDIDATES.find((c) => c.id === i.candidateId);
            return (
              <div key={i.id} className="flex flex-col gap-3 rounded-xl bg-sky-50 p-4 sm:flex-row sm:items-center">
                <div className="flex-1 text-sm"><strong>A recruiter</strong> would like to introduce {cand?.alias ?? 'you'} for <strong>{job?.title}</strong> at {job?.employer}. They saw your skills only.</div>
                <Button size="sm" onClick={() => { s.consentIntro(i.id); s.showToast('Consent saved. A person approves before anything is sent.', 'info'); }}><ShieldCheck className="h-4 w-4" aria-hidden /> Agree to share 3 fields</Button>
              </div>
            );
          })}
        </Card>
      )}

      <Card>
        <SectionTitle>New referral</SectionTitle>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-navy-800">Organisation
            <select value={providerId} onChange={(e) => setProviderId(e.target.value)} className="mt-1 h-11 w-full rounded-xl border-0 bg-white px-3 ring-1 ring-slate-300">
              {providers.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.kind}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-navy-800">Service
            <select value={area} onChange={(e) => setArea(e.target.value as ServiceArea)} className="mt-1 h-11 w-full rounded-xl border-0 bg-white px-3 ring-1 ring-slate-300">
              {SERVICE_AREAS.map((a) => <option key={a} value={a}>{AREAS[a].label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium text-navy-800 md:col-span-2">What do you need help with?
            <input value={purpose} onChange={(e) => setPurpose(e.target.value)} maxLength={140} placeholder="For example: help finding an affordable room" className="mt-1 h-11 w-full rounded-xl border-0 px-3 ring-1 ring-slate-300 focus:ring-2 focus:ring-teal-500" />
          </label>
        </div>
        <fieldset className="mt-4">
          <legend className="text-sm font-medium text-navy-800">What to share (only these)</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {FIELD_OPTIONS.map((f) => {
              const on = fields.includes(f);
              return (
                <button key={f} type="button" aria-pressed={on} onClick={() => setFields((x) => (on ? x.filter((y) => y !== f) : [...x, f]))} className={cn('chip px-3 py-1.5 text-sm', on ? 'bg-teal-600 text-white ring-teal-600' : 'bg-white text-slate-700 ring-slate-300')}>
                  {f}
                </button>
              );
            })}
          </div>
        </fieldset>
        <Button className="mt-6" size="lg" onClick={submit} disabled={!providerId || fields.length === 0}><Send className="h-5 w-5" aria-hidden /> Continue to consent</Button>
        {provider && <p className="mt-2 text-xs text-slate-500">{provider.name} is fictional. No real organisation is contacted.</p>}
      </Card>

      <div data-story="referral-list">
        <SectionTitle>My referrals</SectionTitle>
        {mine.length === 0 ? (
          <EmptyState icon={<Inbox className="h-8 w-8" />} title="No referrals yet" text="When you ask an organisation for help, you will follow every step here." />
        ) : (
          <div className="space-y-4">
            {mine.map((r) => {
              const p = PROVIDERS.find((x) => x.id === r.providerId);
              const c = s.consents.find((x) => x.id === r.consentId);
              return (
                <Card key={r.id} className="p-5">
                  <div className="flex flex-wrap items-start gap-3">
                    <AreaIcon area={r.area} />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-navy-800">{p?.name}</div>
                      <div className="text-sm text-slate-500">{r.purpose}</div>
                    </div>
                    {c && consentActive(c) ? <Badge tone="emerald"><ShieldCheck className="h-3 w-3" aria-hidden /> Sharing until {expiresOn(c)}</Badge> : <Badge tone="amber">{c ? (c.withdrawnAt ? 'Withdrawn · expiry date ' : 'Expired ') + expiresOn(c) : 'No active consent'}</Badge>}
                  </div>
                  <div className="mt-4"><ReferralStepper status={r.status} /></div>
                  {r.appointment && <p className="mt-3 text-sm text-slate-600">Appointment: {new Date(r.appointment).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' })}</p>}
                  {r.outcome && <p className="mt-1 text-sm text-slate-600">Outcome: {r.outcome}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    {r.status === 'consent_required' && <Button size="sm" onClick={() => setConsentFor(r.id)}><ShieldCheck className="h-4 w-4" aria-hidden /> Review and agree</Button>}
                    {c && consentActive(c) && <Button size="sm" variant="secondary" onClick={() => { s.withdrawConsent(c.id); s.showToast('Consent withdrawn. Sharing stopped.', 'info'); }}><Undo2 className="h-4 w-4" aria-hidden /> Withdraw consent</Button>}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <ConsentDialog
        open={!!pending}
        req={pending ? { recipient: PROVIDERS.find((p) => p.id === pending.providerId)?.name ?? 'Provider', purpose: pending.purpose, fields: pending.fields } : null}
        onClose={() => setConsentFor(null)}
        onGrant={(days) => {
          s.grantReferralConsent(pending!.id, days);
          setConsentFor(null);
          s.showToast('Referral sent. You can follow it below.');
        }}
      />
    </div>
  );
}
