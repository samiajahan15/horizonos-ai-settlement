import { Scale, AlertTriangle, FileText } from 'lucide-react';
import { canViewReferral } from "@/lib/consent";
import { useStore } from '@/store';
import { PortalPage } from '@/components/shell';
import { PortalHeader, ReviewQueue } from '@/components/portal';
import { Badge, Card, SectionTitle, Stat } from '@/components/ui';
import { PROFESSIONALS, PROVIDERS } from '@/seed/world';

/** Fictional consented cases. Only consented summaries are shown. */
const CASES = [
  { country: 'canada', id: 'Case K-117', summary: 'Engineer, Toronto. Work permit nearing its end date. Wants to understand options.', flags: ['Permit end date within planning window'], consent: 'Summary + dates, 30 days' },
  { country: 'canada', id: 'Case K-151', summary: 'Family of four. Received a refusal letter for a visitor visa for a relative.', flags: ['Refusal — possible appeal or reapplication'], consent: 'Summary only, 30 days' },
  { country: 'uk', id: 'Case U-214', summary: 'Nurse, Manchester. Question about changing employer under current visa.', flags: ['Status risk if employer changes'], consent: 'Summary + visa type, 7 days' },
];

export default function Attorney() {
  const jurisdiction = PROFESSIONALS.find((person) => person.role === 'attorney')?.country;
  const cases = CASES.filter((entry) => entry.country === jurisdiction);
  const reviews = useStore((s) => s.reviews).filter((r) => r.queue === 'attorney' && (r.country ?? (r.synthetic ? 'canada' : undefined)) === jurisdiction);
  const consents = useStore((s) => s.consents);
  const referrals = useStore((s) => s.referrals).filter((r) =>
    r.status !== 'draft' && r.status !== 'consent_required' &&
    PROVIDERS.some((p) => p.id === r.providerId && p.kind === 'Legal clinic' && p.country === jurisdiction) &&
    (!r.country || r.country === jurisdiction) && canViewReferral(r, consents),
  );
  return (
    <PortalPage>
      <PortalHeader icon={<Scale className="h-7 w-7" />} title="Attorney portal" subtitle="Consented cases, legal-risk flags and the review queue." who="Amara Okafor, Northstar Legal Clinic" />
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Waiting for review" value={reviews.filter((r) => r.status === 'pending').length} icon={<AlertTriangle className="h-5 w-5" />} />
        <Stat label="Consented cases" value={cases.length} icon={<FileText className="h-5 w-5" />} />
        <Stat label="Legal referrals" value={referrals.length} icon={<Scale className="h-5 w-5" />} />
      </div>
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3" data-story="review-queue">
          <SectionTitle>Review queue</SectionTitle>
          <p className="mb-3 text-sm text-slate-600">The assistant may not answer legal-status questions on its own. Your decision is recorded in the audit trail.</p>
          <ReviewQueue queue="attorney" actor="Attorney" />
        </div>
        <div className="space-y-4 lg:col-span-2">
          <SectionTitle>Consented cases (fictional)</SectionTitle>
          {cases.map((c) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-center justify-between"><span className="font-semibold text-navy-800">{c.id}</span><Badge tone="emerald">Consent: {c.consent}</Badge></div>
              <p className="mt-2 text-sm text-slate-600">{c.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1">{c.flags.map((f) => <Badge key={f} tone="rose"><AlertTriangle className="h-3 w-3" aria-hidden /> {f}</Badge>)}</div>
            </Card>
          ))}
        </div>
      </div>
    </PortalPage>
  );
}
