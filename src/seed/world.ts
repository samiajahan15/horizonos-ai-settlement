import type { CountryId, ServiceArea } from '@/lib/planning/types';

/* All organisations, people, jobs and cases below are fictional. */

export interface Provider {
  id: string;
  name: string;
  kind: 'Settlement agency' | 'Language school' | 'Housing help desk' | 'Legal clinic' | 'Employment centre' | 'Community group' | 'Mentoring network';
  country: CountryId;
  city: string;
  areas: ServiceArea[];
  description: string;
}

export const PROVIDERS: Provider[] = [
  { id: 'pv-01', name: 'Maple Bridge Newcomer Centre', kind: 'Settlement agency', country: 'canada', city: 'Toronto', areas: ['case', 'community', 'benefits'], description: 'Needs assessments, settlement planning and referrals.' },
  { id: 'pv-02', name: 'Lakeshore Language Hub', kind: 'Language school', country: 'canada', city: 'Toronto', areas: ['esl'], description: 'Free and low-cost English classes at many levels.' },
  { id: 'pv-03', name: 'Harbourview Housing Help', kind: 'Housing help desk', country: 'canada', city: 'Toronto', areas: ['housing'], description: 'Help finding rentals and understanding leases.' },
  { id: 'pv-04', name: 'Northstar Legal Clinic', kind: 'Legal clinic', country: 'canada', city: 'Toronto', areas: ['case'], description: 'Fictional licensed lawyers review status questions.' },
  { id: 'pv-05', name: 'Engineers Forward Network', kind: 'Mentoring network', country: 'canada', city: 'Toronto', areas: ['credentials', 'jobs', 'community'], description: 'Mentors for internationally trained engineers.' },
  { id: 'pv-06', name: 'Ottawa Valley Welcome Hub', kind: 'Settlement agency', country: 'canada', city: 'Ottawa', areas: ['case', 'community', 'housing'], description: 'Local settlement help for the Ottawa area.' },
  { id: 'pv-07', name: 'CareerLink Employment Centre', kind: 'Employment centre', country: 'canada', city: 'Hamilton', areas: ['jobs', 'interview'], description: 'Résumé clinics and mock interviews.' },
  { id: 'pv-08', name: 'Red Rose Community Kitchen', kind: 'Community group', country: 'uk', city: 'Manchester', areas: ['community'], description: 'Weekly meals and friendship for new arrivals.' },
  { id: 'pv-09', name: 'Pennine Nurses Welcome Circle', kind: 'Mentoring network', country: 'uk', city: 'Manchester', areas: ['credentials', 'jobs'], description: 'Peer support for overseas-trained nurses.' },
  { id: 'pv-10', name: 'Northern Homes Advice Desk', kind: 'Housing help desk', country: 'uk', city: 'Manchester', areas: ['housing'], description: 'Advice on renting and tenancy questions.' },
  { id: 'pv-11', name: 'Spree Student Welcome Office', kind: 'Community group', country: 'germany', city: 'Berlin', areas: ['community', 'housing'], description: 'Peer buddies and housing tips for students.' },
  { id: 'pv-12', name: 'Kiez Sprachcafé', kind: 'Language school', country: 'germany', city: 'Berlin', areas: ['esl'], description: 'Casual German conversation evenings.' },
];

export interface Professional {
  id: string;
  name: string;
  role: 'attorney' | 'caseworker' | 'recruiter' | 'mentor';
  org: string;
  country: CountryId;
}

export const PROFESSIONALS: Professional[] = [
  { id: 'pr-01', name: 'Amara Okafor', role: 'attorney', org: 'Northstar Legal Clinic', country: 'canada' },
  { id: 'pr-02', name: 'Daniel Ferreira', role: 'caseworker', org: 'Maple Bridge Newcomer Centre', country: 'canada' },
  { id: 'pr-03', name: 'Priya Natarajan', role: 'recruiter', org: 'Fictional Talent Partners', country: 'canada' },
  { id: 'pr-04', name: 'Jonas Becker', role: 'mentor', org: 'Engineers Forward Network', country: 'canada' },
  { id: 'pr-05', name: 'Helen Price', role: 'caseworker', org: 'Northern Homes Advice Desk', country: 'uk' },
  { id: 'pr-06', name: 'Mira Hoffmann', role: 'mentor', org: 'Spree Student Welcome Office', country: 'germany' },
];

export interface Job {
  id: string;
  title: string;
  employer: string;
  city: string;
  country: CountryId;
  skills: string[];
  language: 'intermediate' | 'advanced';
  payRange: [number, number];
  needsLicence: boolean;
  summary: string;
}

