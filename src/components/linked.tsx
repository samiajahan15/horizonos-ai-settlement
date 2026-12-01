import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Map } from 'lucide-react';
import { useStore } from '@/store';
import type { ServiceArea } from '@/lib/planning/types';
import { AREAS } from '@/lib/areas';
import { Card, SectionTitle } from './ui';
import { TaskDrawer, TaskRow } from './task';

/** Shows the plan steps a service page is linked to. Every service workflow uses this. */
export function LinkedSteps({ areas }: { areas: ServiceArea[] }) {
  const tasks = useStore((s) => s.tasks).filter((t) => areas.includes(t.category) && t.status !== 'archived');
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Card>
      <SectionTitle action={<Link to="/app/roadmap" className="link text-sm">Open My Plan</Link>}>
        <span className="flex items-center gap-2"><Map className="h-5 w-5 text-teal-600" aria-hidden /> Your plan steps for {areas.map((a) => AREAS[a].short).join(' & ')}</span>
      </SectionTitle>
      {tasks.length ? (
        <div className="space-y-2">{tasks.map((t) => <TaskRow key={t.id} t={t} onOpen={setOpen} />)}</div>
      ) : (
        <p className="text-sm text-slate-500">No steps for this service in your plan right now. That is okay — your plan only shows what fits you.</p>
      )}
      <TaskDrawer id={open} onClose={() => setOpen(null)} />
    </Card>
  );
}
