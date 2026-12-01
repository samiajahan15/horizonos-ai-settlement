import type { Profile } from '@/lib/planning/types';

export interface Persona {
  id: string;
  /** Fictional display name used only in the demo. */
  name: string;
  tagline: string;
  profile: Profile;
}

export const PERSONAS: Persona[] = [
  {
    id: 'nadia',
    name: 'Nadia Rahman',
    tagline: 'Civil engineer moving to Toronto, Canada',
    profile: {
      persona: 'nadia',
      country: 'canada',
      city: 'Toronto',
      stage: 'before',
      education: "Bachelor's degree in civil engineering",
      occupation: 'Civil engineer',
      regulated: true,
      localExperience: false,
      languageLevel: 'intermediate',
      budget: 'medium',
      household: 'single',
      skills: ['AutoCAD', 'Structural analysis', 'Project scheduling', 'Site inspection', 'Team leadership'],
      goals: ['Work as an engineer', 'Find stable housing', 'Improve workplace English'],
      hasJobOffer: false,
    },
  },
  {
    id: 'carlos',
    name: 'Carlos Mendes',
    tagline: 'Registered nurse moving to Manchester, UK',
    profile: {
      persona: 'carlos',
      country: 'uk',
      city: 'Manchester',
      stage: 'before',
      education: "Bachelor's degree in nursing",
      occupation: 'Registered nurse',
      regulated: true,
      localExperience: false,
      languageLevel: 'intermediate',
      budget: 'medium',
      household: 'family',
      skills: ['Patient care', 'Medication administration', 'Triage', 'Electronic health records'],
      goals: ['Register to practise nursing', 'Find a family home'],
      hasJobOffer: false,
    },
  },
  {
    id: 'liwei',
    name: 'Li Wei',
    tagline: 'Master’s student moving to Berlin, Germany',
    profile: {
      persona: 'liwei',
      country: 'germany',
      city: 'Berlin',
      stage: 'before',
      education: "Bachelor's degree in computer science",
      occupation: 'Student',
      regulated: false,
      localExperience: false,
      languageLevel: 'beginner',
      budget: 'low',
      household: 'single',
      skills: ['Python', 'Data analysis', 'Research writing'],
      goals: ['Start my master’s', 'Learn German', 'Find a part-time job'],
      hasJobOffer: false,
    },
  },
];

export const getPersona = (id: string) => PERSONAS.find((p) => p.id === id) ?? PERSONAS[0];
