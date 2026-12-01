import { Link } from 'react-router-dom';
import { CalendarDays, MapPin, Send, UserRound } from 'lucide-react';
import { useStore } from '@/store';
import { PROFESSIONALS, PROVIDERS } from '@/seed/world';
import { AREAS } from '@/lib/areas';
import { AreaIcon, Badge, Button, Card, PageHeader, SectionTitle } from '@/components/ui';
import { LinkedSteps } from '@/components/linked';

const EVENTS = {
  canada: ['Newcomer coffee morning — Saturdays', 'Engineers networking night — monthly', 'Library conversation circle — Wednesdays'],
  uk: ['Community lunch — Sundays', 'Overseas nurses peer meet-up — monthly'],
  germany: ['Sprachcafé evening — Thursdays', 'International students welcome picnic'],
} as const;

export default function Community() {
  const country = useStore((s) => s.profile.country);
  const orgs = PROVIDERS.filter((p) => p.country === country);
  const mentors = PROFESSIONALS.filter((p) => p.country === country && (p.role === 'mentor' || p.role === 'caseworker'));
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={<AreaIcon area="community" size="sm" />} title="Community" subtitle="Groups, mentors and free services. All organisations here are fictional." />
      <div>
        <SectionTitle>Organisations near you</SectionTitle>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orgs.map((o) => (
            <Card key={o.id} className="flex flex-col p-5">
              <div className="flex items-start gap-3">
                <AreaIcon area={o.areas[0]} />
                <div>
                  <div className="font-semibold text-navy-800">{o.name}</div>
                  <div className="flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" aria-hidden />{o.city} · {o.kind}</div>
                </div>
              </div>
              <p className="mt-3 flex-1 text-sm text-slate-600">{o.description}</p>
              <div className="mt-3 flex flex-wrap gap-1">{o.areas.map((a) => <Badge key={a}>{AREAS[a].short}</Badge>)}</div>
              <Link to={`/app/referrals?provider=${o.id}&area=${o.areas[0]}`} className="mt-4"><Button variant="secondary" size="sm" className="w-full"><Send className="h-4 w-4" aria-hidden /> Ask for a referral</Button></Link>
            </Card>
          ))}
        </div>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <SectionTitle>Mentors and helpers</SectionTitle>
          <ul className="space-y-3">
            {mentors.map((m) => (
              <li key={m.id} className="flex items-center gap-3">
                <span className="rounded-full bg-emerald-50 p-2 text-emerald-700"><UserRound className="h-4 w-4" aria-hidden /></span>
                <div><div className="text-sm font-medium text-navy-800">{m.name} <span className="text-xs text-slate-400">(fictional)</span></div><div className="text-xs text-slate-500">{m.role === 'mentor' ? 'Mentor' : 'Caseworker'} · {m.org}</div></div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionTitle>Upcoming (sample) events</SectionTitle>
          <ul className="space-y-3">{EVENTS[country].map((e) => <li key={e} className="flex items-center gap-3 text-sm"><CalendarDays className="h-4 w-4 text-emerald-600" aria-hidden />{e}</li>)}</ul>
        </Card>
      </div>
      <LinkedSteps areas={['community']} />
    </div>
  );
}
