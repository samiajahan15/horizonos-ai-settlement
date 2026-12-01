import { useState, type ReactNode } from 'react';
import { CheckCircle2, Pencil, XCircle, Lock, Inbox } from 'lucide-react';
import { useStore, type ReviewItem } from '@/store';
import { Badge, Button, EmptyState, SandboxBadge, Tabs } from './ui';
import { PROFESSIONALS } from '@/seed/world';
import { maskPII, PII_WARNING } from '@/lib/ai/compliance';
import { cn } from '@/lib/cn';

export function PortalHeader({ icon, title, subtitle, who }: { icon: ReactNode; title: string; subtitle: string; who: string }) {
  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-center gap-2">
        <SandboxBadge />
        <Badge tone="navy"><Lock className="h-3 w-3" aria-hidden /> Demo view — no real access is granted</Badge>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <span className="rounded-2xl bg-navy-800 p-3 text-white">{icon}</span>
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
          <p className="text-slate-600">{subtitle}</p>
        </div>
      </div>
      <p className="mt-2 text-sm text-slate-500">Signed in as (fictional): {who}</p>
    </div>
  );
}

const KIND_LABEL: Record<ReviewItem['kind'], string> = { legal: 'Legal status', sharing: 'Sharing', recruiter_intro: 'Recruiter introduction', low_confidence: 'Low confidence' };
const STATUS_TONE = { pending: 'amber', approved: 'emerald', revised: 'blue', rejected: 'rose' } as const;

export function ReviewQueue({ queue, actor }: { queue: 'attorney' | 'admin'; actor: string }) {
  const jurisdiction = PROFESSIONALS.find((person) => person.role === 'attorney')?.country;
  const reviews = useStore((s) => s.reviews).filter((r) => r.queue === queue && (queue !== 'attorney' || (r.country ?? (r.synthetic ? 'canada' : undefined)) === jurisdiction));
  const decide = useStore((s) => s.decideReview);
  const toast = useStore((s) => s.showToast);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [queued, setQueued] = useState<string | null>(null);
  const [reasonNeeded, setReasonNeeded] = useState<string | null>(null);
  function queueDecision(item: ReviewItem, decision: 'approved' | 'revised' | 'rejected') {
    if (queued) return;
    const raw = notes[item.id]?.trim() ?? '';
    if (decision !== 'approved' && !raw) {
      setReasonNeeded(item.id);
      return;
    }
    const safe = maskPII(raw);
    if (raw !== safe) setNotes((previous) => ({ ...previous, [item.id]: safe }));
    setReasonNeeded(null);
    setQueued(item.id);
    const timer = window.setTimeout(() => {
      if (useStore.getState().reviews.find((review) => review.id === item.id) === item) decide(item.id, decision, safe);
      setQueued(null);
    }, 5000);
    toast((raw !== safe ? PII_WARNING + ' ' : '') + actor + ' decision queued.', 'info', () => {
      window.clearTimeout(timer);
      setQueued(null);
      toast('Decision undone.', 'info');
    });
  }
  const [filter, setFilter] = useState<"pending" | "decided">("pending");
  if (!reviews.length) return <EmptyState icon={<Inbox className="h-8 w-8" />} title="Queue is empty" text="New items appear when the assistant sends something for human review." />;
  const sorted = reviews.filter((item) => filter === "pending" ? item.status === "pending" : item.status !== "pending").sort((a, b) => (a.status === 'pending' ? -1 : 1) - (b.status === 'pending' ? -1 : 1) || b.createdAt.localeCompare(a.createdAt));
  return (
    <div>
      <Tabs className="mb-4" value={filter} onChange={setFilter} tabs={[
        { id: 'pending', label: 'Pending (' + reviews.filter((item) => item.status === 'pending').length + ')' },
        { id: 'decided', label: 'Decided' },
      ]} />
      {sorted.length === 0 && <EmptyState title={filter === 'pending' ? 'You’re caught up' : 'No decisions yet'} text={filter === 'pending' ? 'Past decisions are in the Decided tab.' : 'Decisions appear after a reviewer acts.'} />}
      <ul className="space-y-3">
      {sorted.map((r) => (
        <li key={r.id} className={cn('rounded-2xl bg-white p-4 ring-1', r.status === 'pending' ? 'ring-amber-200' : 'ring-slate-200')}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-navy-800">{r.title}</span>
            <Badge>{KIND_LABEL[r.kind]}</Badge>
            <Badge tone={STATUS_TONE[r.status]}>{r.status}</Badge>
            {r.synthetic && <Badge tone="slate">synthetic</Badge>}
            <span className="ml-auto text-xs text-slate-500">{r.from} · {new Date(r.createdAt).toLocaleDateString('en-CA', { dateStyle: 'medium' })}</span>
          </div>
          <p className="mt-2 text-sm text-slate-600">{r.summary}</p>
          {r.note && <p className="mt-1 text-sm text-slate-500">Reviewer note: {r.note}</p>}
          {reasonNeeded === r.id && <p role="alert" className="mt-2 text-sm text-rose-700">Enter a reason before revising or rejecting.</p>}
          {r.status === 'pending' && (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input value={notes[r.id] ?? ''} onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))} placeholder="Reason required for Revise or Reject" aria-label="Reviewer note" aria-invalid={reasonNeeded === r.id} disabled={queued !== null} className="h-9 flex-1 rounded-lg border-0 px-3 text-sm ring-1 ring-slate-300" />
              <Button size="sm" variant="success" disabled={queued !== null} onClick={() => queueDecision(r, 'approved')}><CheckCircle2 className="h-4 w-4" aria-hidden /> Approve</Button>
              <Button size="sm" variant="secondary" disabled={queued !== null} onClick={() => queueDecision(r, 'revised')}><Pencil className="h-4 w-4" aria-hidden /> Revise</Button>
              <Button size="sm" variant="danger" disabled={queued !== null} onClick={() => queueDecision(r, 'rejected')}><XCircle className="h-4 w-4" aria-hidden /> Reject</Button>
            </div>
          )}
        </li>
      ))}
      </ul>
    </div>
  );
}
