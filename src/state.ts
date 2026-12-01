import { create } from "zustand";
import { persist } from "zustand/middleware";
import { derive, diff, type Profile, type Task } from "./lib/planning";
import { personas, phases, plan, providers } from "./seed";
type Event = { time: string; action: string; detail: string };
export type Referral = {
  id: string;
  recipient: string;
  phase: number;
  purpose: string;
  consent: boolean;
  expires: string | null;
  role: string;
  approved?: boolean;
};
type Review = { id: string; topic: string; decision: string; feedback: string };
type Run = {
  intent: string;
  agent: string;
  sources: string[];
  confidence: string;
  review: boolean;
  time: string;
  masked: string;
  latency: number;
};
const event = (action: string, detail: string): Event => ({
  time: new Date().toISOString(),
  action,
  detail,
});
const initial = () => ({
  persona: 0,
  profile: { ...personas[0].profile },
  tasks: plan(personas[0].profile),
  versions: [] as {
    at: string;
    reason: string;
    tasks: Task[];
    profile: Profile;
  }[],
  events: Array.from({ length: 150 }, (_, i) => ({
    time: new Date(Date.UTC(2025, 0, 1, 0, i)).toISOString(),
    action: [
      "Sandbox initialized",
      "Source reference recorded",
      "Synthetic progress recorded",
    ][i % 3],
    detail: "Seeded event " + (i + 1),
  })),
  referrals: Array.from({ length: 12 }, (_, i) => ({
    id: "seed-" + i,
    recipient: providers[i].name,
    phase: i % 8,
    purpose: providers[i].service,
    consent: i % 8 >= 2,
    expires: new Date(Date.now() + 30 * 86400000).toISOString(),
    role: "Nonprofit",
  })) as Referral[],
  reviews: [] as Review[],
  runs: [] as Run[],
  stale: [] as string[],
  facts: {} as Record<string, string>,
  deleted: false,
});
type Data = ReturnType<typeof initial>;
type Store = Data & {
  reset: () => void;
  load: (i: number) => void;
  log: (a: string, d: string) => void;
  complete: (id: string) => void;
  deadline: (id: string, value: string) => void;
  accept: (p: Profile, reason: string) => void;
  refer: (recipient: string, purpose: string, role: string) => void;
  advance: (id: string) => void;
  withdraw: (id: string) => void;
  request: (topic: string) => void;
  decide: (id: string, decision: string, feedback: string) => void;
  run: (r: Run) => void;
  mark: (id: string) => void;
  fact: (key: string, value: string) => void;
  deleteData: () => void;
};
export const useStore = create<Store>()(
  persist(
    (set) => ({
      ...initial(),
      reset: () => set(initial()),
      load: (i) =>
        set(() => ({
          ...initial(),
          persona: i,
          profile: personas[i].profile,
          tasks: plan(personas[i].profile),
          events: [event("Persona loaded", "Synthetic persona")],
        })),
      log: (a, d) => set((s) => ({ events: [event(a, d), ...s.events] })),
      complete: (id) =>
        set((s) => {
          const t = s.tasks.find((t) => t.id === id);
          if (
            !t ||
            !["available", "in_progress", "needs_review"].includes(t.status) ||
            (t.requires_review &&
              !s.reviews.some(
                (r) => r.topic === t.title && r.decision === "Approved",
              ))
          )
            return s;
          return {
            tasks: derive(
              s.tasks.map((t) =>
                t.id === id ? { ...t, status: "completed" } : t,
              ),
            ),
            events: [event("Task completed", t.title), ...s.events],
          };
        }),
      deadline: (id, value) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, deadline: value || null } : t,
          ),
          events: [event("Deadline updated", id), ...s.events],
        })),
      accept: (profile, reason) =>
        set((s) => {
          const tasks = plan(profile, s.tasks);
          return {
            profile,
            tasks,
            versions: [
              {
                at: new Date().toISOString(),
                reason,
                tasks: s.tasks,
                profile: s.profile,
              },
              ...s.versions,
            ],
            events: [
              event(
                "Roadmap version accepted",
                reason +
                  " · " +
                  diff(s.tasks, tasks, reason).length +
                  " changes",
              ),
              ...s.events,
            ],
          };
        }),
      refer: (recipient, purpose, role) =>
        set((s) => {
          const id = crypto.randomUUID();
          return {
            referrals: [
              {
                id,
                recipient,
                purpose,
                role,
                phase: 0,
                consent: false,
                expires: null,
              },
              ...s.referrals,
            ],
            reviews:
              role === "Recruiter"
                ? [
                    {
                      id,
                      topic: "Introduction: " + recipient,
                      decision: "Pending",
                      feedback: "",
                    },
                    ...s.reviews,
                  ]
                : s.reviews,
            events: [event("Referral drafted", purpose), ...s.events],
          };
        }),
      advance: (id) =>
        set((s) => {
          const r = s.referrals.find((r) => r.id === id);
          if (
            !r ||
            r.phase >= 7 ||
            (r.phase === 1 && r.role === "Recruiter" && !r.approved) ||
            (r.phase >= 2 &&
              (!r.consent || !r.expires || Date.parse(r.expires) <= Date.now()))
          )
            return s;
          const phase = r.phase + 1;
          const consent = r.consent || phase === 2;
          const tasks =
            phase === 6 && !s.tasks.some((t) => t.id === "follow-" + id)
              ? [
                  ...s.tasks,
                  {
                    id: "follow-" + id,
                    title: "Follow up with " + r.recipient,
                    description: "Record how your simulated appointment went.",
                    category: "Community",
                    jurisdiction: s.profile.country,
                    stage: s.profile.stage,
                    priority: 3,
                    status: "available",
                    prerequisites: [],
                    effort_days: 1,
                    deadline: null,
                    source_ids: [],
                    stakeholder: r.recipient,
                    requires_review: false,
                  } as Task,
                ]
              : s.tasks;
          return {
            tasks,
            referrals: s.referrals.map((x) =>
              x.id === id
                ? {
                    ...x,
                    phase,
                    consent,
                    expires:
                      phase === 2
                        ? new Date(Date.now() + 30 * 86400000).toISOString()
                        : x.expires,
                  }
                : x,
            ),
            events: [
              event(
                phase === 2
                  ? "Consent granted and referral submitted"
                  : "Referral " + phases[phase],
                r.recipient,
              ),
              ...s.events,
            ],
          };
        }),
      withdraw: (id) =>
        set((s) => ({
          referrals: s.referrals.map((r) =>
            r.id === id ? { ...r, consent: false, expires: null, phase: 1 } : r,
          ),
          events: [event("Consent withdrawn", "Referral " + id), ...s.events],
        })),
      request: (topic) =>
        set((s) => ({
          reviews: [
            {
              id: crypto.randomUUID(),
              topic,
              decision: "Pending",
              feedback: "",
            },
            ...s.reviews,
          ],
          events: [event("Review requested", topic), ...s.events],
        })),
      decide: (id, decision, feedback) =>
        set((s) => ({
          reviews: s.reviews.map((r) =>
            r.id === id ? { ...r, decision, feedback } : r,
          ),
          referrals: s.referrals.map((r) =>
            r.id === id ? { ...r, approved: decision === "Approved" } : r,
          ),
          events: [event("Review " + decision, feedback), ...s.events],
        })),
      run: (r) =>
        set((s) => ({
          runs: [r, ...s.runs],
          events: [event("Simulated agent run", r.intent), ...s.events],
        })),
      mark: (id) =>
        set((s) => ({
          stale: s.stale.includes(id)
            ? s.stale.filter((x) => x !== id)
            : [...s.stale, id],
          events: [event("Reference status updated", id), ...s.events],
        })),
      fact: (key, value) =>
        set((s) => ({
          facts: { ...s.facts, [key]: value },
          events: [event("Memory updated", key), ...s.events],
        })),
      deleteData: () =>
        set({
          ...initial(),
          deleted: true,
          tasks: [],
          events: [event("Memory deleted", "Browser sandbox cleared")],
          referrals: [],
          reviews: [],
          facts: {},
          profile: {
            ...personas[0].profile,
            city: "",
            occupation: "",
            goals: "",
            education: "",
            skills: "",
            interests: "",
          },
        }),
    }),
    { name: "horizonos-sandbox-v1" },
  ),
);
