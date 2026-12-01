import { memo, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ReactFlow, Background, Controls, MiniMap, Handle, Position, type Node, type Edge, type NodeProps } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { GitBranch, ListChecks, Clock, History, RefreshCw } from 'lucide-react';
import { useStore, progressOf } from '@/store';
import { criticalPath, depths, diffPlans } from '@/lib/planning/graph';
import { SERVICE_AREAS, STAGES, type Task, type ServiceArea } from '@/lib/planning/types';
import { AREAS, STAGE_LABEL, STATUS_META, plural } from '@/lib/areas';
import { Badge, Button, Card, PageHeader, ProgressBar, Tabs, Why } from '@/components/ui';
import { TaskDrawer, TaskRow } from '@/components/task';
import { LifeChangeDialog, ChangeChip } from '@/components/impact';
import { cn } from '@/lib/cn';

type TaskNodeData = { task: Task; critical: boolean };
type LabelNodeData = { area: ServiceArea };

const TaskNode = memo(({ data }: NodeProps<Node<TaskNodeData>>) => {
  const t = data.task;
  const a = AREAS[t.category];
  const Icon = a.icon;
  const st = STATUS_META[t.status];
  return (
    <div
      className={cn('flex w-[200px] items-center gap-2 rounded-2xl border-2 bg-white px-3 py-2 shadow-sm', t.status === 'archived' && 'opacity-50')}
      style={{ borderColor: t.suggested ? '#8b5cf6' : st.hex }}
      title={`${t.title} — ${st.label}`}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-slate-300" />
      <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', a.bg, a.text)}><Icon className="h-4 w-4" aria-hidden /></span>
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-xs font-semibold text-navy-800', t.status === 'archived' && 'line-through')}>{t.title}</span>
        <span className="flex items-center gap-1 text-[10px] text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: st.hex }} /> {t.suggested ? 'Suggested' : st.label}
          {data.critical && t.status !== 'completed' && <span className="ml-1 rounded bg-rose-50 px-1 text-rose-700">key path</span>}
        </span>
      </span>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-slate-300" />
    </div>
  );
});
TaskNode.displayName = 'TaskNode';

const LabelNode = memo(({ data }: NodeProps<Node<LabelNodeData>>) => {
  const a = AREAS[data.area];
  return <div className={cn('rounded-lg px-2 py-1 text-xs font-semibold', a.bg, a.text)}>{a.short}</div>;
});
LabelNode.displayName = 'LabelNode';

const nodeTypes = { task: TaskNode, label: LabelNode };

function useLayout(tasks: Task[], showArchived: boolean) {
  return useMemo(() => {
    const visible = tasks.filter((t) => showArchived || t.status !== 'archived');
    const d = depths(visible);
    const cp = new Set(criticalPath(visible).path);
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    let y = 0;
    for (const area of SERVICE_AREAS) {
      const inArea = visible.filter((t) => t.category === area);
      if (!inArea.length) continue;
      const perDepth = new Map<number, number>();
      nodes.push({ id: `label-${area}`, type: 'label', position: { x: -110, y: y + 10 }, data: { area }, draggable: false, selectable: false });
      let rows = 1;
      for (const t of inArea) {
        const depth = d.get(t.id) ?? 0;
        const row = perDepth.get(depth) ?? 0;
        perDepth.set(depth, row + 1);
        rows = Math.max(rows, row + 1);
        nodes.push({ id: t.id, type: 'task', position: { x: depth * 250, y: y + row * 64 }, data: { task: t, critical: cp.has(t.id) } });
      }
      y += rows * 64 + 36;
    }
    const ids = new Set(visible.map((t) => t.id));
    for (const t of visible) {
      for (const p of t.prerequisites) {
        if (!ids.has(p)) continue;
        const src = visible.find((x) => x.id === p)!;
        edges.push({
          id: `${p}->${t.id}`,
          source: p,
          target: t.id,
          animated: t.status === 'available' && src.status === 'completed',
          style: { stroke: src.status === 'completed' ? '#10b981' : '#cbd5e1', strokeWidth: 2 },
        });
      }
    }
    return { nodes, edges };
  }, [tasks, showArchived]);
}

function Legend() {
  const items = ['completed', 'available', 'locked', 'needs_review'] as const;
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
      {items.map((k) => (
        <span key={k} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_META[k].hex }} />{k === 'completed' ? 'Done' : k === 'available' ? 'Ready' : k === 'locked' ? 'Locked' : 'Review'}</span>
      ))}
      <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-violet-500" />Suggested</span>
    </div>
  );
}

