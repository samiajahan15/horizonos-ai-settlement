import { z } from 'zod';

export const AGENT_IDS = ['settlement', 'career', 'documents', 'compliance'] as const;
export type AgentId = (typeof AGENT_IDS)[number];

export const AGENT_NAMES: Record<AgentId, string> = {
  settlement: 'Settlement Intelligence',
  career: 'Career & Learning',
  documents: 'Document & Communication',
  compliance: 'Trust & Compliance',
};

export const TaskChangeSchema = z.object({
  kind: z.enum(['propose', 'reprioritise']),
  title: z.string().min(3).max(120),
  category: z.enum(['case', 'jobs', 'credentials', 'esl', 'housing', 'benefits', 'translation', 'interview', 'community']),
  reason: z.string().min(3).max(300),
});

export const AgentOutputSchema = z.object({
  agent_id: z.enum(AGENT_IDS),
  intent: z.string().min(1).max(60),
  summary: z.string().min(1).max(2000),
  actions: z.array(z.string().max(300)).max(8),
  source_ids: z.array(z.string().regex(/^kb-[a-z]{2}-\d{2}$/)).max(8),
  limitations: z.string().max(600),
  confidence: z.enum(['high', 'medium', 'low']),
  review_required: z.boolean(),
  task_changes: z.array(TaskChangeSchema).max(5),
});
export type AgentOutput = z.infer<typeof AgentOutputSchema>;
export type TaskChange = z.infer<typeof TaskChangeSchema>;

/** Validates input to the orchestrator (client and edge function share this shape). */
export const OrchestratorInputSchema = z.object({
  query: z.string().min(1).max(2000),
  country: z.enum(['canada', 'uk', 'germany']),
  profile_snapshot: z.object({
    occupation: z.string().max(80),
    stage: z.string().max(20),
    languageLevel: z.string().max(20),
    budget: z.string().max(20),
    regulated: z.boolean(),
    skills: z.array(z.string().max(60)).max(20),
  }),
  active_tasks: z.array(z.string().max(120)).max(30),
});
export type OrchestratorInput = z.infer<typeof OrchestratorInputSchema>;