export const JOBS: Job[] = [
  { id: 'jb-01', title: 'Engineering Technologist (Civil)', employer: 'Northbank Infrastructure (fictional)', city: 'Toronto', country: 'canada', skills: ['AutoCAD', 'Site inspection', 'Project scheduling'], language: 'intermediate', payRange: [58000, 70000], needsLicence: false, summary: 'Support design and inspection on transit projects.' },
  { id: 'jb-02', title: 'Junior Project Coordinator', employer: 'Lakeview Builders (fictional)', city: 'Toronto', country: 'canada', skills: ['Project scheduling', 'Team leadership', 'MS Project'], language: 'advanced', payRange: [55000, 65000], needsLicence: false, summary: 'Coordinate schedules and site teams.' },
  { id: 'jb-03', title: 'Structural Designer', employer: 'Granite Peak Consulting (fictional)', city: 'Ottawa', country: 'canada', skills: ['Structural analysis', 'AutoCAD', 'Revit'], language: 'intermediate', payRange: [62000, 76000], needsLicence: false, summary: 'Prepare drawings and calculations under a licensed engineer.' },
  { id: 'jb-04', title: 'Professional Engineer (Civil)', employer: 'Riverstone Group (fictional)', city: 'Toronto', country: 'canada', skills: ['Structural analysis', 'Project scheduling', 'Team leadership'], language: 'advanced', payRange: [85000, 105000], needsLicence: true, summary: 'Lead designs. Requires a provincial engineering licence.' },
  { id: 'jb-05', title: 'Construction Site Inspector', employer: 'Hamilton Works (fictional)', city: 'Hamilton', country: 'canada', skills: ['Site inspection', 'Safety codes'], language: 'intermediate', payRange: [52000, 62000], needsLicence: false, summary: 'Inspect work against plans and safety codes.' },
  { id: 'jb-06', title: 'CAD Drafter', employer: 'Bluewater Design (fictional)', city: 'London', country: 'canada', skills: ['AutoCAD', 'Revit'], language: 'intermediate', payRange: [48000, 58000], needsLicence: false, summary: 'Draft plans for small building projects.' },
  { id: 'jb-07', title: 'Customer Service Associate', employer: 'Corner Market (fictional)', city: 'Toronto', country: 'canada', skills: ['Customer service', 'Team work'], language: 'intermediate', payRange: [34000, 38000], needsLicence: false, summary: 'Entry-level role while you build Canadian experience.' },
  { id: 'jb-08', title: 'Healthcare Assistant', employer: 'Moorside Care (fictional)', city: 'Manchester', country: 'uk', skills: ['Patient care', 'Electronic health records'], language: 'intermediate', payRange: [22000, 25000], needsLicence: false, summary: 'Support nurses on a busy ward.' },
  { id: 'jb-09', title: 'Staff Nurse', employer: 'Irwell Hospital (fictional)', city: 'Manchester', country: 'uk', skills: ['Patient care', 'Medication administration', 'Triage'], language: 'advanced', payRange: [29000, 36000], needsLicence: true, summary: 'Requires UK nursing registration.' },
  { id: 'jb-10', title: 'Research Assistant (Data)', employer: 'Spree Analytics Lab (fictional)', city: 'Berlin', country: 'germany', skills: ['Python', 'Data analysis'], language: 'intermediate', payRange: [13, 16], needsLicence: false, summary: 'Part-time student role. Pay shown per hour, illustrative.' },
  { id: 'jb-11', title: 'Student Tutor (Maths)', employer: 'Kreuzberg Learning (fictional)', city: 'Berlin', country: 'germany', skills: ['Teaching', 'Research writing'], language: 'intermediate', payRange: [12, 15], needsLicence: false, summary: 'Part-time tutoring. Pay per hour, illustrative.' },
  { id: 'jb-12', title: 'Estimating Assistant', employer: 'Trillium Contractors (fictional)', city: 'Toronto', country: 'canada', skills: ['Project scheduling', 'Excel', 'Cost estimating'], language: 'intermediate', payRange: [50000, 60000], needsLicence: false, summary: 'Help estimate costs for building bids.' },
];

/** Opted-in fictional candidates. Protected fields exist only to prove matching ignores them. */
export interface Candidate {
  id: string;
  alias: string;
  occupation: string;
  skills: string[];
  languageLevel: 'beginner' | 'intermediate' | 'advanced';
  yearsExperience: number;
  country: CountryId;
  optedIn: boolean;
  protected: { name: string; age: number; gender: string; nationality: string; religion: string; photo: string };
}

