import type { Candidate, Job } from '@/seed/world';

/** The only fields matching may read. Name, age, gender, nationality, religion and photo are excluded. */
export const MATCH_FIELDS = ['skills', 'languageLevel', 'yearsExperience', 'occupation'] as const;
export const PROTECTED_FIELDS = ['name', 'age', 'gender', 'nationality', 'religion', 'photo'] as const;

export interface MatchInput {
  skills: string[];
  languageLevel: 'beginner' | 'intermediate' | 'advanced';
  occupation: string;
  yearsExperience?: number;
}

export interface MatchResult {
  fit: 'Strong match' | 'Partial match' | 'Early match';
  score: number;
  matched: string[];
  missing: string[];
  reasons: string[];
  nextStep: string;
}

const LEVEL = { beginner: 0, intermediate: 1, advanced: 2 } as const;
const norm = (s: string) => s.trim().toLowerCase();

/** Strip a candidate down to the allowed fields before matching. */
export function toMatchInput(c: Candidate): MatchInput {
  return { skills: c.skills, languageLevel: c.languageLevel, occupation: c.occupation, yearsExperience: c.yearsExperience };
}

/**
 * Explained skills match. Never rejects anyone: the lowest outcome is "Early match"
 * with concrete steps to close gaps.
 */
export function matchJob(person: MatchInput, job: Job): MatchResult {
  const mine = new Set(person.skills.map(norm));
  const matched = job.skills.filter((s) => mine.has(norm(s)));
  const missing = job.skills.filter((s) => !mine.has(norm(s)));
  const langOk = LEVEL[person.languageLevel] >= LEVEL[job.language];
  let score = job.skills.length ? matched.length / job.skills.length : 0;
  if (!langOk) score -= 0.15;
  if (job.needsLicence) score -= 0.2;
  score = Math.max(0, Math.min(1, score));
  const reasons: string[] = [];
  if (matched.length) reasons.push(`You have ${matched.length} of ${job.skills.length} skills listed: ${matched.join(', ')}.`);
  if (missing.length) reasons.push(`Skills to build: ${missing.join(', ')}.`);
  reasons.push(langOk ? 'Your language level fits this role.' : `This role asks for ${job.language} language skills.`);
  if (job.needsLicence) reasons.push('This role needs a professional licence. It is a longer-term goal.');
  const fit = score >= 0.66 ? 'Strong match' : score >= 0.33 ? 'Partial match' : 'Early match';
  const nextStep = job.needsLicence
    ? 'Keep working on your licence step in My Plan.'
    : missing.length
      ? `Add a short course or project that shows ${missing[0]}.`
      : 'Ask for a consented introduction when you are ready.';
  return { fit, score: Math.round(score * 100) / 100, matched, missing, reasons, nextStep };
}

/** Candidates for a job. Only opted-in candidates; protected fields are removed before scoring. */
export function rankCandidates(job: Job, candidates: Candidate[]) {
  return candidates
    .filter((c) => c.optedIn)
    .map((c) => ({ candidate: c, result: matchJob(toMatchInput(c), job) }))
    .sort((a, b) => b.result.score - a.result.score);
}
