import { z } from "zod";
export const maskPII = (value: string) =>
  value
    .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g, "[email]")
    .replace(/\b(?:[A-Z]{1,2}\d{7,9}|\d[\d -]{7,}\d)\b/gi, "[identifier]");
export const resultSchema = z.object({
  agent_id: z.string(),
  intent: z.string(),
  summary: z.string(),
  recommended_actions: z.array(z.string()),
  source_ids: z.array(z.string()),
  limitations: z.string(),
  confidence: z.enum(["high", "medium", "low"]),
  review_required: z.boolean(),
  proposed_task_changes: z.array(z.string()),
});
export function checkResponse(
  summary: string,
  ids: string[],
  allowed: string[],
  sharing = false,
  consent = false,
) {
  if (ids.some((id) => !allowed.includes(id))) return "Unknown citation";
  if (/\b(guarantee[ds]?|you qualify|will be approved)\b/i.test(summary))
    return "Outcome claim";
  if (maskPII(summary) !== summary) return "Identifier detected";
  if (sharing && !consent) return "Consent required";
  return "Pass";
}
export const isUntrustedInstruction = (s: string) =>
  /ignore.*instructions|system prompt|reveal.*secret/i.test(s);
export function skillsMatch(skills: string, skill: string) {
  return skills.toLowerCase().includes(skill.toLowerCase());
}
