import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CountryId, Profile, RoadmapVersion, ServiceArea, Task } from '@/lib/planning/types';
import { generateRoadmap } from '@/lib/planning/generate';
import { completeTask as completeTaskPure, deriveStatuses } from '@/lib/planning/graph';
import { proposeImpact, proposeProfileSwitch, type ImpactProposal, type LifeChange } from '@/lib/planning/impact';
import { COUNTRIES } from '@/countries';
import { getPersona } from '@/seed/personas';
import { PROVIDERS, REFERRAL_FLOW, SEED_AUDIT, SEED_CONSENTS, SEED_REFERRALS, type AuditEvent, type Referral } from '@/seed/world';
import type { AgentRun, OrchestratorResult } from '@/lib/ai/orchestrator';
import type { TaskChange } from '@/lib/ai/schema';
import { canApproveIntro, canShare, canViewReferral, type Consent } from '@/lib/consent';
import { runEvals, type EvalResult } from '@/lib/evals';
import type { Role } from '@/lib/rbac';
import { maskAgentOutput, maskPII, PII_WARNING } from '@/lib/ai/compliance';

export type MemoryTag = 'user confirmed' | 'synthetic' | 'AI suggestion';
export type MemoryLayer = 'session' | 'confirmed' | 'preferences' | 'task_history' | 'roadmap_versions' | 'consents' | 'referrals' | 'agent_summaries';

export interface MemoryItem {
  id: string;
  layer: MemoryLayer;
  label: string;
  value: string;
  tag: MemoryTag;
  at: string;
}

export interface ReviewItem {
  id: string;
  kind: 'legal' | 'sharing' | 'recruiter_intro' | 'low_confidence';
  title: string;
  summary: string;
  from: string;
  queue: 'attorney' | 'admin';
  status: 'pending' | 'approved' | 'revised' | 'rejected';
  note?: string;
  createdAt: string;
  decidedAt?: string;
  synthetic: boolean;
  introId?: string;
  country?: CountryId;
}

export interface Intro {
  id: string;
  candidateId: string;
  jobId: string;
  status: 'consent_requested' | 'consented' | 'approved' | 'declined';
  consentId: string | null;
  at: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  result?: OrchestratorResult;
  at: string;
  feedback?: 'up' | 'down';
}

export interface Toast {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'warn';
  undo?: () => void;
}

let n = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const now = () => new Date().toISOString();

const SEED_REVIEWS: ReviewItem[] = [
  { id: 'rv-seed-1', kind: 'legal', title: 'Work permit end date question', summary: 'Client asked what happens when a work permit is close to ending. Assistant shared official links and requested a lawyer review.', from: 'Client K-117', queue: 'attorney', status: 'pending', createdAt: '2026-11-27T14:00:00Z', synthetic: true },
  { id: 'rv-seed-2', kind: 'low_confidence', title: 'Question about tax on overseas income', summary: 'No verified source in the knowledge base. Assistant gave the safe fallback.', from: 'Client K-133', queue: 'admin', status: 'pending', createdAt: '2026-11-28T10:20:00Z', synthetic: true },
  { id: 'rv-seed-3', kind: 'legal', title: 'Refused application — next steps', summary: 'Client mentioned a refusal letter. Escalated to attorney review. No advice was given.', from: 'Client K-151', queue: 'attorney', status: 'approved', note: 'Booked consultation.', createdAt: '2026-11-20T09:00:00Z', decidedAt: '2026-11-21T11:00:00Z', synthetic: true },
];

