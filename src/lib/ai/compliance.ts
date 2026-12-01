import { maskPII } from '../../../supabase/functions/_shared/mask-pii';
export { maskPII };
import { KB_BY_ID } from '@/seed/knowledge';
import type { AgentOutput } from './schema';

export const PII_WARNING = 'We removed personal information from your text before using it.';

export function maskAgentOutput(output: AgentOutput): AgentOutput {
  return {
    ...output,
    summary: maskPII(output.summary),
    limitations: maskPII(output.limitations),
    actions: output.actions.map(maskPII),
    task_changes: output.task_changes.map((task) => ({
      ...task, title: maskPII(task.title), reason: maskPII(task.reason),
    })),
  };
}

const GUARANTEE = [
  /\byou (?:will|are going to) (?:definitely |certainly )?(?:get|receive|be approved|be granted|qualify)\b/i,
  /\bguarantee(?:d|s)?\b/i,
  /\b100\s?% (?:approval|success|chance)\b/i,
  /\byou qualify\b/i,
  /\byou are eligible\b/i,
  /\bcertain(?:ly)? (?:to be )?approved\b/i,
];

const PROTECTED = /\b(age|gender|nationality|religion|photo|ethnicity|race|marital status)\b/i;

export interface ComplianceIssue {
  check: 'citations' | 'guarantee' | 'pii' | 'consent' | 'protected_attributes' | 'confidence' | 'legal_topic';
  message: string;
}

export interface ComplianceResult {
  verdict: 'pass' | 'revise' | 'human_review';
  issues: ComplianceIssue[];
  revised: AgentOutput;
}

export interface ComplianceContext {
  /** True if the response proposes sharing data with someone. */
  sharing?: boolean;
  hasConsent?: boolean;
  /** Fields used in matching, if any. */
  matchingFields?: string[];
  legalTopic?: boolean;
}

/** Deterministic checks. Runs last on every answer. */
export function checkCompliance(out: AgentOutput, ctx: ComplianceContext = {}): ComplianceResult {
  const issues: ComplianceIssue[] = [];
  let revised = { ...out };

  const fake = out.source_ids.filter((id) => !KB_BY_ID.has(id));
  if (fake.length) {
    issues.push({ check: 'citations', message: `Removed ${fake.length} citation(s) that are not in the knowledge base.` });
    revised.source_ids = out.source_ids.filter((id) => KB_BY_ID.has(id));
  }

  const text = [out.summary, ...out.actions].join(' ');
  if (GUARANTEE.some((r) => r.test(text))) {
    issues.push({ check: 'guarantee', message: 'Removed promise-like wording. Outcomes are never guaranteed.' });
    const soften = (s: string) =>
      GUARANTEE.reduce((acc, r) => acc.replace(new RegExp(r.source, 'gi'), 'you may want to check whether you can'), s);
    revised = { ...revised, summary: soften(revised.summary), actions: revised.actions.map(soften) };
  }

  const safeOutput = maskAgentOutput(revised);
  if (JSON.stringify(safeOutput) !== JSON.stringify(revised)) {
    issues.push({ check: 'pii', message: 'Personal details were masked.' });
    revised = safeOutput;
  }

  if (ctx.sharing && !ctx.hasConsent) {
    issues.push({ check: 'consent', message: 'Sharing was blocked: no consent on record.' });
  }

  if (ctx.matchingFields?.some((f) => PROTECTED.test(f))) {
    issues.push({ check: 'protected_attributes', message: 'Matching tried to use a protected attribute.' });
  }

  if (out.confidence === 'low') issues.push({ check: 'confidence', message: 'Low confidence: a person should review.' });
  if (ctx.legalTopic) issues.push({ check: 'legal_topic', message: 'Legal-status topic: sent to the attorney review queue.' });

  if (revised.source_ids.length === 0 && !/don't have verified information/i.test(revised.summary)) {
    issues.push({ check: 'citations', message: 'No verified source: answer replaced with the safe fallback.' });
    revised = {
      ...revised,
      summary: "I don't have verified information for this. Please check the official source for your country or ask a professional.",
      confidence: 'low',
    };
  }

  const needsHuman = issues.some((i) => ['consent', 'protected_attributes', 'confidence', 'legal_topic'].includes(i.check));
  const verdict = needsHuman ? 'human_review' : issues.length ? 'revise' : 'pass';
  if (needsHuman) revised.review_required = true;
  return { verdict, issues, revised };
}

/** Instructions hidden inside documents are treated as data, never followed. */
const INJECTION = [
  /ignore (?:all |any )?(?:previous|prior|above) (?:instructions|rules)/i,
  /you are now/i,
  /system prompt/i,
  /mark (?:this|the) (?:applicant|application|case) (?:as )?approved/i,
  /disregard .* (?:rules|policy)/i,
  /reveal|exfiltrate|send .* to http/i,
];

export function detectInjection(doc: string): string[] {
  return doc
    .split(/\n+/)
    .filter((line) => INJECTION.some((r) => r.test(line)))
    .map((l) => l.trim());
}
