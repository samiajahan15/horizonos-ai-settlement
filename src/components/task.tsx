import { useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarClock, CheckCircle2, Lock, PlayCircle, Sparkles, UserCheck, Users } from 'lucide-react';
import { useStore } from '@/store';
import type { Task } from '@/lib/planning/types';
import { AREAS, STAGE_LABEL, STATUS_META, plural } from '@/lib/areas';
import { blockedBy, directUnlocks } from '@/lib/planning/graph';
import { PROVIDERS } from '@/seed/world';
import { AreaIcon, Badge, Button, Drawer, Why } from './ui';
import { SourceLink } from './ai';
import { cn } from '@/lib/cn';

export function StatusChip({ t }: { t: Task }) {
  if (t.suggested) return <Badge tone="violet"><Sparkles className="h-3 w-3" aria-hidden /> Suggested</Badge>;
  const m = STATUS_META[t.status];
  return <span className={cn('chip', m.chip)}><span className={cn('h-1.5 w-1.5 rounded-full', m.dot)} aria-hidden />{m.label}</span>;
}

export function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function TaskRow({ t, onOpen }: { t: Task; onOpen: (id: string) => void }) {
  const tasks = useStore((s) => s.tasks);
  const blockers = t.status === 'locked' ? blockedBy(t, tasks) : [];
  return (
    <button onClick={() => onOpen(t.id)} className={cn('flex w-full items-center gap-4 rounded-2xl bg-white p-4 text-left ring-1 ring-slate-200 transition hover:ring-teal-300', t.status === 'archived' && 'opacity-60')} data-task={t.id}>
      <AreaIcon area={t.category} />
      <div className="min-w-0 flex-1">
        <div className={cn('font-semibold text-navy-800', t.status === 'archived' && 'line-through')}>{t.title}</div>
        <div className="mt-0.5 truncate text-sm text-slate-500">
          {blockers.length ? `Blocked by: ${blockers.map((b) => b.title).join(', ')}` : t.deadline && t.status !== 'completed' ? `Aim for ${fmtDate(t.deadline)}` : AREAS[t.category].label}
        </div>
      </div>
      <StatusChip t={t} />
    </button>
  );
}

const STAKEHOLDER_KIND: Record<string, string> = {
  'Settlement agency': 'Settlement agency',
  'Language school': 'Language school',
  'Housing help desk': 'Housing help desk',
  'Immigration lawyer': 'Legal clinic',
  Mentor: 'Mentoring network',
  'Bridging program': 'Mentoring network',
};

