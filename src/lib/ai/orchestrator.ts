import type { CountryId, ServiceArea } from '@/lib/planning/types';
import { KB_BY_ID, searchKnowledge, type KnowledgeSource } from '@/seed/knowledge';
import { AGENT_NAMES, AgentOutputSchema, OrchestratorInputSchema, type AgentId, type AgentOutput, type OrchestratorInput } from './schema';
import { checkCompliance, maskPII, type ComplianceResult } from './compliance';

export type Intent = ServiceArea | 'legal_status' | 'unknown';

const INTENT_RULES: [Intent, RegExp][] = [
  ['legal_status', /\b(visa|permit|status|deport|refus|appeal|citizenship|permanent resid|expir|overstay|asylum|lawyer|legal)/i],
  ['translation', /\b(translat|certificate|document|letter in)/i],
  ['interview', /\b(interview|star method|mock)/i],
  ['credentials', /\b(credential|licen[cs]|degree|recogni|regulator|equivalen|accredit)/i],
  ['esl', /\b(english|german|language|class|ielts|celpip|speak|grammar|vocab)/i],
  ['jobs', /\b(job|work|employ|resume|résumé|cv|hire|career|salary)/i],
  ['housing', /\b(rent|housing|apartment|flat|landlord|lease|room|tenant|home)/i],
  ['benefits', /\b(benefit|health|insurance|child|support|welfare|public funds|tax)/i],
  ['community', /\b(friend|community|mentor|lonely|group|volunteer|network|church|mosque|temple)/i],
  ['case', /\b(sin|bank|document|deadline|checklist|first step|arrive|arrival|plan)/i],
];

export function classifyIntent(query: string): Intent {
  for (const [intent, re] of INTENT_RULES) if (re.test(query)) return intent;
  return 'unknown';
}

const AGENT_FOR: Record<Intent, AgentId> = {
  legal_status: 'settlement', case: 'settlement', housing: 'settlement', benefits: 'settlement', community: 'settlement',
  jobs: 'career', credentials: 'career', esl: 'career', interview: 'career',
  translation: 'documents', unknown: 'settlement',
};

export function selectAgents(intent: Intent): AgentId[] {
  const primary = AGENT_FOR[intent];
  // Max depth 2: a primary specialist, plus Settlement for credential questions (bridging referrals).
  return intent === 'credentials' ? [primary, 'settlement'] : [primary];
}

export interface AgentRun {
  id: string;
  at: string;
  agent: AgentId | 'orchestrator';
  agentName: string;
  intent: Intent;
  maskedInput: string;
  sourceIds: string[];
  schemaValid: boolean;
  confidence: 'high' | 'medium' | 'low';
  latencyMs: number;
  compliance: ComplianceResult['verdict'];
  reviewerDecision: 'pending' | 'approved' | 'revised' | 'rejected' | 'not needed';
  mode: 'live' | 'simulated';
}

export interface OrchestratorResult {
  answer: AgentOutput;
  agentsUsed: AgentId[];
  sources: KnowledgeSource[];
  compliance: ComplianceResult;
  runs: AgentRun[];
  mode: 'live' | 'practice';
  whyThis: string[];
  intent: Intent;
}

/* ───────────────────── Practice mode (rules + saved guidance) ───────────────────── */

