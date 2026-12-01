import { describe, expect, it } from 'vitest';
import type { Task } from './types';
import {
  CycleError,
  blockedByLabel,
  completeTask,
  criticalPath,
  deriveStatuses,
  diffPlans,
  downstream,
  findCycle,
  parallelLanes,
  recalcPriorities,
  topoSort,
} from './graph';
import { generateRoadmap } from './generate';
import { proposeImpact } from './impact';
import { CANADA } from '@/countries/canada';
import { GERMANY, UK } from '@/countries/uk-germany';
import { PERSONAS, getPersona } from '@/seed/personas';

const NOW = new Date('2026-12-01T00:00:00Z');

const mk = (id: string, prerequisites: string[] = [], extra: Partial<Task> = {}): Task => ({
  id,
  title: id.toUpperCase(),
  description: '',
  why: '',
  category: 'case',
  jurisdiction: 'Test',
  stage: 'before',
  priority: 'medium',
  status: 'locked',
  prerequisites,
  effort_days: 1,
  deadline: null,
  source_ids: [],
  stakeholder: 'You',
  requires_review: false,
  ...extra,
});

describe('topoSort (Kahn)', () => {
  it('orders prerequisites first', () => {
    const order = topoSort([mk('c', ['b']), mk('a'), mk('b', ['a'])]);
    expect(order.indexOf('a')).toBeLessThan(order.indexOf('b'));
    expect(order.indexOf('b')).toBeLessThan(order.indexOf('c'));
  });

  it('rejects a cycle and names the loop', () => {
    const tasks = [mk('a', ['c']), mk('b', ['a']), mk('c', ['b']), mk('d')];
    expect(() => topoSort(tasks)).toThrow(CycleError);
    try {
      topoSort(tasks);
    } catch (e) {
      const loop = (e as CycleError).loop;
      expect(loop[0]).toBe(loop[loop.length - 1]);
      expect(new Set(loop)).toEqual(new Set(['A', 'B', 'C']));
      expect((e as Error).message).toMatch(/Plan has a loop: .* → /);
    }
  });

  it('finds self-loops', () => {
    expect(findCycle([mk('a', ['a'])])).toEqual(['a', 'a']);
  });

  it('ignores prerequisites outside the plan', () => {
    expect(topoSort([mk('a', ['missing'])])).toEqual(['a']);
  });
});

describe('status derivation', () => {
  it('is available only when all prerequisites are done', () => {
    const tasks = deriveStatuses([mk('a', [], { status: 'completed' }), mk('b'), mk('c', ['a', 'b'])]);
    expect(tasks.find((t) => t.id === 'c')!.status).toBe('locked');
    expect(blockedByLabel(tasks[2], tasks)).toBe('Blocked by: B');
    const after = completeTask(tasks, 'b');
    expect(after.tasks.find((t) => t.id === 'c')!.status).toBe('available');
    expect(after.unlocked.map((t) => t.id)).toEqual(['c']);
  });

  it('treats archived prerequisites as no longer blocking', () => {
    const tasks = deriveStatuses([mk('a', [], { status: 'archived' }), mk('b', ['a'])]);
    expect(tasks[1].status).toBe('available');
  });

  it('keeps in-progress and review statuses', () => {
    const tasks = deriveStatuses([mk('a'), mk('b', ['a'], { status: 'needs_review' })]);
    expect(tasks[1].status).toBe('needs_review');
  });
});

describe('graph analysis', () => {
  const tasks = deriveStatuses([
    mk('a', [], { effort_days: 2 }),
    mk('b', ['a'], { effort_days: 5 }),
    mk('c', ['a'], { effort_days: 1 }),
    mk('d', ['b', 'c'], { effort_days: 1 }),
    mk('e', [], { effort_days: 1 }),
  ]);

  it('groups parallel lanes by depth', () => {
    expect(parallelLanes(tasks)).toEqual([['a', 'e'], ['b', 'c'], ['d']]);
  });

  it('finds the critical path by effort', () => {
    expect(criticalPath(tasks)).toEqual({ path: ['a', 'b', 'd'], days: 8 });
  });

  it('counts completed effort as zero on the critical path', () => {
    const done = tasks.map((t) => (t.id === 'a' ? { ...t, status: 'completed' as const } : t));
    expect(criticalPath(done).days).toBe(6);
  });

  it('finds downstream impact', () => {
    expect(downstream('a', tasks).sort()).toEqual(['b', 'c', 'd']);
    expect(downstream('e', tasks)).toEqual([]);
  });

  it('raises priority for near deadlines', () => {
    const t = recalcPriorities([mk('x', [], { priority: 'low', deadline: '2026-12-05' })], NOW);
    expect(t[0].priority).toBe('high');
  });

  it('diffs plan versions', () => {
    const before = [mk('a'), mk('b', [], { priority: 'low' })];
    const after = [mk('a', [], { status: 'archived' }), mk('b', [], { priority: 'high' }), mk('n')];
    const kinds = diffPlans(before, after).changes.map((c) => `${c.taskId}:${c.kind}`).sort();
    expect(kinds).toEqual(['a:archived', 'b:moved_up', 'n:added']);
  });
});

