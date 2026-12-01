import type { Priority, PlanDiff, PlanChange, Task, TaskStatus } from './types';

export class CycleError extends Error {
  constructor(public readonly loop: string[]) {
    super(`Plan has a loop: ${loop.join(' → ')}`);
    this.name = 'CycleError';
  }
}

const byId = (tasks: Task[]) => new Map(tasks.map((t) => [t.id, t]));

/** Prerequisites that point at tasks not in the plan are ignored. */
function edges(tasks: Task[]) {
  const ids = new Set(tasks.map((t) => t.id));
  return tasks.map((t) => ({ id: t.id, prereqs: t.prerequisites.filter((p) => ids.has(p)) }));
}

/** Find one dependency loop, returned as titles-free ids: [a, b, c, a]. */
export function findCycle(tasks: Task[]): string[] | null {
  const prereqs = new Map(edges(tasks).map((e) => [e.id, e.prereqs]));
  const state = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  let found: string[] | null = null;

  const visit = (id: string): boolean => {
    state.set(id, 1);
    stack.push(id);
    for (const p of prereqs.get(id) ?? []) {
      const s = state.get(p) ?? 0;
      if (s === 1) {
        const start = stack.indexOf(p);
        // stack goes task -> prerequisite; reverse so the loop reads in doing-order
        found = [...stack.slice(start), p].reverse();
        return true;
      }
      if (s === 0 && visit(p)) return true;
    }
    stack.pop();
    state.set(id, 2);
    return false;
  };

  for (const t of tasks) {
    if ((state.get(t.id) ?? 0) === 0 && visit(t.id)) break;
  }
  return found;
}

/**
 * Kahn's algorithm. Returns ids in an order where every prerequisite comes first.
 * Throws CycleError naming the loop (with task titles) if the graph is not a DAG.
 */
export function topoSort(tasks: Task[]): string[] {
  const es = edges(tasks);
  const indeg = new Map(es.map((e) => [e.id, e.prereqs.length]));
  const dependents = new Map<string, string[]>();
  for (const e of es) for (const p of e.prereqs) dependents.set(p, [...(dependents.get(p) ?? []), e.id]);

  // Stable: seed the queue in input order.
  const queue = es.filter((e) => e.prereqs.length === 0).map((e) => e.id);
  const order: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const d of dependents.get(id) ?? []) {
      const n = indeg.get(d)! - 1;
      indeg.set(d, n);
      if (n === 0) queue.push(d);
    }
  }
  if (order.length !== tasks.length) {
    const loop = findCycle(tasks) ?? [];
    const map = byId(tasks);
    throw new CycleError(loop.map((id) => map.get(id)?.title ?? id));
  }
  return order;
}

/** Depth of each task = longest chain of prerequisites before it (0 = can start now). */
export function depths(tasks: Task[]): Map<string, number> {
  const order = topoSort(tasks);
  const map = byId(tasks);
  const ids = new Set(tasks.map((t) => t.id));
  const depth = new Map<string, number>();
  for (const id of order) {
    const t = map.get(id)!;
    const d = t.prerequisites.filter((p) => ids.has(p)).reduce((m, p) => Math.max(m, (depth.get(p) ?? 0) + 1), 0);
    depth.set(id, d);
  }
  return depth;
}

/** Tasks grouped into lanes that can be worked on in parallel (same depth). */
export function parallelLanes(tasks: Task[]): string[][] {
  const active = tasks.filter((t) => t.status !== 'archived');
  const d = depths(active);
  const lanes: string[][] = [];
  for (const t of active) {
    const i = d.get(t.id)!;
    (lanes[i] ??= []).push(t.id);
  }
  return lanes.filter(Boolean);
}

const DONE: TaskStatus[] = ['completed', 'archived'];
export const isDone = (t: Task) => DONE.includes(t.status);

export interface DerivedStatus {
  status: TaskStatus;
  blockedBy: string[];
}

/**
 * A task is available only when every prerequisite is completed (or archived, i.e. no longer needed).
 * Completed, in-progress, needs-review and archived statuses are kept as they are.
 */
export function deriveStatuses(tasks: Task[]): Task[] {
  const map = byId(tasks);
  return tasks.map((t) => {
    if (['completed', 'archived', 'in_progress', 'needs_review'].includes(t.status)) return t;
    const blocking = t.prerequisites.filter((p) => {
      const pt = map.get(p);
      return pt && !isDone(pt);
    });
    const status: TaskStatus = blocking.length ? 'locked' : 'available';
    return status === t.status ? t : { ...t, status };
  });
}

export function blockedBy(task: Task, tasks: Task[]): Task[] {
  const map = byId(tasks);
  return task.prerequisites.map((p) => map.get(p)).filter((p): p is Task => !!p && !isDone(p));
}

export function blockedByLabel(task: Task, tasks: Task[]): string | null {
  const b = blockedBy(task, tasks);
  return b.length ? `Blocked by: ${b.map((t) => t.title).join(', ')}` : null;
}

/** Every task that (directly or indirectly) depends on the given task. */
export function downstream(taskId: string, tasks: Task[]): string[] {
  const dependents = new Map<string, string[]>();
  for (const t of tasks) for (const p of t.prerequisites) dependents.set(p, [...(dependents.get(p) ?? []), t.id]);
  const seen = new Set<string>();
  const stack = [...(dependents.get(taskId) ?? [])];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    stack.push(...(dependents.get(id) ?? []));
  }
  return tasks.filter((t) => seen.has(t.id)).map((t) => t.id);
}