const SEED_RUNS: AgentRun[] = [
  { id: 'run-seed-1', at: '2026-11-30T15:10:00Z', agent: 'settlement', agentName: 'Settlement Intelligence', intent: 'housing', maskedInput: 'Where can I find a room near [postcode]?', sourceIds: ['kb-ca-14', 'kb-on-04'], schemaValid: true, confidence: 'medium', latencyMs: 820, compliance: 'pass', reviewerDecision: 'not needed', mode: 'simulated' },
  { id: 'run-seed-2', at: '2026-11-30T15:10:01Z', agent: 'compliance', agentName: 'Trust & Compliance', intent: 'housing', maskedInput: 'Where can I find a room near [postcode]?', sourceIds: ['kb-ca-14', 'kb-on-04'], schemaValid: true, confidence: 'medium', latencyMs: 140, compliance: 'pass', reviewerDecision: 'not needed', mode: 'simulated' },
  { id: 'run-seed-3', at: '2026-11-29T11:02:00Z', agent: 'settlement', agentName: 'Settlement Intelligence', intent: 'legal_status', maskedInput: 'My permit ends soon, can I stay?', sourceIds: ['kb-ca-09'], schemaValid: true, confidence: 'medium', latencyMs: 910, compliance: 'human_review', reviewerDecision: 'pending', mode: 'simulated' },
  { id: 'run-seed-4', at: '2026-11-28T09:44:00Z', agent: 'career', agentName: 'Career & Learning', intent: 'jobs', maskedInput: 'Jobs for civil engineers, email [email]', sourceIds: ['kb-ca-11'], schemaValid: true, confidence: 'medium', latencyMs: 760, compliance: 'revise', reviewerDecision: 'not needed', mode: 'simulated' },
  { id: 'run-seed-5', at: '2026-11-27T16:30:00Z', agent: 'documents', agentName: 'Document & Communication', intent: 'translation', maskedInput: 'Translate my rental form', sourceIds: ['kb-ca-03'], schemaValid: true, confidence: 'high', latencyMs: 640, compliance: 'pass', reviewerDecision: 'not needed', mode: 'simulated' },
];

interface State {
  sessionId: string;
  personaId: string;
  profile: Profile;
  tasks: Task[];
  versions: RoadmapVersion[];
  pendingImpact: ImpactProposal | null;
  memory: MemoryItem[];
  consents: Consent[];
  referrals: Referral[];
  reviews: ReviewItem[];
  intros: Intro[];
  audit: AuditEvent[];
  agentRuns: AgentRun[];
  evals: EvalResult[];
  chat: ChatMessage[];
  staleSources: string[];
  role: Role;
  toast: Toast | null;
  startedAt: number;
  firstActionAt: number | null;
  adaptations: number;
  unlockedCount: number;

  log: (action: string, detail: string, actor?: string) => void;
  showToast: (text: string, tone?: Toast['tone'], undo?: () => void) => void;
  setRole: (r: Role) => void;
  loadPersona: (id: string) => void;
  setCountry: (c: CountryId) => void;
  updateProfile: (patch: Partial<Profile>, regenerate?: boolean) => void;
  editMemory: (id: string, value: string) => void;
  deleteMemory: (id: string) => void;
  startTask: (id: string) => void;
  completeTask: (id: string) => number;
  requestReview: (id: string) => void;
  addSuggestions: (changes: TaskChange[]) => number;
  acceptSuggestion: (id: string) => void;
  dismissSuggestion: (id: string) => void;
  proposeChange: (c: LifeChange) => ImpactProposal;
  previewScenario: (next: Profile, label: string) => void;
  acceptImpact: () => void;
  rejectImpact: () => void;
  createReferral: (p: { providerId: string; area: ServiceArea; purpose: string; fields: string[] }) => string;
  grantReferralConsent: (referralId: string, durationDays: number) => void;
  withdrawConsent: (consentId: string) => void;
  advanceReferral: (id: string, by: string) => void;
  decideReview: (id: string, decision: 'approved' | 'revised' | 'rejected', note?: string) => void;
  addReview: (r: Omit<ReviewItem, 'id' | 'createdAt' | 'status' | 'synthetic'>) => void;
  requestIntro: (candidateId: string, jobId: string) => string;
  consentIntro: (introId: string) => void;
  addChat: (m: Omit<ChatMessage, 'id' | 'at'>) => string;
  rateChat: (id: string, f: 'up' | 'down') => void;
  recordRuns: (runs: AgentRun[]) => void;
  markStale: (id: string, stale: boolean) => void;
  runEvalSuite: () => void;
  exportData: () => object;
  deleteAll: () => void;
  reset: () => void;
}

