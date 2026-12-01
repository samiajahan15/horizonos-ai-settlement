/** Deterministic STAR feedback (Situation, Task, Action, Result). Works without AI. */
export interface StarFeedback {
  parts: { key: 'S' | 'T' | 'A' | 'R'; label: string; found: boolean; tip: string }[];
  score: number;
  words: number;
  tips: string[];
}

const CUES = {
  S: /\b(when|while|at my (last|previous)|in \d{4}|during|our (team|project|company)|situation|we were)\b/i,
  T: /\b(my (task|job|role|goal|responsibility)|i (needed|had) to|i was (asked|responsible)|the goal was)\b/i,
  A: /\b(i (created|built|led|organi[sz]ed|designed|checked|inspected|spoke|planned|decided|changed|trained|wrote|used|set up|made))\b/i,
  R: /\b(result|as a result|so that|saved|reduced|increased|improved|finished|on time|under budget|\d+\s?%|learned)\b/i,
};

export function starFeedback(answer: string): StarFeedback {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const parts = (
    [
      ['S', 'Situation', 'Start with where and when it happened.'],
      ['T', 'Task', 'Say what you had to do — your goal or responsibility.'],
      ['A', 'Action', 'Use “I” and strong verbs: what did you do, step by step?'],
      ['R', 'Result', 'End with the outcome. Numbers help, like time or money saved.'],
    ] as const
  ).map(([key, label, tip]) => ({ key, label, found: CUES[key].test(answer), tip }));
  const tips: string[] = [];
  if (words < 60) tips.push('Your answer is short. Aim for about 120–200 words (about two minutes).');
  if (words > 260) tips.push('Your answer is long. Try to keep it near two minutes.');
  if (/\bwe\b/i.test(answer) && !/\bI\b/.test(answer)) tips.push('Say “I” more. Employers want to know what you did.');
  for (const p of parts) if (!p.found) tips.push(p.tip);
  if (!tips.length) tips.push('Strong answer. Practise saying it out loud.');
  const score = parts.filter((p) => p.found).length * 20 + (words >= 60 && words <= 260 ? 20 : 0);
  return { parts, score, words, tips };
}

export const SAMPLE_STAR =
  'In 2023, our team was building a bridge on a tight schedule. My task was to check the site every week and find problems early. I created a simple checklist, I inspected each section with the foreman, and I set up a shared schedule so everyone saw delays. As a result, we finished the inspection phase on time and reduced rework by about 15%. I learned that clear checklists help a team stay on track.';

export function interviewQuestions(occupation: string): string[] {
  const generic = [
    'Tell me about a time you solved a difficult problem at work.',
    'Describe a time you worked with someone who was hard to work with.',
    'Tell me about a time you had to learn something new quickly.',
  ];
  if (/engineer/i.test(occupation)) return ['Tell me about a project where you found a safety or quality problem.', ...generic];
  if (/nurse/i.test(occupation)) return ['Tell me about a time you cared for a patient in a stressful situation.', ...generic];
  if (/student/i.test(occupation)) return ['Tell me about a team project at university and your role in it.', ...generic];
  return generic;
}
