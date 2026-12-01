import type { CountryModule, TaskTemplate } from '@/lib/planning/types';

type T = TaskTemplate;
const t = (x: Omit<T, 'priority' | 'source_ids' | 'stakeholder' | 'requires_review'> & Partial<T>): T => ({
  priority: 'medium',
  source_ids: [],
  stakeholder: 'You',
  requires_review: false,
  ...x,
});

/** United Kingdom — light module, 10 templates. Separate rules; nothing reused from Canada. */
export const UK_TEMPLATES: T[] = [
  t({ id: 'uk-research', title: 'Read official UK visa guidance', category: 'case', stage: 'before', prerequisites: [], effort_days: 2, priority: 'high',
    description: 'Read the GOV.UK pages for your visa type and note the conditions.', why: 'Your visa conditions shape what you can do in the UK.', source_ids: ['kb-uk-01'] }),
  t({ id: 'uk-docs', title: 'Organise your documents', category: 'case', stage: 'before', prerequisites: ['uk-research'], effort_days: 3, priority: 'high',
    description: 'Keep identity, visa and qualification documents together.', why: 'Employers and landlords will ask to see them.', source_ids: ['kb-uk-01'] }),
  t({ id: 'uk-register', title: 'Check if your profession needs UK registration', category: 'credentials', stage: 'before', prerequisites: ['uk-research'], effort_days: 3, priority: 'high', when: (p) => p.regulated,
    rule: 'Your profession is regulated in the UK, so a registration step was added.',
    description: 'Find the UK regulator for your profession and read its process for overseas applicants.', why: 'Some professions need registration before you can practise.', source_ids: ['kb-uk-03'], stakeholder: 'Professional regulator' }),
  t({ id: 'uk-english', title: 'Plan your English practice', category: 'esl', stage: 'before', prerequisites: [], effort_days: 2, when: (p) => p.languageLevel !== 'advanced',
    description: 'Practise workplace English for your field.', why: 'Clear communication matters at work and in daily life.', source_ids: ['kb-uk-02'] }),
  t({ id: 'uk-budget', title: 'Make a first-months budget', category: 'housing', stage: 'before', prerequisites: [], effort_days: 1,
    description: 'List likely costs in GBP. Figures in this demo are illustrative.', why: 'Your budget sets your housing options.', source_ids: ['kb-uk-05'] }),
  t({ id: 'uk-housing', title: 'Find somewhere to rent', category: 'housing', stage: 'after', prerequisites: ['uk-budget', 'uk-docs'], effort_days: 10, priority: 'high',
    description: 'Search for a rental and prepare for right-to-rent checks.', why: 'A stable address is needed for work and services.', source_ids: ['kb-uk-05'] }),
  t({ id: 'uk-public-funds', title: 'Check your visa’s rules on public funds', category: 'benefits', stage: 'after', prerequisites: ['uk-docs'], effort_days: 1, requires_review: true,
    description: 'Read the official guidance before applying for any benefit.', why: 'Claiming the wrong support can affect your status.', source_ids: ['kb-uk-04'], stakeholder: 'Immigration adviser' }),
  t({ id: 'uk-right-to-work', title: 'Prepare to prove your right to work', category: 'jobs', stage: 'after', prerequisites: ['uk-docs'], effort_days: 1,
    description: 'Learn how employers check your right to work.', why: 'Employers must check before you start.', source_ids: ['kb-uk-02'] }),
  t({ id: 'uk-jobs', title: 'Apply for roles in your field', category: 'jobs', stage: 'after', prerequisites: ['uk-right-to-work'], effort_days: 14, when: (p) => !p.hasJobOffer,
    description: 'Apply to roles that match your skills and registration status.', why: 'Work in your field builds UK experience.', source_ids: ['kb-uk-02'] }),
  t({ id: 'uk-community', title: 'Connect with a local community group', category: 'community', stage: 'long_term', prerequisites: ['uk-housing'], effort_days: 2,
    description: 'Find a fictional community group or mentor in this demo.', why: 'Local connections help you settle and find work.', source_ids: ['kb-uk-01'], stakeholder: 'Community group' }),
];

