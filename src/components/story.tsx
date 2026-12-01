import { useEffect, useRef, useState } from 'react';
import { create } from 'zustand';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useStore, uid } from '@/store';
import { nextSteps, downstream } from '@/lib/planning/graph';
import type { AgentRun } from '@/lib/ai/orchestrator';
import { plural } from '@/lib/areas';
import { Button } from './ui';

type Ctx = { nav: (to: string) => void; s: ReturnType<typeof useStore.getState> };
interface Step { caption: string; route: string; spot?: string; run?: (c: Ctx) => void }

function planRuns(): AgentRun[] {
  const at = new Date().toISOString();
  const base = { at, intent: 'case' as const, maskedInput: 'Make a plan for: civil engineer, Toronto, intermediate English, medium budget', schemaValid: true, latencyMs: 420, compliance: 'pass' as const, reviewerDecision: 'not needed' as const, mode: 'simulated' as const };
  return [
    { ...base, id: uid('run'), agent: 'compliance', agentName: 'Trust & Compliance', sourceIds: ['kb-ca-01', 'kb-on-02'], confidence: 'high', latencyMs: 120 },
    { ...base, id: uid('run'), agent: 'career', agentName: 'Career & Learning', sourceIds: ['kb-on-02', 'kb-on-03'], confidence: 'medium' },
    { ...base, id: uid('run'), agent: 'settlement', agentName: 'Settlement Intelligence', sourceIds: ['kb-ca-01', 'kb-ca-05'], confidence: 'high' },
  ];
}

export const STEPS: Step[] = [
  { caption: 'Meet Nadia, a civil engineer planning her move. Her demo profile loads — no name or email needed.', route: '/app', spot: 'journey', run: ({ s }) => s.loadPersona('nadia') },
  { caption: 'She chooses Canada (Ontario). Only Canada’s own rules are used.', route: '/app', spot: 'country', run: ({ s }) => s.setCountry('canada') },
  { caption: 'Three AI agents and a safety check build her plan from 30 Canadian templates.', route: '/app', spot: 'agent-timeline', run: ({ s }) => s.recordRuns(planRuns()) },
  { caption: 'Her plan: blue steps are ready now, grey steps wait for others.', route: '/app/roadmap', spot: 'plan-graph' },
  {
    caption: 'She finishes a step — and the steps that depended on it unlock.',
    route: '/app/roadmap',
    spot: 'plan-graph',
    run: ({ s }) => {
      const ready = nextSteps(s.tasks).sort((a, b) => downstream(b.id, s.tasks).length - downstream(a.id, s.tasks).length)[0];
      if (ready) {
        const n = s.completeTask(ready.id);
        s.showToast(`Done: ${ready.title}. ${plural(n, 'step')} unlocked.`);
      }
    },
  },
  { caption: 'Career pathways: each job match explains which skills fit and which to build.', route: '/app/career?tab=jobs', spot: 'job-matches' },
  { caption: 'A mock interview gives STAR feedback on a sample answer.', route: '/app/career?tab=interview&story=1', spot: 'interview' },
  { caption: 'Her degree certificate is translated side by side — clearly marked unofficial.', route: '/app/documents?doc=doc-bn-degree', spot: 'translation' },
  { caption: 'Life changes: Nadia’s budget drops.', route: '/app', spot: 'life-change', run: ({ s }) => { s.proposeChange({ kind: 'budget_drop' }); } },
  { caption: 'The Impact view shows every change and a reason. Her finished steps stay finished.', route: '/app', spot: 'impact-view' },
  { caption: 'She accepts. The new plan version is saved and audited.', route: '/app/roadmap', spot: 'plan-graph', run: ({ s }) => s.acceptImpact() },
  {
    caption: 'She asks for help from a nonprofit — sharing only 3 fields, for 30 days.',
    route: '/app/referrals',
    spot: 'referral-list',
    run: ({ s }) => {
      const id = s.createReferral({ providerId: 'pv-03', area: 'housing', purpose: 'Help finding affordable housing', fields: ['Destination city', 'Budget range', 'Household size'] });
      useStore.getState().grantReferralConsent(id, 30);
      useStory.setState({ referralId: id });
    },
  },
  {
    caption: 'The nonprofit sees only what she consented to, and accepts the referral.',
    route: '/nonprofit',
    spot: 'nonprofit-queue',
    run: ({ s }) => {
      const id = useStory.getState().referralId;
      if (id) s.advanceReferral(id, 'Provider');
    },
  },
  {
    caption: 'An attorney reviews a legal-status question the AI was not allowed to answer.',
    route: '/attorney',
    spot: 'review-queue',
    run: ({ s }) => {
      s.addReview({ kind: 'legal', title: 'Permit timeline check', summary: 'Nadia asked when to check her permit dates. The assistant shared official links only.', from: 'Nadia (demo)', queue: 'attorney' });
      const r = useStore.getState().reviews[0];
      useStore.getState().decideReview(r.id, 'approved', 'Official links are correct. Booked a consultation.');
    },
  },
  {
    caption: 'A recruiter finds her by skills only — then waits for her consent to an introduction.',
    route: '/recruiter',
    spot: 'candidates',
    run: ({ s }) => {
      const id = s.requestIntro('cd-01', 'jb-01');
      useStore.getState().consentIntro(id);
    },
  },
  { caption: 'Admin sees the matching agent, the consent and every audit event.', route: '/admin', spot: 'admin-activity' },
  { caption: 'One click makes an audit report from the live demo state. That’s HorizonOS.', route: '/audit', spot: 'scorecard' },
];

