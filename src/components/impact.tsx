import { useState } from 'react';
import { ArrowDown, ArrowUp, Archive, Baby, Briefcase, Check, MapPin, Plus, RotateCcw, Wallet, Sparkles, Lock, Unlock } from 'lucide-react';
import { useStore } from '@/store';
import { COUNTRIES } from '@/countries';
import { CHANGE_LABEL, type LifeChange } from '@/lib/planning/impact';
import type { ChangeKind, Task } from '@/lib/planning/types';
import { AREAS, STATUS_META, plural } from '@/lib/areas';
import { AreaIcon, Badge, Button, Modal } from './ui';
import { cn } from '@/lib/cn';

const CHIP: Record<ChangeKind, { label: string; cls: string; icon: typeof Plus }> = {
  added: { label: 'Added', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-200', icon: Plus },
  moved_up: { label: 'Moved up', cls: 'bg-blue-50 text-blue-800 ring-blue-200', icon: ArrowUp },
  moved_down: { label: 'Moved down', cls: 'bg-slate-100 text-slate-700 ring-slate-200', icon: ArrowDown },
  archived: { label: 'Archived', cls: 'bg-amber-50 text-amber-800 ring-amber-200', icon: Archive },
  restored: { label: 'Back in plan', cls: 'bg-teal-50 text-teal-800 ring-teal-200', icon: RotateCcw },
};

export function ChangeChip({ kind }: { kind: ChangeKind }) {
  const c = CHIP[kind];
  return (
    <span className={cn('chip', c.cls)}>
      <c.icon className="h-3 w-3" aria-hidden /> {c.label}
    </span>
  );
}

/** "What if life changes?" picker. */
export function LifeChangeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useStore((s) => s.profile);
  const propose = useStore((s) => s.proposeChange);
  const cities = COUNTRIES[profile.country].cities.filter((c) => c !== profile.city);
  const [city, setCity] = useState(cities[0]);
  const options: { change: LifeChange; icon: typeof Wallet; hint: string }[] = [
    { change: { kind: 'budget_drop' }, icon: Wallet, hint: 'Free options move up' },
    { change: { kind: 'job_offer' }, icon: Briefcase, hint: 'Job search turns into onboarding' },
    { change: { kind: 'new_city', city }, icon: MapPin, hint: 'Housing and local help move up' },
    { change: { kind: 'family_joins' }, icon: Baby, hint: 'School and family steps added' },
  ];
  return (
    <Modal open={open} onClose={onClose} title="What changed in your life?">
      <p className="mb-4 text-sm text-slate-600">Pick one. We will show you exactly what changes in your plan before anything is saved.</p>
      <div className="grid gap-3">
        {options.map(({ change, icon: Icon, hint }) => (
          <button
            key={change.kind}
            onClick={() => {
              propose(change);
              onClose();
            }}
            className="flex items-center gap-4 rounded-2xl p-4 text-left ring-1 ring-slate-200 transition hover:bg-teal-50 hover:ring-teal-300"
          >
            <span className="rounded-xl bg-navy-50 p-3 text-navy-700"><Icon className="h-5 w-5" aria-hidden /></span>
            <span className="flex-1">
              <span className="block font-semibold text-navy-800">{CHANGE_LABEL[change.kind].title}</span>
              <span className="block text-sm text-slate-500">{hint}</span>
            </span>
          </button>
        ))}
      </div>
      {cities.length > 0 && (
        <label className="mt-4 flex items-center gap-2 text-sm text-slate-600">
          New city:
          <select value={city} onChange={(e) => setCity(e.target.value)} className="rounded-lg border-0 bg-slate-100 px-2 py-1 ring-1 ring-slate-200">
            {cities.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      )}
    </Modal>
  );
}

function MiniTask({ t, kind }: { t: Task; kind?: ChangeKind }) {
  return (
    <li className={cn('flex items-center gap-3 rounded-xl bg-white p-3 ring-1', kind ? 'ring-teal-200' : 'ring-slate-100')}>
      <AreaIcon area={t.category} size="sm" />
      <span className={cn('flex-1 text-sm', t.status === 'archived' ? 'text-slate-400 line-through' : 'text-navy-800')}>{t.title}</span>
      {kind ? <ChangeChip kind={kind} /> : <span className={cn('chip', STATUS_META[t.status].chip)}>{STATUS_META[t.status].label}</span>}
    </li>
  );
}

/** Global Impact view — opens whenever a change is pending. */
export function ImpactView() {
  const p = useStore((s) => s.pendingImpact);
  const accept = useStore((s) => s.acceptImpact);
  const reject = useStore((s) => s.rejectImpact);
  const toast = useStore((s) => s.showToast);
  if (!p) return null;
  const changed = new Map(p.diff.changes.map((c) => [c.taskId, c]));
  const before = p.before.filter((t) => t.status !== 'archived' && t.status !== 'completed');
  const after = p.after.filter((t) => (t.status !== 'archived' && t.status !== 'completed') || changed.has(t.id));
  const title = (id: string) => p.after.find((t) => t.id === id)?.title ?? id;
  const kept = p.after.filter((t) => t.status === 'completed').length;
  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-navy-900/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="impact-title">
      <div className="mx-auto my-6 max-w-5xl rounded-3xl bg-paper p-6 shadow-2xl sm:p-8" data-story="impact-view">
        <Badge tone="teal"><Sparkles className="h-3 w-3" aria-hidden /> Impact preview — nothing is saved yet</Badge>
        <h2 id="impact-title" className="mt-3 text-3xl font-bold">{p.headline}</h2>
        <p className="mt-2 text-slate-600">
          Your {plural(kept, 'finished step')} {kept === 1 ? 'stays' : 'stay'} finished. Steps you no longer need are archived, not deleted.
        </p>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Before</h3>
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {before.map((t) => <MiniTask key={t.id} t={t} />)}
            </ul>
          </div>
          <div className="card p-5 ring-teal-200">
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-teal-700">After</h3>
            <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
              {[...after].sort((a, b) => (changed.has(b.id) ? 1 : 0) - (changed.has(a.id) ? 1 : 0)).map((t) => <MiniTask key={t.id} t={t} kind={changed.get(t.id)?.kind} />)}
            </ul>
          </div>
        </div>

        <div className="mt-6 card p-5">
          <h3 className="mb-3 font-semibold">Why each step changed</h3>
          <ul className="space-y-3">
            {p.diff.changes.map((c) => {
              const t = p.after.find((x) => x.id === c.taskId);
              return (
                <li key={c.taskId} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3">
                  <ChangeChip kind={c.kind} />
                  <span className="font-medium text-navy-800">{c.title}</span>
                  {t && <span className={cn('text-xs', AREAS[t.category].text)}>{AREAS[t.category].short}</span>}
                  <span className="text-sm text-slate-600 sm:ml-auto sm:max-w-md sm:text-right">{c.reason}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-100">
            <div className="mb-2 flex items-center gap-2 font-semibold text-emerald-900"><Unlock className="h-4 w-4" aria-hidden /> Newly ready</div>
            {p.diff.newlyUnlocked.length ? <ul className="list-disc pl-5 text-sm text-emerald-900">{p.diff.newlyUnlocked.map((id) => <li key={id}>{title(id)}</li>)}</ul> : <p className="text-sm text-emerald-800">No new steps become ready right away.</p>}
          </div>
          <div className="rounded-2xl bg-slate-100 p-4 ring-1 ring-slate-200">
            <div className="mb-2 flex items-center gap-2 font-semibold text-slate-800"><Lock className="h-4 w-4" aria-hidden /> Newly blocked</div>
            {p.diff.newlyBlocked.length ? <ul className="list-disc pl-5 text-sm text-slate-700">{p.diff.newlyBlocked.map((id) => <li key={id}>{title(id)}</li>)}</ul> : <p className="text-sm text-slate-600">Nothing you could do before is blocked now.</p>}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button
            size="lg"
            className="flex-1"
            data-story="impact-accept"
            onClick={() => {
              accept();
              toast('New plan saved. You can see every version in Privacy.');
            }}
          >
            <Check className="h-5 w-5" aria-hidden /> Accept new plan
          </Button>
          <Button size="lg" variant="secondary" className="flex-1" onClick={() => { reject(); toast('Kept your plan as it was.', 'info'); }}>
            Keep my plan
          </Button>
        </div>
      </div>
    </div>
  );
}