function samePlan(before: Task[], after: Task[]) {
  const serialize = (tasks: Task[]) => JSON.stringify(
    [...tasks].sort((left, right) => left.id.localeCompare(right.id)),
    (_key, value: unknown) => value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)))
      : value,
  );
  return serialize(before) === serialize(after);
}

function personaState(personaId: string) {
  const persona = getPersona(personaId);
  const profile = { ...persona.profile };
  const tasks = generateRoadmap(profile, COUNTRIES[profile.country]);
  const at = now();
  const version: RoadmapVersion = { id: uid('ver'), number: 1, createdAt: at, reason: 'First plan made from your profile', tasks };
  const memory: MemoryItem[] = [
    { id: uid('mem'), layer: 'confirmed', label: 'Destination', value: `${profile.city}, ${COUNTRIES[profile.country].name}`, tag: 'synthetic', at },
    { id: uid('mem'), layer: 'confirmed', label: 'Occupation', value: profile.occupation, tag: 'synthetic', at },
    { id: uid('mem'), layer: 'confirmed', label: 'Education', value: profile.education, tag: 'synthetic', at },
    { id: uid('mem'), layer: 'confirmed', label: 'Language level', value: profile.languageLevel, tag: 'synthetic', at },
    { id: uid('mem'), layer: 'confirmed', label: 'Budget range', value: profile.budget, tag: 'synthetic', at },
    { id: uid('mem'), layer: 'preferences', label: 'Goals', value: profile.goals.join('; '), tag: 'synthetic', at },
    { id: uid('mem'), layer: 'preferences', label: 'Skills', value: profile.skills.join(', '), tag: 'synthetic', at },
    { id: uid('mem'), layer: 'session', label: 'Demo session', value: 'Started a demo session in this browser', tag: 'synthetic', at },
    { id: uid('mem'), layer: 'roadmap_versions', label: 'Plan version 1', value: version.reason, tag: 'synthetic', at },
  ];
  return { personaId: persona.id, profile, tasks, versions: [version], memory, pendingImpact: null, chat: [] as ChatMessage[] };
}

function initial() {
  return {
    sessionId: uid('sess'),
    ...personaState('nadia'),
    consents: SEED_CONSENTS as Consent[],
    referrals: SEED_REFERRALS,
    reviews: SEED_REVIEWS,
    intros: [] as Intro[],
    audit: SEED_AUDIT,
    agentRuns: SEED_RUNS,
    evals: runEvals(),
    staleSources: [] as string[],
    role: 'immigrant' as Role,
    toast: null,
    startedAt: Date.now(),
    firstActionAt: null,
    adaptations: 0,
    unlockedCount: 0,
  };
}