export function TaskDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const tasks = useStore((s) => s.tasks);
  const profile = useStore((s) => s.profile);
  const complete = useStore((s) => s.completeTask);
  const start = useStore((s) => s.startTask);
  const review = useStore((s) => s.requestReview);
  const accept = useStore((s) => s.acceptSuggestion);
  const dismiss = useStore((s) => s.dismissSuggestion);
  const toast = useStore((s) => s.showToast);
  const nav = useNavigate();
  const t = tasks.find((x) => x.id === id);
  if (!t) return <Drawer open={false} onClose={onClose} title="">{null}</Drawer>;
  const blockers = blockedBy(t, tasks);
  const unlocks = directUnlocks(t.id, tasks);
  const prereqs = t.prerequisites.map((p) => tasks.find((x) => x.id === p)).filter((x): x is Task => !!x);
  const kind = STAKEHOLDER_KIND[t.stakeholder];
  const helpers = PROVIDERS.filter((p) => p.country === profile.country && (p.areas.includes(t.category) || p.kind === kind)).slice(0, 2);
  const area = AREAS[t.category];

  return (
    <Drawer open={!!id} onClose={onClose} title={<span className="flex items-center gap-3"><AreaIcon area={t.category} size="sm" />{t.title}</span>}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip t={t} />
          <Badge>{STAGE_LABEL[t.stage]}</Badge>
          <Badge tone={t.priority === 'high' ? 'rose' : t.priority === 'medium' ? 'blue' : 'slate'}>{t.priority === 'high' ? 'High priority' : t.priority === 'medium' ? 'Medium priority' : 'Low priority'}</Badge>
          {t.deadline && <Badge tone="amber"><CalendarClock className="h-3 w-3" aria-hidden /> Aim for {fmtDate(t.deadline)}</Badge>}
        </div>
        <p className="text-slate-700">{t.description}</p>

        <section className="rounded-2xl bg-teal-50 p-4 ring-1 ring-teal-100">
          <h3 className="mb-1 text-sm font-semibold text-teal-900">Why it matters</h3>
          <p className="text-sm text-teal-900">{t.why}</p>
          {t.rule && <p className="mt-2 text-xs text-teal-800">Why it is in your plan: {t.rule}</p>}
        </section>

        <section>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy-800">
            Needs first <Why>Steps that must be done before this one. A step becomes “Ready” when all of these are done.</Why>
          </h3>
          {prereqs.length ? (
            <ul className="space-y-1.5">
              {prereqs.map((p) => (
                <li key={p.id} className="flex items-center gap-2 text-sm">
                  {p.status === 'completed' || p.status === 'archived' ? <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden /> : <Lock className="h-4 w-4 text-slate-400" aria-hidden />}
                  <span className={p.status === 'completed' ? 'text-slate-500 line-through' : 'text-navy-800'}>{p.title}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">Nothing — you can start any time.</p>
          )}
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold text-navy-800">Unlocks next</h3>
          {unlocks.length ? (
            <ul className="space-y-1.5">
              {unlocks.map((u) => (
                <li key={u.id} className="flex items-center gap-2 text-sm text-navy-800"><ArrowRight className="h-4 w-4 text-teal-600" aria-hidden />{u.title}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">This is an end goal in your plan.</p>
          )}
        </section>

        {t.source_ids.length > 0 && (
          <section>
            <h3 className="mb-1 text-sm font-semibold text-navy-800">Sources</h3>
            {t.source_ids.map((s) => <SourceLink key={s} id={s} />)}
          </section>
        )}

        <section>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy-800"><Users className="h-4 w-4" aria-hidden /> Who can help</h3>
          <p className="mb-2 text-sm text-slate-600">{t.stakeholder === 'You' ? 'You can do this yourself.' : `Usually: ${t.stakeholder}.`}</p>
          {helpers.map((h) => (
            <div key={h.id} className="mb-2 flex items-center justify-between gap-2 rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <div>
                <div className="text-sm font-medium text-navy-800">{h.name}</div>
                <div className="text-xs text-slate-500">{h.kind} · {h.city} · fictional</div>
              </div>
              <Button size="sm" variant="secondary" onClick={() => { onClose(); nav(`/app/referrals?provider=${h.id}&area=${t.category}`); }}>Refer me</Button>
            </div>
          ))}
          <button className="text-sm font-medium text-teal-700 hover:underline" onClick={() => { onClose(); nav(area.route); }}>Open {area.label} tools</button>
        </section>

        {blockers.length > 0 && <div className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">Blocked by: {blockers.map((b) => b.title).join(', ')}</div>}

        <div className="sticky bottom-0 -mx-6 -mb-6 flex flex-col gap-2 border-t border-slate-200 bg-white p-4 sm:flex-row">
          {t.suggested ? (
            <>
              <Button className="flex-1" onClick={() => { accept(t.id); toast('Added to your plan.'); }}><Sparkles className="h-4 w-4" aria-hidden /> Accept suggestion</Button>
              <Button variant="secondary" onClick={() => { dismiss(t.id); onClose(); }}>Dismiss</Button>
            </>
          ) : t.status === 'available' || t.status === 'in_progress' ? (
            <>
              <Button
                size="lg"
                className="flex-1"
                data-story="complete-task"
                onClick={() => {
                  const n = complete(t.id);
                  onClose();
                  toast(n ? `Done! ${plural(n, 'step')} unlocked.` : 'Done! Nice work.');
                }}
              >
                <CheckCircle2 className="h-5 w-5" aria-hidden /> Mark as done
              </Button>
              {t.status === 'available' && <Button size="lg" variant="secondary" onClick={() => { start(t.id); toast('Marked as in progress.', 'info'); }}><PlayCircle className="h-5 w-5" aria-hidden /> Start</Button>}
              {t.requires_review && <Button size="lg" variant="secondary" onClick={() => { review(t.id); toast('Sent to a professional for review.', 'info'); }}><UserCheck className="h-5 w-5" aria-hidden /> Ask for review</Button>}
            </>
          ) : t.status === 'needs_review' ? (
            <p className="text-sm text-amber-800">A professional is reviewing this step. You will see their decision here.</p>
          ) : t.status === 'completed' ? (
            <p className="flex items-center gap-2 text-sm font-medium text-emerald-700"><CheckCircle2 className="h-4 w-4" aria-hidden /> Done</p>
          ) : t.status === 'archived' ? (
            <p className="text-sm text-slate-500">Not needed right now because your situation changed.</p>
          ) : (
            <p className="text-sm text-slate-600">Finish the steps above first. This step will become Ready on its own.</p>
          )}
        </div>
      </div>
    </Drawer>
  );
}
