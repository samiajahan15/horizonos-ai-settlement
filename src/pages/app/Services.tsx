import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useStore } from '@/store';
import { AREAS } from '@/lib/areas';
import { SERVICE_AREAS } from '@/lib/planning/types';
import { AreaIcon, PageHeader } from '@/components/ui';

export default function Services() {
  const tasks = useStore((s) => s.tasks);
  return (
    <div>
      <PageHeader title="Services" subtitle="Nine services, all linked to your plan. Pick one to open its tools." />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {SERVICE_AREAS.map((a) => {
          const m = AREAS[a];
          const inPlan = tasks.filter((t) => t.category === a && t.status !== 'archived' && !t.suggested);
          const ready = inPlan.filter((t) => t.status === 'available' || t.status === 'in_progress').length;
          return (
            <Link key={a} to={m.route} className="card flex flex-col items-start gap-3 p-5 transition hover:-translate-y-0.5 hover:ring-teal-300">
              <AreaIcon area={a} size="lg" />
              <div>
                <div className="font-semibold text-navy-800">{m.label}</div>
                <div className="text-sm text-slate-500">{m.blurb}</div>
              </div>
              <div className="text-xs text-slate-500">{inPlan.length ? `${ready} ready · ${inPlan.length} in your plan` : 'Not in your plan right now'}</div>
            </Link>
          );
        })}
      </div>
      <Link to="/app/simulator" className="card mt-6 flex items-center gap-4 p-5 hover:ring-teal-300">
        <span className="rounded-xl bg-navy-50 p-3 text-navy-700"><Compass className="h-6 w-6" aria-hidden /></span>
        <div>
          <div className="font-semibold text-navy-800">Pathway Simulator</div>
          <div className="text-sm text-slate-500">Compare destinations, budgets and job-search vs training side by side.</div>
        </div>
      </Link>
    </div>
  );
}