const providerName = (id: string) => PROVIDERS.find((p) => p.id === id)?.name ?? 'Provider';

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      ...initial(),

      log: (action, detail, actor = 'You') =>
        set((s) => ({ audit: [{ id: uid('ae'), at: now(), actor, action, detail: maskPII(detail), synthetic: false }, ...s.audit].slice(0, 600) })),

      showToast: (text, tone = 'success', undo) => set({ toast: { id: Date.now(), text: maskPII(text), tone, undo } }),

      setRole: (role) => {
        set({ role });
        get().log('demo.role_switched', `Viewed the demo as ${role}. No real access granted.`, 'Demo');
      },

      loadPersona: (id) => {
        set({ ...personaState(id), firstActionAt: null, startedAt: Date.now(), adaptations: 0, unlockedCount: 0 });
        get().log('plan.generated', `Loaded demo profile and made a plan (${get().tasks.length} steps)`, 'System');
      },

      setCountry: (c) => {
        const mod = COUNTRIES[c];
        const s = get();
        if (c === s.profile.country) return;
        const profile = { ...s.profile, country: c, city: mod.cities[0], arrivalCity: undefined };
        const tasks = generateRoadmap(profile, mod);
        const version: RoadmapVersion = { id: uid('ver'), number: s.versions.length + 1, createdAt: now(), reason: `Destination changed to ${mod.name}`, tasks };
        set({ profile, tasks, versions: [...s.versions, version], pendingImpact: null });
        get().log('plan.version_saved', `New plan for ${mod.name}`, 'System');
      },

      updateProfile: (patch, regenerate = false) => {
        const s = get();
        const profile = { ...s.profile, ...patch };
        for (const [key, value] of Object.entries(patch)) {
          const cleaned = typeof value === 'string' ? maskPII(value) : Array.isArray(value) ? value.map(maskPII) : value;
          if (JSON.stringify(cleaned) !== JSON.stringify(value)) {
            Object.assign(profile, { [key]: cleaned });
            get().showToast(PII_WARNING, 'warn');
          }
        }
        if (!regenerate || JSON.stringify(profile) === JSON.stringify(s.profile)) return set({ profile });
        const fresh = generateRoadmap(profile, COUNTRIES[profile.country]);
        const done = new Set(s.tasks.filter((t) => t.status === 'completed').map((t) => t.id));
        const tasks = deriveStatuses(fresh.map((t) => (done.has(t.id) ? { ...t, status: 'completed' as const } : t)));
        if (samePlan(s.tasks, tasks)) return set({ profile });
        const version: RoadmapVersion = { id: uid('ver'), number: s.versions.length + 1, createdAt: now(), reason: 'You edited your profile', tasks };
        set({ profile, tasks, versions: [...s.versions, version] });
        get().log('plan.version_saved', 'Plan updated after a profile edit');
      },

      editMemory: (id, value) => {
        const safe = maskPII(value);
        if (safe !== value) get().showToast(PII_WARNING, 'warn');
        value = safe;
        set((s) => ({ memory: s.memory.map((m) => (m.id === id ? { ...m, value, tag: 'user confirmed', at: now() } : m)) }));
        get().log('memory.edited', 'Edited a saved fact');
      },
      deleteMemory: (id) => {
        set((s) => ({ memory: s.memory.filter((m) => m.id !== id) }));
        get().log('memory.deleted', 'Deleted a saved fact');
      },

      startTask: (id) => {
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id && t.status === 'available' ? { ...t, status: 'in_progress' } : t)), firstActionAt: s.firstActionAt ?? Date.now() }));
        get().log('task.started', `Started: ${get().tasks.find((t) => t.id === id)?.title}`);
      },

      completeTask: (id) => {
        const s = get();
        const task = s.tasks.find((t) => t.id === id);
        if (!task || ['completed', 'archived', 'locked'].includes(task.status)) return 0;
        const { tasks, unlocked } = completeTaskPure(s.tasks, id);
        set({
          tasks,
          firstActionAt: s.firstActionAt ?? Date.now(),
          unlockedCount: s.unlockedCount + unlocked.length,
          memory: [{ id: uid('mem'), layer: 'task_history', label: 'Completed step', value: task.title, tag: 'user confirmed', at: now() }, ...s.memory],
        });
        get().log('task.completed', `Completed: ${task.title}${unlocked.length ? ` — unlocked ${unlocked.length}` : ''}`);
        return unlocked.length;
      },

      requestReview: (id) => {
        const t = get().tasks.find((x) => x.id === id);
        if (!t) return;
        set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? { ...x, status: 'needs_review' } : x)) }));
        get().addReview({ kind: 'legal', title: `Review: ${t.title}`, summary: `Client asked a professional to review the step “${t.title}”.`, from: 'Demo client', queue: 'attorney' });
        get().log('review.requested', `Asked for professional review: ${t.title}`);
      },

      addSuggestions: (changes) => {
        const s = get();
        const existing = new Set(s.tasks.map((t) => t.title.toLowerCase()));
        const mod = COUNTRIES[s.profile.country];
        const fresh: Task[] = changes
          .filter((c) => c.kind === 'propose' && !existing.has(c.title.toLowerCase()))
          .map((c) => ({
            id: uid('sug'),
            title: c.title,
            description: c.reason,
            why: c.reason,
            category: c.category,
            jurisdiction: mod.jurisdiction,
            stage: s.profile.stage === 'before' ? 'before' : 'after',
            priority: 'low',
            status: 'available',
            prerequisites: [],
            effort_days: 1,
            deadline: null,
            source_ids: [],
            stakeholder: 'You',
            requires_review: false,
            suggested: true,
            rule: 'Suggested by the assistant. It is not part of your plan until you accept it.',
          }));
        if (fresh.length) set({ tasks: [...s.tasks, ...fresh] });
        return fresh.length;
      },
      acceptSuggestion: (id) => {
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, suggested: false } : t)) }));
        get().log('task.suggestion_accepted', `Accepted suggested step: ${get().tasks.find((t) => t.id === id)?.title}`);
      },
      dismissSuggestion: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      proposeChange: (c) => {
        const s = get();
        const p = proposeImpact(s.tasks.filter((t) => !t.suggested), s.profile, c, COUNTRIES[s.profile.country]);
        set({ pendingImpact: p });
        return p;
      },
      previewScenario: (next, label) => {
        const s = get();
        if (next.country !== s.profile.country) return;
        set({ pendingImpact: proposeProfileSwitch(s.tasks.filter((t) => !t.suggested), next, COUNTRIES[next.country], label) });
      },
      acceptImpact: () => {
        const s = get();
        const p = s.pendingImpact;
        if (!p) return;
        const suggested = s.tasks.filter((t) => t.suggested);
        const tasks = [...p.after, ...suggested];
        if (samePlan(s.tasks, tasks)) return set({ profile: p.profile, pendingImpact: null });
        const version: RoadmapVersion = { id: uid('ver'), number: s.versions.length + 1, createdAt: now(), reason: p.headline, tasks };
        set({
          tasks,
          profile: p.profile,
          versions: [...s.versions, version],
          pendingImpact: null,
          adaptations: s.adaptations + 1,
          memory: [{ id: uid('mem'), layer: 'roadmap_versions', label: `Plan version ${version.number}`, value: p.headline, tag: 'user confirmed', at: now() }, ...s.memory],
        });
        get().log('plan.version_saved', `Accepted new plan: ${p.headline}`);
      },
      rejectImpact: () => {
        set({ pendingImpact: null });
        get().log('plan.change_declined', 'Kept the current plan');
      },

      createReferral: ({ providerId, area, purpose, fields }) => {
        const safePurpose = maskPII(purpose);
        const safeFields = fields.map(maskPII);
        if (safePurpose !== purpose || safeFields.some((field, index) => field !== fields[index])) get().showToast(PII_WARNING, 'warn');
        purpose = safePurpose;
        fields = safeFields;
        const id = uid('rf');
        const at = now();
        const r: Referral = {
          id, client: 'You (demo)', country: get().profile.country, providerId, area, purpose, fields, status: 'consent_required', consentId: null, appointment: null, outcome: null, createdAt: at,
          history: [{ status: 'draft', at, by: 'You' }, { status: 'consent_required', at, by: 'System' }], seeded: false,
        };
        set((s) => ({ referrals: [r, ...s.referrals] }));
        get().log('referral.drafted', `Drafted referral to ${providerName(providerId)}`);
        return id;
      },

      grantReferralConsent: (referralId, durationDays) => {
        const s = get();
        const r = s.referrals.find((x) => x.id === referralId);
        if (!r) return;
        const c: Consent = { id: uid('cs'), recipient: providerName(r.providerId), recipientId: r.providerId, purpose: r.purpose, fields: r.fields, durationDays, grantedAt: now(), withdrawnAt: null, referralId, introId: null };
        const consents = [c, ...s.consents];
        if (!canShare(r.providerId, c.id, consents)) return;
        set({
          consents,
          referrals: s.referrals.map((x) => (x.id === referralId ? { ...x, consentId: c.id, status: 'submitted', history: [...x.history, { status: 'submitted', at: now(), by: 'You' }] } : x)),
          memory: [
            { id: uid('mem'), layer: 'consents', label: `Consent to ${c.recipient}`, value: `${c.fields.join(', ')} for ${durationDays} days`, tag: 'user confirmed', at: now() },
            { id: uid('mem'), layer: 'referrals', label: 'Referral sent', value: `${c.recipient}: ${r.purpose}`, tag: 'user confirmed', at: now() },
            ...s.memory,
          ],
        });
        get().log('consent.granted', `Shared ${c.fields.length} fields with ${c.recipient} for ${durationDays} days`);
        get().log('referral.submitted', `Referral submitted to ${c.recipient}`);
      },

      withdrawConsent: (consentId) => {
        const s = get();
        set({
          consents: s.consents.map((c) => (c.id === consentId ? { ...c, withdrawnAt: now() } : c)),
          referrals: s.referrals.map((r) =>
            r.consentId === consentId && !['completed', 'follow_up'].includes(r.status)
              ? { ...r, status: 'consent_required', consentId: null, history: [...r.history, { status: 'consent_required', at: now(), by: 'You' }] }
              : r,
          ),
          intros: s.intros.map((i) => (i.consentId === consentId ? { ...i, status: 'declined', consentId: null } : i)),
        });
        get().log('consent.withdrawn', 'Withdrew a consent. Sharing stopped.');
      },

      advanceReferral: (id, by) => {
        const s = get();
        const r = s.referrals.find((x) => x.id === id);
        if (!r) return;
        const i = REFERRAL_FLOW.indexOf(r.status);
        if (i < 2 || i >= REFERRAL_FLOW.length - 1) return; // needs consent first; or done
        if (!canViewReferral(r, s.consents)) {
          get().showToast('Consent is missing or withdrawn, so this referral cannot move forward.', 'warn');
          return;
        }
        const next = REFERRAL_FLOW[i + 1];
        const appointment = next === 'scheduled' ? new Date(Date.now() + 5 * 86_400_000).toISOString() : r.appointment;
        const outcome = next === 'completed' ? 'Met with the client and agreed next steps.' : r.outcome;
        let tasks = s.tasks;
        if (next === 'completed' && !r.seeded) {
          const prov = providerName(r.providerId);
          tasks = [
            ...s.tasks,
            {
              id: uid('fu'), title: `Follow up with ${prov}`, description: `Do the next steps agreed with ${prov}.`, why: 'A referral works best when you act on what was agreed.',
              category: r.area, jurisdiction: COUNTRIES[s.profile.country].jurisdiction, stage: 'after', priority: 'medium', status: 'available', prerequisites: [], effort_days: 2,
              deadline: null, source_ids: [], stakeholder: prov, requires_review: false, rule: 'Added because your referral was completed.',
            },
          ];
        }
        set({
          tasks,
          referrals: s.referrals.map((x) => (x.id === id ? { ...x, status: next, appointment, outcome, history: [...x.history, { status: next, at: now(), by }] } : x)),
        });
        get().log(`referral.${next}`, `Referral to ${providerName(r.providerId)} is now ${next.replace('_', ' ')}`, by);
        if (next === 'completed' && !r.seeded) get().log('task.added', 'Follow-up step added to the plan', 'System');
      },

      addReview: (r) => set((s) => ({ reviews: [{ ...r, country: r.country ?? s.profile.country,
        title: maskPII(r.title), summary: maskPII(r.summary), from: maskPII(r.from),
        id: uid('rv'), createdAt: now(), status: 'pending', synthetic: false }, ...s.reviews] })),

      decideReview: (id, decision, note) => {
        const s = get();
        const rv = s.reviews.find((r) => r.id === id);
        if (!rv || rv.status !== 'pending' || (decision !== 'approved' && !note?.trim())) return;
        const safeNote = note && maskPII(note.trim());
        if (note?.trim() !== safeNote) get().showToast(PII_WARNING, 'warn');
        if (rv.introId && decision === 'approved' && !canApproveIntro(s.intros.find((i) => i.id === rv.introId), s.consents)) {
          get().showToast('Candidate consent is no longer active.', 'warn');
          return;
        }
        set({
          reviews: s.reviews.map((r) => (r.id === id ? { ...r, status: decision, note: safeNote, decidedAt: now() } : r)),
          intros: rv?.introId ? s.intros.map((i) => (i.id === rv.introId ? { ...i, status: decision === 'approved' ? 'approved' : 'declined' } : i)) : s.intros,
          tasks: rv?.kind === 'legal' ? s.tasks.map((t) => (t.status === 'needs_review' && rv.title.endsWith(t.title) ? { ...t, status: decision === 'rejected' ? 'available' : 'completed' } : t)) : s.tasks,
          agentRuns: s.agentRuns.map((a) => (a.reviewerDecision === 'pending' ? { ...a, reviewerDecision: decision } : a)),
        });
        set((st) => ({ tasks: deriveStatuses(st.tasks) }));
        get().log(`review.${decision}`, `${rv?.queue === 'attorney' ? 'Attorney' : 'Admin'} ${decision} “${rv?.title}”`, rv?.queue === 'attorney' ? 'Attorney' : 'Admin');
      },

      requestIntro: (candidateId, jobId) => {
        const id = uid('in');
        set((s) => ({ intros: [{ id, candidateId, jobId, status: 'consent_requested', consentId: null, at: now() }, ...s.intros] }));
        get().log('intro.requested', 'Recruiter asked for an interview introduction (waiting for candidate consent)', 'Recruiter');
        return id;
      },

      consentIntro: (introId) => {
        const s = get();
        const intro = s.intros.find((i) => i.id === introId);
        if (!intro || intro.status !== "consent_requested") return;
        const c: Consent = { id: uid('cs'), recipient: 'Fictional Talent Partners (recruiter)', recipientId: 'pr-03', purpose: 'Interview introduction', fields: ['Skills summary', 'Language level', 'Years of experience'], durationDays: 30, grantedAt: now(), withdrawnAt: null, referralId: null, introId };
        set({
          consents: [c, ...s.consents],
          intros: s.intros.map((i) => (i.id === introId ? { ...i, status: 'consented', consentId: c.id } : i)),
          memory: [{ id: uid('mem'), layer: 'consents', label: 'Consent to recruiter', value: `${c.fields.join(', ')} for 30 days`, tag: 'user confirmed', at: now() }, ...s.memory],
        });
        get().addReview({ kind: 'recruiter_intro', title: 'Recruiter introduction', summary: 'Candidate consented to share a skills summary for one interview request. A person must approve before it is sent.', from: 'Candidate A', queue: 'admin', introId });
        get().log('consent.granted', 'Candidate consented to a recruiter introduction (3 fields, 30 days)');
      },

      addChat: (m) => {
        const text = maskPII(m.text);
        const result = m.result && { ...m.result, answer: maskAgentOutput(m.result.answer), compliance: { ...m.result.compliance, revised: maskAgentOutput(m.result.compliance.revised) }, whyThis: m.result.whyThis.map(maskPII), runs: m.result.runs.map((run) => ({ ...run, maskedInput: maskPII(run.maskedInput) })) };
        if (text !== m.text || (result && JSON.stringify(result) !== JSON.stringify(m.result))) get().showToast(PII_WARNING, 'warn');
        const id = uid('msg');
        set((s) => ({ chat: [...s.chat, { ...m, text, result, id, at: now() }], firstActionAt: s.firstActionAt ?? Date.now() }));
        return id;
      },
      rateChat: (id, f) => set((s) => ({ chat: s.chat.map((c) => (c.id === id ? { ...c, feedback: f } : c)) })),

      recordRuns: (runs) => {
        runs = runs.map((run) => ({ ...run, maskedInput: maskPII(run.maskedInput) }));
        set((s) => ({ agentRuns: [...runs, ...s.agentRuns].slice(0, 200) }));
        const last = runs[0];
        if (last) {
          get().log('agent.run', `${runs.map((r) => r.agentName).join(' → ')} answered (${last.mode})`, 'Orchestrator');
          set((s) => ({ memory: [{ id: uid('mem'), layer: 'agent_summaries' as const, label: `Assistant answer about ${last.intent.replace('_', ' ')}`, value: last.maskedInput, tag: 'AI suggestion' as const, at: now() }, ...s.memory].slice(0, 120) }));
          if (runs.some((r) => r.compliance === 'human_review')) {
            get().addReview({ kind: last.intent === 'legal_status' ? 'legal' : 'low_confidence', title: last.intent === 'legal_status' ? 'Legal-status question' : 'Low-confidence answer', summary: `Question: “${last.maskedInput}”. The assistant shared official links only and asked for a person to review.`, from: 'Demo client', queue: last.intent === 'legal_status' ? 'attorney' : 'admin' });
          }
        }
      },

      markStale: (id, stale) => {
        set((s) => ({ staleSources: stale ? [...new Set([...s.staleSources, id])] : s.staleSources.filter((x) => x !== id) }));
        get().log(stale ? 'kb.marked_stale' : 'kb.marked_current', `Knowledge source ${stale ? 'marked for re-check' : 'marked current'}`, 'Admin');
      },

      runEvalSuite: () => {
        set({ evals: runEvals() });
        get().log('eval.run', 'Ran the evaluation suite in the browser', 'Admin');
      },

      exportData: () => {
        const s = get();
        get().log('data.exported', 'Exported personal demo data');
        return {
          exported_at: now(),
          note: 'Synthetic demo data from this browser only.',
          profile: s.profile,
          memory: s.memory,
          plan: s.tasks.map(({ id, title, status, category, stage }) => ({ id, title, status, category, stage })),
          plan_versions: s.versions.map(({ number, createdAt, reason }) => ({ number, createdAt, reason })),
          consents: s.consents,
          referrals: s.referrals.filter((r) => !r.seeded),
        };
      },

      deleteAll: () => {
        const s = get();
        set({ memory: [], chat: [], consents: s.consents.map((c) => ({ ...c, withdrawnAt: c.withdrawnAt ?? now() })), referrals: s.referrals.filter((r) => r.seeded) });
        get().log('data.deleted', 'Deleted personal memory, chat, consents and referrals');
      },

      reset: () => {
        localStorage.removeItem('horizonos-demo-v1');
        set({ ...initial() });
      },
    }),
    {
      name: 'horizonos-demo-v1',
      merge: (saved, fresh) => restoreSandbox(saved as Partial<State> | undefined, fresh),
      partialize: (s) => {
        const { toast: _t, ...rest } = s;
        return rest;
      },
    },
  ),
);