describe('roadmap generation', () => {
  it('builds 25–30 Canada templates and a valid plan for Nadia', () => {
    expect(CANADA.templates.length).toBeGreaterThanOrEqual(25);
    expect(CANADA.templates.length).toBeLessThanOrEqual(30);
    const plan = generateRoadmap(getPersona('nadia').profile, CANADA, NOW);
    expect(() => topoSort(plan)).not.toThrow();
    const ids = plan.map((t) => t.id);
    expect(ids).toContain('ca-regulator'); // regulated → credential branch
    expect(ids).toContain('ca-bridging'); // no local experience → bridging
    expect(ids).not.toContain('ca-affordable'); // medium budget
    expect(plan.some((t) => t.status === 'available')).toBe(true);
    expect(plan.some((t) => t.status === 'locked')).toBe(true);
  });

  it('adds the affordable branch for a low budget', () => {
    const p = { ...getPersona('nadia').profile, budget: 'low' as const };
    expect(generateRoadmap(p, CANADA, NOW).map((t) => t.id)).toContain('ca-affordable');
  });

  it('UK and Germany have 10 templates each and valid plans', () => {
    expect(UK.templates).toHaveLength(10);
    expect(GERMANY.templates).toHaveLength(10);
    for (const persona of PERSONAS) {
      const mod = { canada: CANADA, uk: UK, germany: GERMANY }[persona.profile.country];
      expect(() => generateRoadmap(persona.profile, mod, NOW)).not.toThrow();
    }
  });

  it('never applies one country module to another profile', () => {
    expect(() => generateRoadmap(getPersona('nadia').profile, UK, NOW)).toThrow(/never shared/);
  });

  it('every template prerequisite exists in the same module', () => {
    for (const mod of [CANADA, UK, GERMANY]) {
      const ids = new Set(mod.templates.map((t) => t.id));
      for (const t of mod.templates) for (const p of t.prerequisites) expect(ids.has(p)).toBe(true);
      expect(mod.templates.every((t) => t.id.startsWith(mod.id === 'canada' ? 'ca-' : mod.id === 'uk' ? 'uk-' : 'de-'))).toBe(true);
    }
  });
});

describe('Impact Engine', () => {
  const nadia = getPersona('nadia').profile;
  const base = (() => {
    let plan = generateRoadmap(nadia, CANADA, NOW);
    plan = completeTask(plan, 'ca-research').tasks;
    plan = completeTask(plan, 'ca-budget').tasks;
    return plan;
  })();

  it('budget drop preserves completed steps and explains each change', () => {
    const p = proposeImpact(base, nadia, { kind: 'budget_drop' }, CANADA, NOW);
    expect(p.after.find((t) => t.id === 'ca-research')!.status).toBe('completed');
    expect(p.after.find((t) => t.id === 'ca-budget')!.status).toBe('completed');
    const added = p.diff.changes.filter((c) => c.kind === 'added').map((c) => c.taskId);
    expect(added).toContain('ca-affordable');
    expect(p.diff.changes.every((c) => c.reason.length > 10)).toBe(true);
    expect(p.headline).toMatch(/^Your budget dropped, so \d+ steps? changed$/);
    expect(p.diff.changes.some((c) => c.kind === 'moved_down' && c.taskId === 'ca-bridging')).toBe(true);
  });

  it('job offer archives job-search steps and adds onboarding', () => {
    const p = proposeImpact(base, nadia, { kind: 'job_offer' }, CANADA, NOW);
    expect(p.after.find((t) => t.id === 'ca-job-search')!.status).toBe('archived');
    expect(p.after.some((t) => t.id === 'ca-onboarding')).toBe(true);
  });

  it('keeps a completed step even if the new profile would drop it', () => {
    const done = completeTask(base, 'ca-resume').tasks;
    const p = proposeImpact(done, nadia, { kind: 'job_offer' }, CANADA, NOW);
    expect(p.after.find((t) => t.id === 'ca-resume')!.status).toBe('completed');
  });

  it('new city adds an address update; family adds school', () => {
    expect(proposeImpact(base, nadia, { kind: 'new_city', city: 'Ottawa' }, CANADA, NOW).after.some((t) => t.id === 'ca-address')).toBe(true);
    expect(proposeImpact(base, nadia, { kind: 'family_joins' }, CANADA, NOW).after.some((t) => t.id === 'ca-school')).toBe(true);
  });
});