function Versions() {
  const versions = useStore((s) => s.versions);
  if (versions.length < 2) return <p className="text-sm text-slate-500">Only one version so far. When your plan changes, each version is saved here.</p>;
  return (
    <ol className="space-y-4">
      {[...versions].reverse().map((v, i, arr) => {
        const prev = arr[i + 1];
        const diff = prev ? diffPlans(prev.tasks, v.tasks) : null;
        return (
          <li key={v.id} className="rounded-xl bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-navy-800">Version {v.number}</span>
              <span className="text-xs text-slate-500">{new Date(v.createdAt).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' })}</span>
            </div>
            <div className="text-sm text-slate-600">{v.reason}</div>
            {diff && diff.changes.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {diff.changes.slice(0, 6).map((c) => <li key={c.taskId} className="flex items-center gap-1 text-xs"><ChangeChip kind={c.kind} /> {c.title}</li>)}
              </ul>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default function Roadmap() {
  const tasks = useStore((s) => s.tasks);
  const [params, setParams] = useSearchParams();
  const view = (params.get('view') as 'graph' | 'list') ?? (typeof window !== 'undefined' && window.innerWidth < 640 ? 'list' : 'graph');
  const [open, setOpen] = useState<string | null>(null);
  const [archived, setArchived] = useState(false);
  const [life, setLife] = useState(false);
  const { nodes, edges } = useLayout(tasks, archived);
  const cp = criticalPath(tasks);
  const p = progressOf(tasks);

  return (
    <div>
      <PageHeader
        title="My Plan"
        subtitle={`${p.done} of ${plural(p.total, 'step')} done. Click any step to see why it matters and what it unlocks.`}
        action={<Button variant="secondary" onClick={() => setLife(true)}><RefreshCw className="h-4 w-4" aria-hidden /> What if life changes?</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={view} onChange={(v) => setParams({ view: v })} tabs={[{ id: 'graph', label: 'Map', icon: <GitBranch className="h-4 w-4" /> }, { id: 'list', label: 'Checklist', icon: <ListChecks className="h-4 w-4" /> }]} />
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone="rose"><Clock className="h-3 w-3" aria-hidden /> Key path: about {cp.days} days left (illustrative)</Badge>
          <Why label="Key path?">The longest chain of steps that depend on each other. Delays here delay your whole plan. Day counts are rough examples.</Why>
          <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} className="rounded" /> Show archived</label>
        </div>
      </div>

      {view === 'graph' ? (
        <div className="card overflow-hidden" data-story="plan-graph">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2"><Legend /><span className="hidden text-xs text-slate-500 sm:inline">Left to right: what to do first → later</span></div>
          <div className="h-[440px] sm:h-[560px]">
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              fitView
              fitViewOptions={{ padding: 0.15 }}
              minZoom={0.2}
              nodesDraggable={false}
              nodesConnectable={false}
              onNodeClick={(_, n) => n.type === 'task' && setOpen(n.id)}
              proOptions={{ hideAttribution: true }}
            >
              <Background gap={24} color="#e2e8f0" />
              <MiniMap pannable zoomable nodeColor={(n) => (n.type === 'task' ? STATUS_META[(n.data as TaskNodeData).task.status].hex : 'transparent')} ariaLabel="Plan overview" />
              <Controls showInteractive={false} aria-label="Zoom controls (the square button fits the whole plan)" />
            </ReactFlow>
          </div>
        </div>
      ) : (
        <div className="space-y-6" data-story="plan-graph">
          {STAGES.map((st) => {
            const list = tasks.filter((t) => t.stage === st && (archived || t.status !== 'archived'));
            const sp = progressOf(list);
            return (
              <Card key={st}>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <h2 className="text-xl font-semibold">{STAGE_LABEL[st]}</h2>
                  <span className="text-sm text-slate-500">{sp.done}/{sp.total}</span>
                </div>
                <ProgressBar pct={sp.pct} className="mb-4" />
                <div className="space-y-2">
                  {list.length ? list.map((t) => <TaskRow key={t.id} t={t} onOpen={setOpen} />) : <p className="text-sm text-slate-500">No steps in this stage yet.</p>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="mt-6">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><History className="h-5 w-5 text-slate-500" aria-hidden /> Plan versions</h2>
        <Versions />
      </Card>

      <TaskDrawer id={open} onClose={() => setOpen(null)} />
      <LifeChangeDialog open={life} onClose={() => setLife(false)} />
    </div>
  );
}