export const CANDIDATES: Candidate[] = [
  { id: 'cd-01', alias: 'Candidate A', occupation: 'Civil engineer', skills: ['AutoCAD', 'Structural analysis', 'Project scheduling', 'Site inspection', 'Team leadership'], languageLevel: 'intermediate', yearsExperience: 7, country: 'canada', optedIn: true, protected: { name: 'Nadia Rahman', age: 31, gender: 'female', nationality: 'Bangladeshi', religion: 'not stated', photo: 'none' } },
  { id: 'cd-02', alias: 'Candidate B', occupation: 'Architectural technologist', skills: ['AutoCAD', 'Revit', 'Site inspection'], languageLevel: 'advanced', yearsExperience: 4, country: 'canada', optedIn: true, protected: { name: 'Fictional B', age: 28, gender: 'male', nationality: 'Filipino', religion: 'not stated', photo: 'none' } },
  { id: 'cd-03', alias: 'Candidate C', occupation: 'Project coordinator', skills: ['Project scheduling', 'MS Project', 'Excel'], languageLevel: 'advanced', yearsExperience: 5, country: 'canada', optedIn: true, protected: { name: 'Fictional C', age: 40, gender: 'female', nationality: 'Nigerian', religion: 'not stated', photo: 'none' } },
  { id: 'cd-04', alias: 'Candidate D', occupation: 'Structural engineer', skills: ['Structural analysis', 'Revit', 'Team leadership'], languageLevel: 'intermediate', yearsExperience: 10, country: 'canada', optedIn: true, protected: { name: 'Fictional D', age: 45, gender: 'male', nationality: 'Iranian', religion: 'not stated', photo: 'none' } },
  { id: 'cd-05', alias: 'Candidate E', occupation: 'Site supervisor', skills: ['Site inspection', 'Safety codes', 'Team leadership'], languageLevel: 'intermediate', yearsExperience: 12, country: 'canada', optedIn: true, protected: { name: 'Fictional E', age: 50, gender: 'male', nationality: 'Mexican', religion: 'not stated', photo: 'none' } },
  { id: 'cd-06', alias: 'Candidate F', occupation: 'CAD drafter', skills: ['AutoCAD', 'Revit'], languageLevel: 'beginner', yearsExperience: 3, country: 'canada', optedIn: true, protected: { name: 'Fictional F', age: 24, gender: 'female', nationality: 'Ukrainian', religion: 'not stated', photo: 'none' } },
  { id: 'cd-07', alias: 'Candidate G', occupation: 'Cost estimator', skills: ['Cost estimating', 'Excel', 'Project scheduling'], languageLevel: 'advanced', yearsExperience: 6, country: 'canada', optedIn: true, protected: { name: 'Fictional G', age: 35, gender: 'non-binary', nationality: 'Indian', religion: 'not stated', photo: 'none' } },
  { id: 'cd-08', alias: 'Candidate H', occupation: 'Registered nurse', skills: ['Patient care', 'Medication administration', 'Triage', 'Electronic health records'], languageLevel: 'intermediate', yearsExperience: 8, country: 'uk', optedIn: true, protected: { name: 'Carlos Mendes', age: 34, gender: 'male', nationality: 'Brazilian', religion: 'not stated', photo: 'none' } },
  { id: 'cd-09', alias: 'Candidate I', occupation: 'Data analyst', skills: ['Python', 'Data analysis', 'SQL'], languageLevel: 'intermediate', yearsExperience: 2, country: 'germany', optedIn: true, protected: { name: 'Li Wei', age: 23, gender: 'female', nationality: 'Chinese', religion: 'not stated', photo: 'none' } },
  { id: 'cd-10', alias: 'Candidate J', occupation: 'Civil engineer', skills: ['AutoCAD', 'Project scheduling'], languageLevel: 'advanced', yearsExperience: 2, country: 'canada', optedIn: false, protected: { name: 'Fictional J', age: 26, gender: 'female', nationality: 'Egyptian', religion: 'not stated', photo: 'none' } },
];

export type ReferralStatus = 'draft' | 'consent_required' | 'submitted' | 'accepted' | 'scheduled' | 'in_progress' | 'completed' | 'follow_up';

export const REFERRAL_FLOW: ReferralStatus[] = ['draft', 'consent_required', 'submitted', 'accepted', 'scheduled', 'in_progress', 'completed', 'follow_up'];
export const REFERRAL_LABEL: Record<ReferralStatus, string> = {
  draft: 'Draft',
  consent_required: 'Consent required',
  submitted: 'Submitted',
  accepted: 'Accepted',
  scheduled: 'Scheduled',
  in_progress: 'In progress',
  completed: 'Completed',
  follow_up: 'Follow-up',
};

export interface Referral {
  id: string;
  client: string;
  providerId: string;
  area: ServiceArea;
  purpose: string;
  fields: string[];
  status: ReferralStatus;
  consentId: string | null;
  appointment: string | null;
  outcome: string | null;
  createdAt: string;
  history: { status: ReferralStatus; at: string; by: string }[];
  /** True for background seed rows; false for those created in this browser. */
  seeded: boolean;
  country?: CountryId;
}