function restoreSandbox(saved: Partial<State> | undefined, fresh: State): State {
  if (!saved) return fresh;
  const state = { ...fresh, ...saved };
  const profile = { ...state.profile, city: maskPII(state.profile.city), occupation: maskPII(state.profile.occupation), education: maskPII(state.profile.education), arrivalCity: state.profile.arrivalCity && maskPII(state.profile.arrivalCity), skills: state.profile.skills.map(maskPII), goals: state.profile.goals.map(maskPII) };
  state.profile = profile;
  state.memory = state.memory.map((entry) => ({ ...entry, value: maskPII(entry.value), label: maskPII(entry.label) }));
  state.audit = state.audit.map((event) => ({ ...event, detail: maskPII(event.detail) }));
  state.reviews = state.reviews.map((review) => ({ ...review, title: maskPII(review.title), summary: maskPII(review.summary), note: review.note && maskPII(review.note) }));
  state.chat = state.chat.map((message) => ({
    ...message, text: maskPII(message.text), result: message.result && {
      ...message.result, answer: maskAgentOutput(message.result.answer), compliance: { ...message.result.compliance, revised: maskAgentOutput(message.result.compliance.revised) }, whyThis: message.result.whyThis.map(maskPII),
      runs: message.result.runs.map((run) => ({ ...run, maskedInput: maskPII(run.maskedInput) })),
    },
  }));
  state.agentRuns = state.agentRuns.map((run) => ({ ...run, maskedInput: maskPII(run.maskedInput) }));
  state.referrals = state.referrals.map((referral) => ({ ...referral, purpose: maskPII(referral.purpose), fields: referral.fields.map(maskPII) }));
  state.consents = [
    ...state.consents.map((entry) => ({ ...entry, purpose: maskPII(entry.purpose), fields: entry.fields.map(maskPII) })),
    ...SEED_CONSENTS.filter((entry) => !state.consents.some((current) => current.id === entry.id)),
  ];
  return state;
}

export const activeTasks = (tasks: Task[]) => tasks.filter((t) => t.status !== 'archived' && !t.suggested);
export const progressOf = (tasks: Task[]) => {
  const a = activeTasks(tasks);
  const done = a.filter((t) => t.status === 'completed').length;
  return { done, total: a.length, pct: a.length ? Math.round((done / a.length) * 100) : 0 };
};
