import { CalendarClock, Scale, ShieldAlert } from 'lucide-react';
import { useStore } from '@/store';
import { STAGES } from '@/lib/planning/types';
import { STAGE_LABEL, STATUS_META } from '@/lib/areas';
import { AreaIcon, Button, Card, PageHeader, SectionTitle } from '@/components/ui';
import { LinkedSteps } from '@/components/linked';
import { fmtDate } from '@/components/task';
import { cn } from '@/lib/cn';

export default function CasePage() {
  const s = useStore();
  const caseTasks = s.tasks.filter((t) => t.category === 'case' && t.status !== 'archived');
  const deadlines = s.tasks.filter((t) => t.deadline && t.status !== 'completed' && t.status !== 'archived').sort((a, b) => a.deadline!.localeCompare(b.deadline!));
  const pending = s.reviews.filter((r) => !r.synthetic && r.status === 'pending').length;
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={<AreaIcon area="case" size="sm" />} title="My case" subtitle="Your timeline, checklist and dates in one place." />
      <div className="flex gap-3 rounded-2xl bg-indigo-50 p-4 text-sm text-indigo-900 ring-1 ring-indigo-100">
        <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden />
        HorizonOS never makes visa or status decisions. For anything about your legal status, ask a licensed professional.
      </div>
      <Card>
        <SectionTitle>Timeline</SectionTitle>
        <ol className="grid gap-4 md:grid-cols-3">
          {STAGES.map((st) => (
            <li key={st} className="rounded-2xl bg-slate-50 p-4">
              <div className="mb-2 text-sm font-semibold text-navy-800">{STAGE_LABEL[st]}</div>
              <ul className="space-y-2">
                {caseTasks.filter((t) => t.stage === st).map((t) => (
                  <li key={t.id} className="flex items-center gap-2 text-sm"><span className="h-2 w-2 rounded-full" style={{ background: STATUS_META[t.status].hex }} aria-hidden /><span className={cn(t.status === 'completed' && 'text-slate-400 line-through')}>{t.title}</span></li>
                ))}
                {!caseTasks.some((t) => t.stage === st) && <li className="text-sm text-slate-400">Nothing here yet</li>}
              </ul>
            </li>
          ))}
        </ol>
      </Card>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <SectionTitle><span className="flex items-center gap-2"><CalendarClock className="h-5 w-5 text-amber-600" aria-hidden />Dates to aim for</span></SectionTitle>
          {deadlines.length ? (
            <ul className="space-y-2">{deadlines.map((t) => <li key={t.id} className="flex justify-between gap-3 text-sm"><span className="text-navy-800">{t.title}</span><span className="shrink-0 text-slate-500">{fmtDate(t.deadline!)}</span></li>)}</ul>
          ) : <p className="text-sm text-slate-500">No dates set.</p>}
          <p className="mt-3 text-xs text-slate-500">Example dates for planning. Official deadlines come from official letters only.</p>
        </Card>
        <Card>
          <SectionTitle><span className="flex items-center gap-2"><Scale className="h-5 w-5 text-indigo-600" aria-hidden />Professional review</span></SectionTitle>
          <p className="text-sm text-slate-600">Ask a (fictional) licensed lawyer to check your status timeline. They see only what you share.</p>
          <p className="mt-2 text-sm text-slate-500">{pending ? `${pending} request${pending === 1 ? '' : 's'} waiting for review.` : 'No open requests.'}</p>
          <Button className="mt-4" onClick={() => { s.addReview({ kind: 'legal', title: 'Status timeline review', summary: 'Client asked a lawyer to check their permit dates and next steps.', from: 'Demo client', queue: 'attorney' }); s.log('review.requested', 'Asked for a legal review of the status timeline'); s.showToast('Sent to the attorney review queue.', 'info'); }}>Request a review</Button>
        </Card>
      </div>
      <LinkedSteps areas={['case']} />
    </div>
  );
}
