import type { CountryModule, Profile, Task } from './types';
import { deriveStatuses, recalcPriorities, validatePlan } from './graph';

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000).toISOString().slice(0, 10);

/**
 * Select templates for a profile using the country module's own rules,
 * then derive statuses and validate the graph (throws on a loop).
 */
export function generateRoadmap(profile: Profile, country: CountryModule, now = new Date()): Task[] {
  if (profile.country !== country.id) {
    throw new Error(`Profile is for ${profile.country}, but the ${country.name} module was used. Rules are never shared between countries.`);
  }
  const picked = country.templates.filter((tpl) => !tpl.when || tpl.when(profile));
  const ids = new Set(picked.map((p) => p.id));
  const tasks: Task[] = picked.map(({ when: _when, deadline_days, ...tpl }) => ({
    ...tpl,
    prerequisites: tpl.prerequisites.filter((p) => ids.has(p)),
    jurisdiction: country.jurisdiction,
    deadline: deadline_days ? addDays(now, deadline_days) : null,
    status: 'locked',
  }));
  validatePlan(tasks);
  return recalcPriorities(deriveStatuses(tasks), now);
}

/** Plain-language list of which profile rules shaped the plan ("Why this?"). */
export function explainRules(profile: Profile): string[] {
  const out: string[] = [];
  if (profile.regulated) out.push(`Your job (${profile.occupation}) is regulated, so a credential branch is included.`);
  if (!profile.localExperience) out.push('You have no local work experience yet, so bridging and mentoring steps are included.');
  if (profile.budget === 'low') out.push('Your budget is low, so free classes and affordable-housing help come first.');
  if (profile.languageLevel !== 'advanced') out.push(`Your language level is ${profile.languageLevel}, so language practice is included.`);
  if (profile.household === 'family') out.push('Your family is with you, so school and family steps are included.');
  if (profile.hasJobOffer) out.push('You have a job offer, so job-search steps are replaced by onboarding.');
  return out;
}