const GUIDE: Record<Intent, { summary: string; actions: string[]; confidence: 'high' | 'medium' | 'low' }> = {
  legal_status: {
    summary: 'This is a legal-status question. I can share where official information lives, but only a licensed professional should advise on your case. I have sent it to the review queue.',
    actions: ['Read the official status page for your country.', 'Ask for an attorney review in Referrals.', 'Do not pay anyone who promises a result.'],
    confidence: 'medium',
  },
  case: {
    summary: 'Start with your documents. Most early steps — like a work number, health card and bank account — ask for them. Your plan shows which step is ready now.',
    actions: ['Open My Plan and finish the step marked Ready.', 'Keep originals safe and make copies.'],
    confidence: 'high',
  },
  housing: {
    summary: 'A common guide is to keep rent near 30% of income. Start with a short-term place, then search for longer-term housing. A housing help desk can review a lease with you.',
    actions: ['Use the rent calculator in Housing.', 'Read your rights as a tenant on the official page.', 'Ask a settlement agency about housing help.'],
    confidence: 'medium',
  },
  benefits: {
    summary: 'Some public supports may help you. Each one has its own rules, so I cannot say if you qualify. Here are official places to look and questions to ask.',
    actions: ['List the benefits you want to investigate.', 'Ask a settlement worker which ones fit your situation.', 'Check the official page before applying.'],
    confidence: 'medium',
  },
  community: {
    summary: 'Settlement agencies and community groups can connect you with mentors, classes and friends. Many services are free.',
    actions: ['Browse fictional groups in Community.', 'Send a consented referral when you are ready.'],
    confidence: 'high',
  },
  jobs: {
    summary: 'Your skills match several roles. Start with roles that do not need a licence, and build local experience while you work toward your profession.',
    actions: ['See explained matches in Career.', 'Practise a STAR answer before applying.', 'Adapt your résumé to local style.'],
    confidence: 'medium',
  },
  credentials: {
    summary: 'In a regulated profession, a licensing body decides recognition — not this app. Gather transcripts and work letters, then follow your regulator’s steps.',
    actions: ['Open the credential organiser in Career.', 'Find your regulator in My Plan.', 'Look into bridging programs if you lack local experience.'],
    confidence: 'medium',
  },
  esl: {
    summary: 'Practise a little every day. Focus on workplace words for your field. Free classes may be available — check the official language page.',
    actions: ['Open your language plan.', 'Try today’s vocabulary exercise.'],
    confidence: 'high',
  },
  interview: {
    summary: 'Use the STAR method: Situation, Task, Action, Result. Keep each answer near two minutes and end with what you learned.',
    actions: ['Start a mock interview in Career.'],
    confidence: 'high',
  },
  translation: {
    summary: 'I can make an unofficial side-by-side translation to help you understand a document. It is not certified. Official processes may need a certified translator.',
    actions: ['Open Documents and choose a sample.', 'Check whether you need a certified translation.'],
    confidence: 'high',
  },
  unknown: { summary: "I don't have verified information for this.", actions: ['Ask a settlement worker or check official sources.'], confidence: 'low' },
};

function practiceAgent(agent: AgentId, intent: Intent, sources: KnowledgeSource[], input: OrchestratorInput): AgentOutput {
  const g = GUIDE[intent];
  const proposals: AgentOutput['task_changes'] =
    intent === 'esl' && input.profile_snapshot.languageLevel !== 'advanced'
      ? [{ kind: 'propose', title: 'Practise workplace vocabulary weekly', category: 'esl', reason: 'Your language level is not yet advanced.' }]
      : intent === 'community'
        ? [{ kind: 'propose', title: 'Attend one community event this month', category: 'community', reason: 'Local connections help with jobs and wellbeing.' }]
        : intent === 'interview'
          ? [{ kind: 'propose', title: 'Record two STAR answers', category: 'interview', reason: 'Practice makes interviews less stressful.' }]
          : [];
  return {
    agent_id: agent,
    intent,
    summary: sources.length ? g.summary : "I don't have verified information for this. Please check official sources or ask a professional.",
    actions: g.actions,
    source_ids: sources.slice(0, 3).map((s) => s.id),
    limitations: 'Practice mode: answers come from saved guidance. General information, not legal advice. Verify at the official source.',
    confidence: sources.length ? g.confidence : 'low',
    review_required: intent === 'legal_status',
    task_changes: proposals,
  };
}

/* ───────────────────── Live mode (edge function) ───────────────────── */