/** Tasks directly unlocked by this one. */
export function directUnlocks(taskId: string, tasks: Task[]): Task[] {
  return tasks.filter((t) => t.prerequisites.includes(taskId) && t.status !== 'archived');
}

/**
 * Longest remaining chain by effort (completed tasks count as 0 days, archived are ignored).
 */
export function criticalPath(tasks: Task[]): { path: string[]; days: number } {
  const active = tasks.filter((t) => t.status !== 'archived');
  const order = topoSort(active);
  const map = byId(active);
  const best = new Map<string, { days: number; prev: string | null }>();
  for (const id of order) {
    const t = map.get(id)!;
    const own = t.status === 'completed' ? 0 : t.effort_days;
    let prev: string | null = null;
    let base = 0;
    for (const p of t.prerequisites) {
      const b = best.get(p);
      if (b && b.days > base) {
        base = b.days;
        prev = p;
      }
    }
    best.set(id, { days: base + own, prev });
  }
  let end: string | null = null;
  let max = -1;
  for (const [id, b] of best) if (b.days > max) [max, end] = [b.days, id];
  const path: string[] = [];
  while (end) {
    path.unshift(end);
    end = best.get(end)!.prev;
  }
  return { path, days: Math.max(max, 0) };
}

const PRIORITY_RANK: Record<Priority, number> = { high: 3, medium: 2, low: 1 };
export const priorityRank = (p: Priority) => PRIORITY_RANK[p];

/**
 * Recalculate priority from structure: critical-path tasks, tasks that unlock many others,
 * and tasks with a near deadline move up. Base template priority is the floor.
 */
export function recalcPriorities(tasks: Task[], now = new Date()): Task[] {
  const cp = new Set(criticalPath(tasks).path);
  return tasks.map((t) => {
    if (isDone(t)) return t;
    let score = PRIORITY_RANK[t.priority];
    if (cp.has(t.id)) score += 1;
    if (downstream(t.id, tasks).length >= 3) score += 1;
    if (t.deadline) {
      const days = (new Date(t.deadline).getTime() - now.getTime()) / 86_400_000;
      if (days <= 14) score += 2;
      else if (days <= 45) score += 1;
    }
    const priority: Priority = score >= 4 ? 'high' : score >= 2 ? 'medium' : 'low';
    return priority === t.priority ? t : { ...t, priority };
  });
}

/** Sort available tasks: highest priority, then the one that unlocks most. */
export function nextSteps(tasks: Task[]): Task[] {
  return tasks
    .filter((t) => t.status === 'available' || t.status === 'in_progress')
    .filter((t) => !t.suggested)
    .sort(
      (a, b) =>
        (b.status === 'in_progress' ? 1 : 0) - (a.status === 'in_progress' ? 1 : 0) ||
        PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] ||
        downstream(b.id, tasks).length - downstream(a.id, tasks).length,
    );
}

/** Compare two plan versions. */
export function diffPlans(before: Task[], after: Task[]): PlanDiff {
  const bMap = byId(before);
  const aMap = byId(after);
  const changes: PlanChange[] = [];
  for (const t of after) {
    const b = bMap.get(t.id);
    if (!b) {
      changes.push({ taskId: t.id, title: t.title, kind: 'added', reason: t.rule ?? 'New step for your situation.' });
      continue;
    }
    if (b.status !== 'archived' && t.status === 'archived') {
      changes.push({ taskId: t.id, title: t.title, kind: 'archived', reason: t.rule ?? 'No longer needed.' });
    } else if (b.status === 'archived' && t.status !== 'archived') {
      changes.push({ taskId: t.id, title: t.title, kind: 'restored', reason: t.rule ?? 'Needed again.' });
    } else if (PRIORITY_RANK[t.priority] > PRIORITY_RANK[b.priority]) {
      changes.push({ taskId: t.id, title: t.title, kind: 'moved_up', reason: t.rule ?? 'More urgent now.' });
    } else if (PRIORITY_RANK[t.priority] < PRIORITY_RANK[b.priority]) {
      changes.push({ taskId: t.id, title: t.title, kind: 'moved_down', reason: t.rule ?? 'Less urgent now.' });
    }
  }
  for (const b of before) {
    if (!aMap.has(b.id) && b.status !== 'archived') {
      changes.push({ taskId: b.id, title: b.title, kind: 'archived', reason: 'Removed from the plan.' });
    }
  }
  const newlyUnlocked = after
    .filter((t) => t.status === 'available' && bMap.get(t.id)?.status === 'locked')
    .map((t) => t.id);
  const newlyBlocked = after
    .filter((t) => t.status === 'locked' && ['available', 'in_progress'].includes(bMap.get(t.id)?.status ?? ''))
    .map((t) => t.id);
  return { changes, newlyUnlocked, newlyBlocked };
}

/** Validate a plan: throws CycleError if it has a loop. */
export function validatePlan(tasks: Task[]): void {
  topoSort(tasks);
}

/** Complete a task and re-derive statuses. Returns the new list and which tasks unlocked. */
export function completeTask(tasks: Task[], id: string): { tasks: Task[]; unlocked: Task[] } {
  const before = new Map(tasks.map((t) => [t.id, t.status]));
  const next = deriveStatuses(tasks.map((t) => (t.id === id ? { ...t, status: 'completed' as const } : t)));
  const unlocked = next.filter((t) => t.status === 'available' && before.get(t.id) === 'locked');
  return { tasks: next, unlocked };
}
