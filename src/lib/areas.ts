import {
  Briefcase,
  FolderKanban,
  GraduationCap,
  HandHeart,
  Home,
  Languages,
  MessagesSquare,
  BookOpen,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { ServiceArea, Stage, TaskStatus } from './planning/types';

export interface AreaMeta {
  id: ServiceArea;
  label: string;
  short: string;
  icon: LucideIcon;
  /** Tailwind classes — fixed per area and used everywhere. */
  text: string;
  bg: string;
  ring: string;
  hex: string;
  route: string;
  blurb: string;
}

export const AREAS: Record<ServiceArea, AreaMeta> = {
  case: { id: 'case', label: 'Case management', short: 'Case', icon: FolderKanban, text: 'text-indigo-700', bg: 'bg-indigo-50', ring: 'ring-indigo-200', hex: '#4f46e5', route: '/app/case', blurb: 'Timeline, checklist and deadlines' },
  jobs: { id: 'jobs', label: 'Job placement', short: 'Jobs', icon: Briefcase, text: 'text-sky-700', bg: 'bg-sky-50', ring: 'ring-sky-200', hex: '#0284c7', route: '/app/career?tab=jobs', blurb: 'Matched jobs with clear reasons' },
  credentials: { id: 'credentials', label: 'Credential evaluation', short: 'Credentials', icon: GraduationCap, text: 'text-violet-700', bg: 'bg-violet-50', ring: 'ring-violet-200', hex: '#7c3aed', route: '/app/career?tab=credentials', blurb: 'Organise papers, see gaps' },
  esl: { id: 'esl', label: 'English learning (ESL)', short: 'Language', icon: BookOpen, text: 'text-amber-700', bg: 'bg-amber-50', ring: 'ring-amber-200', hex: '#d97706', route: '/app/language', blurb: 'A plan for your level' },
  housing: { id: 'housing', label: 'Housing', short: 'Housing', icon: Home, text: 'text-teal-700', bg: 'bg-teal-50', ring: 'ring-teal-200', hex: '#0d9488', route: '/app/housing-benefits?tab=housing', blurb: 'Checklist and rent calculator' },
  benefits: { id: 'benefits', label: 'Benefits', short: 'Benefits', icon: HandHeart, text: 'text-rose-700', bg: 'bg-rose-50', ring: 'ring-rose-200', hex: '#e11d48', route: '/app/housing-benefits?tab=benefits', blurb: 'What to look into and ask' },
  translation: { id: 'translation', label: 'Document translation', short: 'Translation', icon: Languages, text: 'text-cyan-700', bg: 'bg-cyan-50', ring: 'ring-cyan-200', hex: '#0891b2', route: '/app/documents', blurb: 'Unofficial side-by-side help' },
  interview: { id: 'interview', label: 'Interview prep', short: 'Interview', icon: MessagesSquare, text: 'text-fuchsia-700', bg: 'bg-fuchsia-50', ring: 'ring-fuchsia-200', hex: '#c026d3', route: '/app/career?tab=interview', blurb: 'Practise with the STAR method' },
  community: { id: 'community', label: 'Community support', short: 'Community', icon: Users, text: 'text-emerald-700', bg: 'bg-emerald-50', ring: 'ring-emerald-200', hex: '#059669', route: '/app/community', blurb: 'Groups, mentors and referrals' },
};

export const STAGE_LABEL: Record<Stage, string> = {
  before: 'Before Arrival',
  after: 'After Arrival',
  long_term: 'Long-Term Success',
};

export const STATUS_META: Record<TaskStatus, { label: string; dot: string; chip: string; hex: string }> = {
  completed: { label: 'Done', dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-800 ring-emerald-200', hex: '#10b981' },
  available: { label: 'Ready', dot: 'bg-blue-500', chip: 'bg-blue-50 text-blue-800 ring-blue-200', hex: '#3b82f6' },
  in_progress: { label: 'In progress', dot: 'bg-blue-700', chip: 'bg-blue-100 text-blue-900 ring-blue-300', hex: '#1d4ed8' },
  locked: { label: 'Locked', dot: 'bg-slate-400', chip: 'bg-slate-100 text-slate-700 ring-slate-200', hex: '#94a3b8' },
  needs_review: { label: 'Needs review', dot: 'bg-amber-500', chip: 'bg-amber-50 text-amber-800 ring-amber-200', hex: '#f59e0b' },
  archived: { label: 'Not needed now', dot: 'bg-slate-300', chip: 'bg-slate-50 text-slate-500 ring-slate-200', hex: '#cbd5e1' },
};

export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