const FN_URL = import.meta.env?.VITE_SUPABASE_URL ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/orchestrator` : null;
export const LIVE_CONFIGURED = !!FN_URL;

async function callLive(input: OrchestratorInput): Promise<AgentOutput[] | null> {
  if (!FN_URL) return null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 20_000);
    try {
      const res = await fetch(FN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '' },
        body: JSON.stringify(input),
        signal: ctrl.signal,
      });
      if (!res.ok) continue;
      const json = (await res.json()) as { outputs?: unknown[] };
      const parsed = (json.outputs ?? []).map((o) => AgentOutputSchema.safeParse(o));
      if (parsed.length && parsed.every((p) => p.success)) return parsed.map((p) => p.data!);
    } catch {
      /* retry once, then fall back */
    } finally {
      clearTimeout(timer);
    }
  }
  return null;
}

/* ───────────────────── Rate limit: 20 / minute / session ───────────────────── */

const calls: number[] = [];
export function rateLimited(now = Date.now()): boolean {
  while (calls.length && now - calls[0] > 60_000) calls.shift();
  if (calls.length >= 20) return true;
  calls.push(now);
  return false;
}

let runCounter = 0;
const rid = () => `run-${Date.now().toString(36)}-${(runCounter++).toString(36)}`;

/** classify → retrieve → select → call (live or practice) → validate → merge → Trust & Compliance last. */
export async function orchestrate(raw: OrchestratorInput, opts: { forcePractice?: boolean } = {}): Promise<OrchestratorResult> {
  const input = OrchestratorInputSchema.parse({
    ...raw, query: maskPII(raw.query),
    profile_snapshot: { ...raw.profile_snapshot, occupation: maskPII(raw.profile_snapshot.occupation), skills: raw.profile_snapshot.skills.map(maskPII) },
    active_tasks: raw.active_tasks.map(maskPII),
  });
  const started = performance.now();
  const intent = classifyIntent(input.query);
  const topic = intent === 'legal_status' || intent === 'unknown' ? undefined : intent;
  let sources =
    intent === 'legal_status'
      ? searchKnowledge('status citizenship permanent residence immigration visas fraud official', { country: input.country, topic: 'case' })
      : searchKnowledge(input.query, { country: input.country, topic });
  if (!sources.length && topic) sources = searchKnowledge(topic, { country: input.country, topic });
  if (intent === 'unknown') sources = [];
  const agents = selectAgents(intent);

  let outputs: AgentOutput[] | null = null;
  let mode: 'live' | 'practice' = 'practice';
  if (!opts.forcePractice) {
    outputs = await callLive(input);
    if (outputs) mode = 'live';
  }
  if (!outputs) outputs = agents.map((a) => practiceAgent(a, intent, sources, input));

  const valid = outputs.filter((o) => AgentOutputSchema.safeParse(o).success);
  // Conflict resolution: lowest confidence wins; review flag is sticky; sources are unioned.
  const rank = { high: 2, medium: 1, low: 0 } as const;
  const merged: AgentOutput = {
    ...valid[0],
    summary: [...new Set(valid.map((v) => v.summary))].join(' '),
    actions: [...new Set(valid.flatMap((v) => v.actions))].slice(0, 6),
    source_ids: [...new Set(valid.flatMap((v) => v.source_ids))],
    confidence: valid.reduce((m, v) => (rank[v.confidence] < rank[m] ? v.confidence : m), 'high' as AgentOutput['confidence']),
    review_required: valid.some((v) => v.review_required),
    task_changes: valid.flatMap((v) => v.task_changes),
  };
  const compliance = checkCompliance(merged, { legalTopic: intent === 'legal_status' });
  const latency = Math.round(performance.now() - started) + (mode === 'practice' ? 180 : 0);
  const at = new Date().toISOString();
  const masked = maskPII(input.query).slice(0, 140);
  const runMode = mode === 'live' ? 'live' : 'simulated';
  const runs: AgentRun[] = [
    ...agents.map((a, i): AgentRun => ({
      id: rid(), at, agent: a, agentName: AGENT_NAMES[a], intent, maskedInput: masked,
      sourceIds: valid[i]?.source_ids ?? [], schemaValid: !!valid[i], confidence: valid[i]?.confidence ?? 'low',
      latencyMs: Math.round(latency * 0.7), compliance: compliance.verdict,
      reviewerDecision: compliance.verdict === 'human_review' ? 'pending' : 'not needed', mode: runMode,
    })),
    {
      id: rid(), at, agent: 'compliance', agentName: AGENT_NAMES.compliance, intent, maskedInput: masked,
      sourceIds: compliance.revised.source_ids, schemaValid: true, confidence: compliance.revised.confidence,
      latencyMs: Math.round(latency * 0.3), compliance: compliance.verdict,
      reviewerDecision: compliance.verdict === 'human_review' ? 'pending' : 'not needed', mode: runMode,
    },
  ];
  const whyThis = [
    `Your destination: ${input.country === 'uk' ? 'United Kingdom' : input.country[0].toUpperCase() + input.country.slice(1)}`,
    `Your job: ${input.profile_snapshot.occupation}`,
    `Your language level: ${input.profile_snapshot.languageLevel}`,
    `Your budget range: ${input.profile_snapshot.budget}`,
    ...(input.active_tasks.length ? [`Your ready steps: ${input.active_tasks.slice(0, 2).join(', ')}`] : []),
  ];
  return {
    answer: compliance.revised,
    agentsUsed: agents,
    sources: compliance.revised.source_ids.map((id) => KB_BY_ID.get(id)!).filter(Boolean),
    compliance,
    runs,
    mode,
    whyThis,
    intent,
  };
}

export const countryName = (c: CountryId) => ({ canada: 'Canada', uk: 'United Kingdom', germany: 'Germany' })[c];
