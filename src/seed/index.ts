import {
  areas,
  derive,
  type Country,
  type Profile,
  type Task,
} from "../lib/planning";
type Module = {
  name: string;
  region: string;
  languages: string[];
  refs: string[];
  coverage: string;
};
export const countries: Record<Country, Module> = {
  CA: {
    name: "Canada",
    region: "Ontario",
    languages: ["English", "French"],
    refs: [
      "https://www.canada.ca/en/services/immigration-citizenship.html",
      "https://www.ontario.ca/",
      "https://www.jobbank.gc.ca/",
    ],
    coverage: "Ontario settlement planning",
  },
  GB: {
    name: "United Kingdom",
    region: "UK",
    languages: ["English"],
    refs: [
      "https://www.gov.uk/browse/visas-immigration",
      "https://www.gov.uk/find-an-immigration-adviser",
    ],
    coverage: "General UK planning",
  },
  DE: {
    name: "Germany",
    region: "Germany",
    languages: ["German"],
    refs: ["https://www.make-it-in-germany.com/en/"],
    coverage: "General German planning",
  },
  Other: {
    name: "Other destination",
    region: "General",
    languages: [],
    refs: [],
    coverage: "General guidance only",
  },
};
export const sources = Object.entries(countries).flatMap(([country, c]) =>
  c.refs.length === 0
    ? []
    : Array.from({ length: country === "CA" ? 16 : 7 }, (_, i) => ({
        id: country + "-" + i,
        country,
        title: c.name + " · " + areas[i % 9],
        topic: areas[i % 9],
        url: c.refs[i % c.refs.length],
        summary:
          "Start with this official entry point and verify details with the relevant authority.",
        verification: "Reference entry point — verify at source",
      })),
);
const base: Profile = {
  country: "CA",
  occupation: "Civil engineer",
  stage: 1,
  budget: 2400,
  city: "Toronto",
  family: false,
  offer: false,
  regulated: true,
  experience: false,
  education: "Engineering degree",
  skills: "Project coordination, technical writing",
  language: "Intermediate",
  goals: "Find work in my field",
  interests: "Professional mentoring",
};
export const personas = [
  { name: "Nadia Rahman", profile: base },
  {
    name: "Carlos Mendes",
    profile: {
      ...base,
      country: "GB",
      occupation: "Nurse",
      city: "London",
      education: "Nursing degree",
      skills: "Patient care, documentation",
    } as Profile,
  },
  {
    name: "Li Wei",
    profile: {
      ...base,
      country: "DE",
      occupation: "Student",
      city: "Berlin",
      education: "Secondary education",
      regulated: false,
      skills: "Research, teamwork",
    } as Profile,
  },
];
const rows: [string, number, number, number[], string?][] = [
  ["Set your settlement goals", 0, 0, []],
  ["Gather your qualifications", 2, 0, [0]],
  ["Create a skills inventory", 1, 0, [0]],
  ["Build a housing shortlist", 4, 1, [0]],
  ["Check your case timeline", 0, 1, [0]],
  ["Research credential recognition", 2, 1, [1], "regulated"],
  ["Explore bridging options", 2, 1, [2], "bridging"],
  ["Build your English practice plan", 3, 1, [0]],
  ["Prepare a sample translation", 6, 1, [1]],
  ["Identify local support", 8, 1, [0]],
  ["Investigate benefits categories", 5, 1, [4]],
  ["Prepare an interview story", 7, 1, [2]],
  ["Compare skills with sample jobs", 1, 1, [2]],
  ["Prepare an introduction request", 1, 1, [12]],
  ["Create a move-in checklist", 4, 1, [3]],
  ["Explore affordable housing options", 4, 1, [0], "budget"],
  ["Find free language practice", 3, 1, [7], "budget"],
  ["Prepare a family settlement checklist", 0, 1, [4], "family"],
  ["Prepare job offer questions", 1, 1, [2], "offer"],
  ["Review qualification documents", 2, 2, [1]],
  ["Practise workplace vocabulary", 3, 2, [7]],
  ["Review your mock interview", 7, 2, [11]],
  ["Find a professional mentor", 8, 2, [9]],
  ["Review your settlement budget", 4, 2, [3]],
  ["Organise questions for a caseworker", 5, 2, [10]],
  ["Review your translation terminology", 6, 2, [8]],
  ["Update your career goals", 1, 2, [12]],
  ["Reflect on settlement progress", 0, 2, [4]],
  ["Update your city-specific housing and support search", 4, 1, [0], "city"],
];
const lighter = [0, 1, 2, 3, 4, 7, 8, 9, 10, 11];
const homeCities: Partial<Record<Country, string>> = {
  CA: "Toronto",
  GB: "London",
  DE: "Berlin",
};
export function plan(p: Profile, prior: Task[] = []): Task[] {
  const selected = (
    p.country === "CA"
      ? rows.map((_, i) => i)
      : p.country === "Other"
        ? [0, 2, 3, 7, 9]
        : [...lighter, 28]
  ).filter((i) => {
    const rule = rows[i][4];
    return (
      !rule ||
      {
        regulated: p.regulated,
        bridging: !p.experience,
        budget: p.budget < 1700,
        family: p.family,
        offer: p.offer,
        city: !!p.city && p.city !== homeCities[p.country],
      }[rule]
    );
  });
  const tasks: Task[] = selected.map((i) => {
    const [templateTitle, category, stage, dependencies] = rows[i];
    const title =
      i === 7
        ? p.country === "DE"
          ? "Build your German practice plan"
          : p.country === "Other"
            ? "Build your language practice plan"
            : templateTitle
        : i === 28
          ? "Update your housing and support search for " + p.city
          : templateTitle;
    const id = p.country + "-task-" + i;
    const old = prior.find((t) => t.id === id);
    return {
      id,
      title,
      description:
        "Use this step to prepare your next action in " +
        areas[category].toLowerCase() +
        ".",
      category: areas[category],
      jurisdiction: p.country,
      stage,
      priority:
        (p.budget < 1700 && category === 4 ? 4 : 2) +
        (stage === p.stage ? 1 : 0) +
        (p.offer && category === 1 ? 1 : 0) +
        (p.family && [4, 5, 8].includes(category) ? 1 : 0) +
        (p.city && p.city !== homeCities[p.country] && [4, 8].includes(category)
          ? 1
          : 0),
      status: old && old.status !== "archived" ? old.status : "available",
      prerequisites: dependencies.map((d) => p.country + "-task-" + d),
      effort_days: 1 + (i % 4),
      deadline: old?.deadline ?? null,
      source_ids: sources
        .filter((s) => s.country === p.country && s.topic === areas[category])
        .slice(0, 1)
        .map((s) => s.id),
      stakeholder: category === 1 ? "Career coach" : "Settlement caseworker",
      requires_review: i === 4 || i === 13,
    };
  });
  const archived = prior
    .filter((t) => !tasks.some((n) => n.id === t.id))
    .map(
      (t) =>
        ({
          ...t,
          prerequisites: [],
          status:
            t.status === "completed" ||
            (t.id.startsWith("follow-") && t.jurisdiction === p.country)
              ? t.status
              : "archived",
        }) as Task,
    );
  return derive([...tasks, ...archived]);
}
export const jobs = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  title: [
    "Project coordinator",
    "Operations assistant",
    "Quality associate",
    "Technical writer",
    "Community liaison",
    "Junior analyst",
  ][i % 6],
  company: ["Northline Studio", "Cedar Works", "Harbour Collective"][i % 3],
  skill: [
    "Project coordination",
    "Teamwork",
    "Documentation",
    "Technical writing",
  ][i % 4],
}));
export const providers = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  name:
    [
      "Cedar Welcome Centre",
      "Northline Skills Lab",
      "Harbour Neighbour Network",
      "Maple Bridge Services",
    ][i % 4] +
    " · " +
    ["Intake", "Learning", "Mentoring"][Math.floor(i / 4)],
  service: areas[i % 9],
}));
export const phases = [
  "Draft",
  "Consent Required",
  "Submitted",
  "Accepted",
  "Scheduled",
  "In Progress",
  "Completed",
  "Follow-up",
] as const;
export const candidates = Array.from({ length: 10 }, (_, i) => ({
  title: "Candidate " + (i + 1),
  skills: jobs[i].skill,
  consented: i % 3 !== 0,
}));
