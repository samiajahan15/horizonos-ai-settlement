import { useState } from 'react';
import { HeartHandshake, CalendarDays, CheckCircle2, ArrowRight, Inbox } from 'lucide-react';
import { useStore } from '@/store';
import { PROFESSIONALS, PROVIDERS, REFERRAL_FLOW, REFERRAL_LABEL, type ReferralStatus } from '@/seed/world';
import { canViewReferral, expiresOn } from '@/lib/consent';
import { PortalPage } from '@/components/shell';
import { PortalHeader } from '@/components/portal';
import { AreaIcon, Badge, Button, Card, EmptyState, Stat, Tabs } from '@/components/ui';
import { ReferralStepper } from '@/components/referral';

const NEXT_LABEL: Partial<Record<ReferralStatus, string>> = {
  submitted: 'Accept',
  accepted: 'Schedule appointment',
  scheduled: 'Start',
  in_progress: 'Mark completed',
  completed: 'Plan follow-up',
};

export default function Nonprofit() {
  const s = useStore();
  const [filter, setFilter] = useState<'open' | 'done'>('open');
  // Only referrals past the consent step are visible to providers.
  const jurisdiction = PROFESSIONALS.find((person) => person.role === 'caseworker')?.country;
  const visible = s.referrals.filter((r) =>
    REFERRAL_FLOW.indexOf(r.status) >= 2 &&
    PROVIDERS.some((provider) => provider.id === r.providerId && provider.kind !== 'Legal clinic' && provider.country === jurisdiction) &&
    (!r.country || r.country === jurisdiction) && canViewReferral(r, s.consents),
  );
  const list = visible.filter((r) => (filter === 'open' ? !['completed', 'follow_up'].includes(r.status) : ['completed', 'follow_up'].includes(r.status)));
  const done = visible.filter((r) => ['completed', 'follow_up'].includes(r.status)).length;
  return (
    <PortalPage>
      <PortalHeader icon={<HeartHandshake className="h-7 w-7" />} title="Nonprofit portal" subtitle="Consented referrals, appointments, status updates and outcomes." who="Daniel Ferreira, Maple Bridge Newcomer Centre" />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="New referrals" value={visible.filter((r) => r.status === 'submitted').length} icon={<Inbox className="h-5 w-5" />} />
        <Stat label="Appointments booked" value={visible.filter((r) => r.status === 'scheduled').length} icon={<CalendarDays className="h-5 w-5" />} />
        <Stat label="Completion rate" value={`${visible.length ? Math.round((done / visible.length) * 100) : 0}%`} icon={<CheckCircle2 className="h-5 w-5" />} hint="Seeded rows are synthetic" />
      </div>
      <Tabs className="mb-4" value={filter} onChange={setFilter} tabs={[{ id: 'open', label: 'Open' }, { id: 'done', label: 'Completed' }]} />
      <div className="space-y-3" data-story="nonprofit-queue">
        {list.length === 0 && <EmptyState title="Nothing here" text="Referrals appear only after the client gives consent." />}
        {list.map((r) => {
          const p = PROVIDERS.find((x) => x.id === r.providerId);
          const permission = s.consents.find((entry) => entry.id === r.consentId);
          return (
            <Card key={r.id} className="p-5">
              <div className="flex flex-wrap items-start gap-3">
                <AreaIcon area={r.area} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 font-semibold text-navy-800">{r.client} {r.seeded ? <Badge>synthetic</Badge> : <Badge tone="teal">from this demo</Badge>}</div>
                  <div className="text-sm text-slate-500">{r.purpose} · to {p?.name}</div>
                  <div className="mt-1 text-xs text-slate-500">Shared fields: {r.fields.join(', ')}{permission && ' · Consent expires ' + expiresOn(permission)}</div>
                </div>
                <Badge tone="blue">{REFERRAL_LABEL[r.status]}</Badge>
              </div>
              <div className="mt-3"><ReferralStepper status={r.status} /></div>
              {r.status !== 'follow_up' && NEXT_LABEL[r.status] && (
                <div className="mt-3 flex items-center gap-3">
                  <Button size="sm" onClick={() => { s.advanceReferral(r.id, 'Provider'); if (useStore.getState().referrals.find((item) => item.id === r.id)?.status !== r.status) s.showToast('Referral updated.'); }}>
                    {NEXT_LABEL[r.status]} <ArrowRight className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </PortalPage>
  );
}