/** Germany — light module, 10 templates. */
export const GERMANY_TEMPLATES: T[] = [
  t({ id: 'de-research', title: 'Read the official Make it in Germany guidance', category: 'case', stage: 'before', prerequisites: [], effort_days: 2, priority: 'high',
    description: 'Read the official portal for your reason for moving (work, study or training).', why: 'It explains the official steps in plain language.', source_ids: ['kb-de-01'] }),
  t({ id: 'de-docs', title: 'Organise your documents', category: 'case', stage: 'before', prerequisites: ['de-research'], effort_days: 3, priority: 'high',
    description: 'Collect identity, admission and education documents.', why: 'Offices and universities will ask for them.', source_ids: ['kb-de-01'] }),
  t({ id: 'de-german', title: 'Start learning German', category: 'esl', stage: 'before', prerequisites: [], effort_days: 20,
    description: 'Begin a beginner course and practise daily phrases.', why: 'German helps with daily life, even if your studies are in English.', source_ids: ['kb-de-03'] }),
  t({ id: 'de-recognition', title: 'Learn how qualification recognition works', category: 'credentials', stage: 'before', prerequisites: ['de-research'], effort_days: 3, when: (p) => p.regulated || /degree|bachelor|master/i.test(p.education),
    rule: 'You have a qualification that may need comparing with German standards.',
    description: 'Find out which body compares your qualification with German ones.', why: 'Recognition can matter for work and further study.', source_ids: ['kb-de-02'] }),
  t({ id: 'de-budget', title: 'Make a first-months budget', category: 'housing', stage: 'before', prerequisites: [], effort_days: 1,
    description: 'List likely costs in EUR. Figures in this demo are illustrative.', why: 'Your budget decides your housing options.', source_ids: ['kb-de-04'] }),
  t({ id: 'de-housing', title: 'Find a room or flat', category: 'housing', stage: 'after', prerequisites: ['de-budget', 'de-docs'], effort_days: 14, priority: 'high',
    description: 'Search student housing and shared flats.', why: 'You usually need an address to register.', source_ids: ['kb-de-04'] }),
  t({ id: 'de-register', title: 'Register your address', category: 'case', stage: 'after', prerequisites: ['de-housing'], effort_days: 1, priority: 'high',
    description: 'Register your new address at the local office.', why: 'Many other steps, like a bank account, need it.', source_ids: ['kb-de-04'] }),
  t({ id: 'de-insurance', title: 'Arrange health insurance', category: 'benefits', stage: 'after', prerequisites: ['de-docs'], effort_days: 2, priority: 'high',
    description: 'Compare health insurance options for your situation.', why: 'Health insurance is generally required in Germany.', source_ids: ['kb-de-04'] }),
  t({ id: 'de-bank', title: 'Open a bank account', category: 'case', stage: 'after', prerequisites: ['de-register'], effort_days: 1,
    description: 'Open an account for rent and payments.', why: 'Rent and wages are paid by bank transfer.', source_ids: ['kb-de-04'] }),
  t({ id: 'de-student-work', title: 'Learn the rules for working while studying', category: 'jobs', stage: 'long_term', prerequisites: ['de-register'], effort_days: 2,
    description: 'Read official information about student jobs and working after graduation.', why: 'Working within the rules protects your status.', source_ids: ['kb-de-05'], requires_review: true, stakeholder: 'Student advisor' }),
];

export const UK: CountryModule = {
  id: 'uk',
  name: 'United Kingdom',
  region: 'England',
  jurisdiction: 'United Kingdom',
  currency: 'GBP',
  languages: ['English'],
  depth: 'light',
  sourceIds: ['kb-uk-01', 'kb-uk-02', 'kb-uk-03'],
  templates: UK_TEMPLATES,
  resources: [{ title: 'GOV.UK: Visas and immigration', sourceId: 'kb-uk-01' }],
  coverageLimits: ['Light coverage: core first steps only.', 'Scotland, Wales and Northern Ireland may differ and are not covered.', 'No fees or thresholds are shown.'],
  cities: ['Manchester', 'Birmingham', 'Leeds', 'London'],
  impactRules: [
    { change: 'budget_drop', taskIds: ['uk-public-funds'], direction: 'up', reason: 'Check your visa rules before seeking any support.' },
    { change: 'budget_drop', taskIds: ['uk-community'], direction: 'up', reason: 'Community groups often offer free help.' },
    { change: 'job_offer', taskIds: ['uk-right-to-work'], direction: 'up', reason: 'Your employer must check this before you start.' },
    { change: 'new_city', taskIds: ['uk-housing'], direction: 'up', reason: 'You need a home in your new city.' },
    { change: 'family_joins', taskIds: ['uk-housing', 'uk-public-funds'], direction: 'up', reason: 'A bigger household changes housing and support needs.' },
  ],
};

export const GERMANY: CountryModule = {
  id: 'germany',
  name: 'Germany',
  region: 'Germany',
  jurisdiction: 'Germany',
  currency: 'EUR',
  languages: ['German'],
  depth: 'light',
  sourceIds: ['kb-de-01', 'kb-de-04', 'kb-de-05'],
  templates: GERMANY_TEMPLATES,
  resources: [{ title: 'Make it in Germany: official portal for skilled workers', sourceId: 'kb-de-01' }],
  coverageLimits: ['Light coverage: core first steps only.', 'Rules vary by federal state and are not covered in detail.', 'No fees or thresholds are shown.'],
  cities: ['Berlin', 'Munich', 'Leipzig', 'Cologne'],
  impactRules: [
    { change: 'budget_drop', taskIds: ['de-student-work'], direction: 'up', reason: 'Knowing the work rules helps you earn safely.' },
    { change: 'budget_drop', taskIds: ['de-housing'], direction: 'up', reason: 'Cheaper shared housing protects your budget.' },
    { change: 'job_offer', taskIds: ['de-bank', 'de-register'], direction: 'up', reason: 'You need these before your first pay.' },
    { change: 'new_city', taskIds: ['de-housing', 'de-register'], direction: 'up', reason: 'You must find a home and register again in your new city.' },
    { change: 'family_joins', taskIds: ['de-housing', 'de-insurance'], direction: 'up', reason: 'Your family needs space and health insurance.' },
  ],
};