const day = (n: number) => new Date(Date.UTC(2026, 10, 1 + n, 15)).toISOString();

function seedReferral(i: number, client: string, providerId: string, area: ServiceArea, purpose: string, status: ReferralStatus): Referral {
  const idx = REFERRAL_FLOW.indexOf(status);
  return {
    id: `rf-seed-${String(i).padStart(2, '0')}`,
    client,
    providerId,
    area,
    purpose,
    fields: ['Destination city', 'Service needed', 'Language level'],
    status,
    consentId: idx >= 2 ? `cs-seed-${i}` : null,
    appointment: idx >= 4 ? day(i + 20) : null,
    outcome: idx >= 6 ? 'Client attended and received next steps.' : null,
    createdAt: day(i),
    history: REFERRAL_FLOW.slice(0, idx + 1).map((s, k) => ({ status: s, at: day(i + k), by: k < 2 ? 'Client' : 'Provider' })),
    seeded: true,
  };
}

export const SEED_REFERRALS: Referral[] = [
  seedReferral(1, 'Client K-102', 'pv-01', 'community', 'Needs assessment', 'submitted'),
  seedReferral(2, 'Client K-117', 'pv-02', 'esl', 'Language class placement', 'accepted'),
  seedReferral(3, 'Client K-121', 'pv-03', 'housing', 'Help finding a rental', 'scheduled'),
  seedReferral(4, 'Client K-133', 'pv-05', 'credentials', 'Engineering mentor', 'in_progress'),
  seedReferral(5, 'Client K-140', 'pv-07', 'interview', 'Mock interview', 'completed'),
  seedReferral(6, 'Client K-151', 'pv-01', 'benefits', 'Questions about family supports', 'follow_up'),
  seedReferral(7, 'Client K-163', 'pv-06', 'case', 'Settlement plan', 'submitted'),
  seedReferral(8, 'Client K-170', 'pv-02', 'esl', 'Evening English class', 'scheduled'),
  seedReferral(9, 'Client U-201', 'pv-09', 'credentials', 'Nursing peer support', 'accepted'),
  seedReferral(10, 'Client U-214', 'pv-10', 'housing', 'Tenancy question', 'completed'),
  seedReferral(11, 'Client G-301', 'pv-11', 'community', 'Student buddy', 'in_progress'),
  seedReferral(12, 'Client G-312', 'pv-12', 'esl', 'German conversation group', 'consent_required'),
];

export const SEED_CONSENTS = SEED_REFERRALS.flatMap((referral, index) => {
  if (!referral.consentId) return [];
  const provider = PROVIDERS.find((entry) => entry.id === referral.providerId);
  if (!provider) return [];
  const expired = index === 2;
  const withdrawn = index === 3;
  return [{
    id: referral.consentId,
    recipient: provider.name,
    recipientId: provider.id,
    purpose: referral.purpose,
    fields: referral.fields,
    durationDays: expired ? 1 : 30,
    grantedAt: expired ? '2020-01-01T00:00:00.000Z' : new Date().toISOString(),
    withdrawnAt: withdrawn ? new Date().toISOString() : null,
    referralId: referral.id,
    introId: null,
  }];
});

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  synthetic: boolean;
}

const AUDIT_ACTIONS: [string, string, string][] = [
  ['Client', 'task.completed', 'Completed a plan step'],
  ['System', 'plan.version_saved', 'Saved a new plan version'],
  ['Client', 'consent.granted', 'Granted consent to share selected fields'],
  ['Provider', 'referral.accepted', 'Accepted a referral'],
  ['Orchestrator', 'agent.run', 'Agent answered a question (simulated)'],
  ['Attorney', 'review.approved', 'Approved an answer in the review queue'],
  ['Client', 'data.exported', 'Exported their data'],
  ['Admin', 'kb.marked_stale', 'Marked a knowledge source for re-check'],
  ['System', 'eval.run', 'Ran the evaluation suite'],
  ['Client', 'consent.withdrawn', 'Withdrew a consent'],
];

/** 150 deterministic synthetic audit events. */
export const SEED_AUDIT: AuditEvent[] = Array.from({ length: 150 }, (_, i) => {
  const [actor, action, detail] = AUDIT_ACTIONS[(i * 7) % AUDIT_ACTIONS.length];
  const at = new Date(Date.UTC(2026, 10, 1) + i * 4.3 * 3_600_000).toISOString();
  return { id: `ae-seed-${i + 1}`, at, actor, action, detail, synthetic: true };
}).reverse();
