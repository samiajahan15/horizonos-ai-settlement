export const SERVICE_AREAS = [
  'case',
  'jobs',
  'credentials',
  'esl',
  'housing',
  'benefits',
  'translation',
  'interview',
  'community',
] as const;
export type ServiceArea = (typeof SERVICE_AREAS)[number];

export const STAGES = ['before', 'after', 'long_term'] as const;
export type Stage = (typeof STAGES)[number];

export type TaskStatus = 'locked' | 'available' | 'in_progress' | 'completed' | 'needs_review' | 'archived';
export type Priority = 'high' | 'medium' | 'low';
export type CountryId = 'canada' | 'uk' | 'germany';

export interface Task {
  id: string;
  title: string;
  description: string;
  why: string;
  category: ServiceArea;
  jurisdiction: string;
  stage: Stage;
  priority: Priority;
  status: TaskStatus;
  prerequisites: string[];
  effort_days: number;
  deadline: string | null;
  source_ids: string[];
  stakeholder: string;
  requires_review: boolean;
  /** AI-proposed tasks stay suggested until a person accepts them. */
  suggested?: boolean;
  /** Plain-language reason this task is in the plan (rule that selected it). */
  rule?: string;
}

export interface Profile {
  persona: string;
  country: CountryId;
  city: string;
  /** City the plan was first made for; differs from city after a move. */
  arrivalCity?: string;
  stage: Stage;
  education: string;
  occupation: string;
  regulated: boolean;
  localExperience: boolean;
  languageLevel: 'beginner' | 'intermediate' | 'advanced';
  budget: 'low' | 'medium' | 'high';
  household: 'single' | 'family';
  skills: string[];
  goals: string[];
  hasJobOffer: boolean;
}

export interface TaskTemplate extends Omit<Task, 'status' | 'jurisdiction' | 'deadline'> {
  /** Days from plan creation to an illustrative deadline. */
  deadline_days?: number;
  /** Return true if this template applies to the profile. */
  when?: (p: Profile) => boolean;
}

export interface CountryModule {
  id: CountryId;
  name: string;
  region: string;
  jurisdiction: string;
  currency: 'CAD' | 'GBP' | 'EUR';
  languages: string[];
  depth: 'detailed' | 'light';
  sourceIds: string[];
  templates: TaskTemplate[];
  resources: { title: string; sourceId: string }[];
  coverageLimits: string[];
  cities: string[];
  /** Country-specific priority rules applied when life changes. */
  impactRules: ImpactRule[];
}

export type LifeChangeKind = 'budget_drop' | 'job_offer' | 'new_city' | 'family_joins';

export interface ImpactRule {
  change: LifeChangeKind;
  taskIds: string[];
  direction: 'up' | 'down';
  reason: string;
}

export interface RoadmapVersion {
  id: string;
  number: number;
  createdAt: string;
  reason: string;
  tasks: Task[];
}

export type ChangeKind = 'added' | 'moved_up' | 'moved_down' | 'archived' | 'restored';

export interface PlanChange {
  taskId: string;
  title: string;
  kind: ChangeKind;
  reason: string;
}

export interface PlanDiff {
  changes: PlanChange[];
  newlyUnlocked: string[];
  newlyBlocked: string[];
}