interface StoryState {
  active: boolean;
  playing: boolean;
  step: number;
  referralId: string | null;
}
export const useStory = create<StoryState>(() => ({ active: false, playing: false, step: 0, referralId: null }));

export function startStory() {
  useStore.getState().reset();
  useStory.setState({ active: true, playing: true, step: 0, referralId: null });
}

const STEP_MS = 3600;

export function StoryRunner() {
  const { active, playing, step } = useStory();
  const [narration, setNarration] = useState(false);
  const canNarrate = typeof window !== 'undefined' && 'speechSynthesis' in window;
  useEffect(() => {
    if (!active || !playing || !narration || !canNarrate) return;
    const voice = window.speechSynthesis.getVoices().find((entry) => entry.localService && entry.lang.startsWith('en'));
    if (!voice) return;
    const speech = new SpeechSynthesisUtterance(STEPS[step].caption);
    speech.voice = voice;
    window.speechSynthesis.speak(speech);
    return () => window.speechSynthesis.cancel();
  }, [active, playing, step, narration, canNarrate]);
  const nav = useNavigate();
  const ran = useRef(-1);

  // Run the step's action once and navigate.
  // useNavigate() changes identity on every navigation, so keep it in a ref:
  // otherwise this effect re-runs right after nav() and cancels the spotlight.
  const navRef = useRef(nav);
  navRef.current = nav;
  useEffect(() => {
    if (!active) return;
    if (ran.current === step) return;
    ran.current = step;
    const st = STEPS[step];
    navRef.current(st.route);
    st.run?.({ nav: navRef.current, s: useStore.getState() });
    document.querySelectorAll('.spotlight').forEach((e) => e.classList.remove('spotlight'));
    if (!st.spot) return;
    // Lazy pages may take a moment to mount: retry for up to ~2.5 s.
    let tries = 0;
    const t = setInterval(() => {
      const el = document.querySelector(`[data-story="${st.spot}"]`);
      // Wait at least 300 ms so the page's own scroll-to-top on navigation has run.
      if ((el && ++tries >= 3) || ++tries > 25) {
        clearInterval(t);
        el?.classList.add('spotlight');
        el?.scrollIntoView({ block: 'center' });
      }
    }, 100);
    return () => clearInterval(t);
  }, [active, step]);

  // Autoplay.
  useEffect(() => {
    if (!active || !playing) return;
    const t = setTimeout(() => {
      if (step < STEPS.length - 1) useStory.setState({ step: step + 1 });
      else useStory.setState({ playing: false });
    }, narration ? Math.min(5500, Math.max(STEP_MS, STEPS[step].caption.split(/\s+/).length * 320)) : STEP_MS);
    return () => clearTimeout(t);
  }, [active, playing, step, narration]);

  useEffect(() => {
    if (!active) {
      ran.current = -1;
      document.querySelectorAll('.spotlight').forEach((e) => e.classList.remove('spotlight'));
    }
  }, [active]);

  if (!active) return null;
  const go = (n: number) => {
    // Going back replays from the start so state stays consistent.
    if (n < step) {
      useStore.getState().reset();
      useStory.setState({ referralId: null });
      ran.current = -1;
      for (let i = 0; i <= n; i++) {
        const st = STEPS[i];
        if (i < n) st.run?.({ nav, s: useStore.getState() });
      }
      ran.current = n - 1;
      useStory.setState({ step: n, playing: false });
      return;
    }
    useStory.setState({ step: Math.min(n, STEPS.length - 1) });
  };

  return (
    <div className="no-print fixed inset-x-0 bottom-16 z-[95] px-3 md:bottom-6" role="region" aria-label="Story mode controls">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl bg-navy-900 p-4 text-white shadow-2xl sm:flex-row sm:items-center">
        <div className="flex-1">
          <div className="mb-1 flex items-center gap-2 text-xs text-teal-300">
            Story mode · Step {step + 1} of {STEPS.length}
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-navy-700">
              <span className="block h-full bg-teal-400 transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
            </span>
          </div>
          <p className="text-sm font-medium leading-snug" aria-live="polite">{STEPS[step].caption}</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="text-white hover:bg-navy-700" aria-label="Previous step" disabled={step === 0} onClick={() => go(step - 1)}><ChevronLeft className="h-5 w-5" /></Button>
          {canNarrate && <button type="button" aria-pressed={narration} onClick={() => setNarration(!narration)} className="rounded-md px-2 py-1 text-xs font-semibold text-white hover:bg-navy-700" title="Reads captions aloud when an English voice is installed on this device">Voice {narration ? 'on' : 'off'}</button>}
          <Button variant="ghost" size="icon" className="text-white hover:bg-navy-700" aria-label={playing ? 'Pause' : 'Play'} onClick={() => useStory.setState({ playing: !playing })}>{playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}</Button>
          <Button variant="ghost" size="icon" className="text-white hover:bg-navy-700" aria-label="Next step" disabled={step === STEPS.length - 1} onClick={() => go(step + 1)}><ChevronRight className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" className="text-white hover:bg-navy-700" aria-label="Restart story" onClick={() => { ran.current = -1; startStory(); }}><RotateCcw className="h-5 w-5" /></Button>
          <Button variant="ghost" size="icon" className="text-white hover:bg-navy-700" aria-label="Close story" onClick={() => useStory.setState({ active: false, playing: false })}><X className="h-5 w-5" /></Button>
        </div>
      </div>
    </div>
  );
}
