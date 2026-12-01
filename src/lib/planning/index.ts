export const areas = [
  "Case management",
  "Jobs",
  "Credentials",
  "ESL",
  "Housing",
  "Benefits",
  "Translation",
  "Interview",
  "Community",
] as const;
export const stages = [
  "Before Arrival",
  "After Arrival",
  "Long-Term Success",
] as const;
export type Country = "CA" | "GB" | "DE" | "Other";
export type Profile = {
  country: Country;
  occupation: string;
  stage: number;
  budget: number;
  city: string;
  family: boolean;
  offer: boolean;
  regulated: boolean;
  experience: boolean;
  education: string;
  skills: string;
  language: string;
  goals: string;
  interests: string;
};
export type Task = {
  id: string;
  title: string;
  description: string;
  category: (typeof areas)[number];
  jurisdiction: Country;
  stage: number;
  priority: number;
  status:
    | "locked"
    | "available"
    | "in_progress"
    | "completed"
    | "needs_review"
    | "archived";
  prerequisites: string[];
  effort_days: number;
  deadline: string | null;
  source_ids: string[];
  stakeholder: string;
  requires_review: boolean;
};
export function topo(tasks: Task[]) {
  const ids = new Map(tasks.map((t) => [t.id, t]));
  const degree = new Map(tasks.map((t) => [t.id, t.prerequisites.length]));
  const queue = tasks.filter((t) => !degree.get(t.id));
  const sorted: Task[] = [];
  for (let i = 0; i < queue.length; i++) {
    const t = queue[i];
    sorted.push(t);
    for (const next of tasks.filter((n) => n.prerequisites.includes(t.id))) {
      const count = degree.get(next.id)! - 1;
      degree.set(next.id, count);
      if (!count) queue.push(next);
    }
  }
  if (sorted.length !== tasks.length) {
    const seen = new Set<string>();
    const stack: string[] = [];
    function visit(id: string): void {
      if (stack.includes(id))
        throw Error(
          "Cycle: " + [...stack.slice(stack.indexOf(id)), id].join(" → "),
        );
      if (seen.has(id)) return;
      const task = ids.get(id);
      if (!task) throw Error("Unknown prerequisite " + id);
      stack.push(id);
      task.prerequisites.forEach(visit);
      stack.pop();
      seen.add(id);
    }
    tasks.forEach((t) => visit(t.id));
    throw Error("Unresolvable prerequisites");
  }
  return sorted;
}
export function derive(tasks: Task[]) {
  const completed = new Set(
    tasks.filter((t) => t.status === "completed").map((t) => t.id),
  );
  return topo(tasks).map(
    (t) =>
      ({
        ...t,
        status:
          t.status === "completed" || t.status === "archived"
            ? t.status
            : t.prerequisites.some((id) => !completed.has(id))
              ? "locked"
              : t.status === "locked"
                ? "available"
                : t.status,
      }) as Task,
  );
}
export function addEdge(tasks: Task[], id: string, dependency: string) {
  return derive(
    tasks.map((t) =>
      t.id === id
        ? {
            ...t,
            prerequisites: [...new Set([...t.prerequisites, dependency])],
          }
        : t,
    ),
  );
}
export function lanes(tasks: Task[]) {
  const depths = new Map<string, number>();
  for (const t of topo(tasks))
    depths.set(
      t.id,
      Math.max(0, ...t.prerequisites.map((id) => depths.get(id)! + 1)),
    );
  return depths;
}
export function critical(tasks: Task[]) {
  const paths = new Map<string, { days: number; ids: string[] }>();
  for (const t of topo(tasks)) {
    const parents = t.prerequisites
      .map((id) => paths.get(id)!)
      .sort((a, b) => b.days - a.days);
    paths.set(t.id, {
      days: (parents[0]?.days ?? 0) + t.effort_days,
      ids: [...(parents[0]?.ids ?? []), t.id],
    });
  }
  return (
    [...paths.values()].sort((a, b) => b.days - a.days)[0] ?? {
      days: 0,
      ids: [],
    }
  );
}
export function downstream(tasks: Task[], id: string) {
  const found = new Set([id]);
  for (const t of topo(tasks))
    if (t.prerequisites.some((p) => found.has(p))) found.add(t.id);
  found.delete(id);
  return [...found];
}
export function diff(before: Task[], after: Task[], reason: string) {
  const old = new Map(before.map((t) => [t.id, t]));
  const next = new Map(after.map((t) => [t.id, t]));
  return [
    ...after.flatMap((t) => {
      const p = old.get(t.id);
      return !p
        ? [{ title: t.title, change: "Added", reason }]
        : p.status !== t.status
          ? [
              {
                title: t.title,
                change:
                  t.status === "locked"
                    ? "Newly blocked"
                    : t.status === "available"
                      ? "Newly unlocked"
                      : t.status,
                reason,
              },
            ]
          : p.priority !== t.priority
            ? [{ title: t.title, change: "Reprioritised", reason }]
            : [];
    }),
    ...before
      .filter((t) => !next.has(t.id))
      .map((t) => ({ title: t.title, change: "Archived", reason })),
  ];
}
