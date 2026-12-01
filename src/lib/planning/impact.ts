import type { CountryModule, LifeChangeKind, PlanChange, PlanDiff, Priority, Profile, Task } from './types';
import { deriveStatuses, diffPlans, validatePlan } from './graph';
import { generateRoadmap } from './generate';

export type LifeChange =
  | { kind: 'budget_drop' }
  | { kind: 'job_offer' }
  | { kind: 'new_city'; city: string }
  | { kind: 'family_joins' };

export const CHANGE_LABEL: Record<LifeChangeKind, { title: string; headline: string }> = {
  budget_drop: { title: 'My budget dropped', headline: 'Your budget dropped' },
  job_offer: { title: 'I got a job offer', headline: 'You got a job offer' },
  new_city: { title: 'I am moving to a new city', headline: 'You are moving city' },
  family_joins: { title: 'My family is joining me', headline: 'Your family is joining you' },
};

export function applyLifeChange(p: Profile, c: LifeChange): Profile {
  switch (c.kind) {
    case 'budget_drop':
      return { ...p, budget: p.budget === 'high' ? 'medium' : 'low' };
    case 'job_offer':
      return { ...p, hasJobOffer: true };
    case 'new_city':
      return { ...p, arrivalCity: p.arrivalCity ?? p.city, city: c.city };
    case 'family_joins':
      return { ...p, household: 'family' };
  }
}

const UP: Record<Priority, Priority> = { low: 'medium', medium: 'high', high: 'high' };
const DOWN: Record<Priority, Priority> = { high: 'medium', medium: 'low', low: 'low' };

export interface ImpactProposal {
  change: LifeChange | { kind: 'scenario' };
  headline: string;
  profile: Profile;
  before: Task[];
  after: Task[];
  diff: PlanDiff;
}

/**
 * Compute a proposed plan after a life change. Completed steps are always kept as completed.
 * Steps the new profile no longer needs are archived (never deleted). New steps are added.
 * Country-specific rules then move steps up or down, each with a reason.
 */
export function proposeImpact(
  current: Task[],
  profile: Profile,
  change: LifeChange,
  country: CountryModule,
  now = new Date(),
): ImpactProposal {
  const nextProfile = applyLifeChange(profile, change);
  const fresh = generateRoadmap(nextProfile, country, now);
  const freshIds = new Set(fresh.map((t) => t.id));
  const curMap = new Map(current.map((t) => [t.id, t]));
  const reasons = new Map<string, string>();

  const merged: Task[] = [];
  for (const f of fresh) {
    const cur = curMap.get(f.id);
    if (!cur) {
      merged.push(f);
      reasons.set(f.id, f.rule ?? 'New step for your situation.');
    } else if (cur.status === 'archived') {
      merged.push({ ...cur, status: 'locked' });
      reasons.set(f.id, f.rule ?? 'You need this step again.');
    } else {
      merged.push(cur);
    }
  }
  for (const cur of current) {
    if (freshIds.has(cur.id)) continue;
    if (cur.status === 'completed' || cur.status === 'archived') {
      merged.push(cur); // progress is never lost
    } else {
      merged.push({ ...cur, status: 'archived' });
      reasons.set(cur.id, archiveReason(change));
    }
  }
  // Suggested (AI) tasks the user has not accepted are kept as they are.
  const after0 = merged.map((t) => {
    if (t.status === 'completed' || t.status === 'archived') return t;
    const rule = country.impactRules.find((r) => r.change === change.kind && r.taskIds.includes(t.id));
    if (!rule) return t;
    const priority = rule.direction === 'up' ? UP[t.priority] : DOWN[t.priority];
    if (priority === t.priority) return t;
    reasons.set(t.id, rule.reason);
    return { ...t, priority };
  });

  const after = deriveStatuses(after0).map((t) => (reasons.has(t.id) ? { ...t, rule: reasons.get(t.id) } : t));
  validatePlan(after);
  const raw = diffPlans(current, after);
  const changes: PlanChange[] = raw.changes.map((c) => ({ ...c, reason: reasons.get(c.taskId) ?? c.reason }));
  const n = changes.length;
  const headline = `${CHANGE_LABEL[change.kind].headline}, so ${n} ${n === 1 ? 'step' : 'steps'} changed`;
  return { change, headline, profile: nextProfile, before: current, after, diff: { ...raw, changes } };
}

function archiveReason(c: LifeChange): string {
  switch (c.kind) {
    case 'job_offer':
      return 'You have a job offer, so this job-search step is no longer needed.';
    case 'budget_drop':
      return 'This step does not fit a smaller budget right now.';
    case 'new_city':
      return 'This step was for your old city.';
    case 'family_joins':
      return 'Your family situation changed this step.';
  }
}

/**
 * Preview switching to a different profile (used by the Pathway Simulator).
 * Same guarantees as life changes: completed steps stay completed, dropped steps are archived.
 */
export function proposeProfileSwitch(current: Task[], next: Profile, country: CountryModule, label: string, now = new Date()): Omit<ImpactProposal, 'change'> & { change: { kind: 'scenario' } } {
  const fresh = generateRoadmap(next, country, now);
  const done = new Set(current.filter((t) => t.status === 'completed').map((t) => t.id));
  const freshIds = new Set(fresh.map((t) => t.id));
  const merged = deriveStatuses([
    ...fresh.map((t) => (done.has(t.id) ? { ...t, status: 'completed' as const } : t)),
    ...current.filter((t) => !freshIds.has(t.id)).map((t) => (t.status === 'completed' ? t : { ...t, status: 'archived' as const, rule: 'Not part of this scenario.' })),
  ]);
  validatePlan(merged);
  const diff = diffPlans(current, merged);
  const n = diff.changes.length;
  return { change: { kind: 'scenario' }, headline: `${label}, so ${n} ${n === 1 ? 'step' : 'steps'} changed`, profile: next, before: current, after: merged, diff };
}
