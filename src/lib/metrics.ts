import { consentActive } from './consent';
import { KNOWLEDGE } from '@/seed/knowledge';
import { STAGES, SERVICE_AREAS } from './planning/types';
import type { useStore } from '@/store';

type S = ReturnType<typeof useStore.getState>;

export function computeMetrics(s: S) {
  const tfa = s.firstActionAt ? Math.max(1, Math.round((s.firstActionAt - s.startedAt) / 1000)) : null;
  const active = s.tasks.filter((task) => task.status !== 'archived' && !task.suggested);
  const progress = (tasks: typeof active) => {
    const done = tasks.filter((task) => task.status === 'completed').length;
    return { done, total: tasks.length, pct: tasks.length ? Math.round(done * 100 / tasks.length) : 0 };
  };
  const planProgress = progress(active);
  const stageProgress = Object.fromEntries(STAGES.map((stage) => [stage, progress(active.filter((task) => task.stage === stage))]));
  const completed = planProgress.done;
  const refs = s.referrals;
  const refDone = refs.filter((r) => r.status === 'completed' || r.status === 'follow_up').length;
  const rated = s.chat.filter((c) => c.feedback);
  const helpful = rated.length ? Math.round((rated.filter((c) => c.feedback === 'up').length / rated.length) * 100) : null;
  const coverageCells = (['canada', 'uk', 'germany'] as const).flatMap((c) => SERVICE_AREAS.map((a) => KNOWLEDGE.some((k) => k.country === c && k.topic === a)));
  const coverage = Math.round((coverageCells.filter(Boolean).length / coverageCells.length) * 100);
  const answerRuns = s.agentRuns.filter((r) => r.agent === 'compliance');
  const reviewRate = answerRuns.length ? Math.round((answerRuns.filter((r) => r.compliance === 'human_review').length / answerRuns.length) * 100) : 0;
  const executed = s.evals.filter((e) => e.status !== 'not executed');
  const evalPass = executed.length ? Math.round((executed.filter((e) => e.status === 'passed').length / executed.length) * 100) : 0;
  return {
    timeToFirstAction: tfa,
    completed,
    planProgress,
    stageProgress,
    unlocked: s.unlockedCount,
    adaptations: s.adaptations,
    referralCompletion: refs.length ? Math.round((refDone / refs.length) * 100) : 0,
    helpful,
    coverage,
    reviewRate,
    evalPass,
    evalsExecuted: executed.length,
    activeConsents: s.consents.filter((entry) => consentActive(entry)).length,
    planVersions: s.versions.length,
  };
}

export function coverageMatrix() {
  return (['canada', 'uk', 'germany'] as const).map((c) => ({
    country: c,
    cells: SERVICE_AREAS.map((a) => ({ area: a, count: KNOWLEDGE.filter((k) => k.country === c && k.topic === a).length })),
  }));
}
