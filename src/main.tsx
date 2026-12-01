import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Compass,
  LayoutDashboard,
  Route,
  MessageSquare,
  Briefcase,
  Languages,
  House,
  Files,
  Users,
  GitCompare,
  Shield,
  Handshake,
  Menu,
  ChevronRight,
  Globe2,
  CircleCheck,
  Lock,
  CalendarDays,
  Sparkles,
  PanelTop,
  ArrowUpRight,
} from "lucide-react";
import { ReactFlow, Background, Controls, MiniMap } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useStore } from "./state";
import {
  stages,
  critical,
  lanes,
  diff,
  downstream,
  type Profile,
  type Task,
  type Country,
} from "./lib/planning";
import { countries, personas, plan, sources } from "./seed";
import { Workspace, Portal, Governance, Activity, Onboarding } from "./views";
import "./style.css";
import "./experience.css";
import { Story } from "./story";
import { Journey, ServiceIcon, Services } from "./experience";
const nav = [
  ["Home", "/app", LayoutDashboard],
  ["My Plan", "/app/roadmap", Route],
  ["Ask HorizonOS", "/app/assistant", MessageSquare],
  ["Services", "/app/services", Briefcase],
  ["Referrals", "/app/referrals", Handshake],
  ["Privacy", "/app/privacy", Shield],
] as const;
export const portals = [
  ["Immigrant", "/app"],
  ["Attorney", "/attorney"],
  ["Nonprofit", "/nonprofit"],
  ["Recruiter", "/recruiter"],
  ["Admin", "/admin"],
  ["Auditor", "/audit"],
] as const;
export const docs = [
  ["Data & sovereignty", "/data"],
  ["Security", "/security"],
  ["Architecture", "/architecture"],
  ["Presentation", "/presentation"],
  ["Pitch deck", "/pitchdeck"],
  ["Documentation", "/docs"],
  ["Evaluations", "/admin/evals"],
] as const;
export const statusText = (s: string) => s.replaceAll("_", " ");
export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <section className={"card " + className}>{children}</section>;
}
export function Heading({
  label,
  title,
  description,
}: {
  label?: string;
  title: string;
  description: string;
}) {
  return (
    <header className="page-heading">
      {label && <div className="eyebrow">{label}</div>}
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}
function TaskList({
  tasks,
  select,
}: {
  tasks: Task[];
  select: (t: Task) => void;
}) {
  return (
    <div className="task-list">
      {tasks.length ? (
        tasks.map((t) => (
          <button className="task" key={t.id} onClick={() => select(t)}>
            {t.status === "locked" ? (
              <Lock size={17} />
            ) : (
              <CircleCheck size={18} />
            )}
            <span>
              <strong>{t.title}</strong>
              <small>
                {t.status === "locked"
                  ? "Blocked by: " +
                    t.prerequisites
                      .map((id) =>
                        useStore.getState().tasks.find((x) => x.id === id),
                      )
                      .filter((x) => x && x.status !== "completed")
                      .map((x) => x?.title)
                      .join(", ")
                  : t.category + " · " + t.effort_days + " illustrative days"}
              </small>
            </span>
            <em className={"status " + t.status}>{statusText(t.status)}</em>
            <ChevronRight size={16} />
          </button>
        ))
      ) : (
        <p>No tasks in this view.</p>
      )}
    </div>
  );
}
function TaskDrawer({
  id,
  close,
  announce,
}: {
  id: string;
  close: () => void;
  announce: (text: string) => void;
}) {
  const s = useStore();
  const t = s.tasks.find((x) => x.id === id);
  if (!t) return null;
  const review = s.reviews.find((r) => r.topic === t.title);
  return (
    <dialog
      open
      className="drawer"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
      aria-label={t.title}
    >
      <button autoFocus className="subtle" onClick={close}>
        Close
      </button>
      <h2>{t.title}</h2>
      <p>{t.description}</p>
      <p>
        <strong>Who can help</strong> {t.stakeholder}
      </p>
      <p>
        <strong>Prerequisites</strong>{" "}
        {t.prerequisites
          .map((p) => s.tasks.find((x) => x.id === p)?.title)
          .join(", ") || "None"}
      </p>
      <p>
        <strong>What it unlocks</strong>{" "}
        {downstream(s.tasks, id)
          .map((p) => s.tasks.find((x) => x.id === p)?.title)
          .slice(0, 5)
          .join(", ") || "No dependent tasks"}
      </p>
      <label>
        Personal deadline
        <input
          type="date"
          value={t.deadline ?? ""}
          onChange={(e) => s.deadline(id, e.target.value)}
        />
      </label>
      <p>Sources</p>
      {t.source_ids.length ? (
        t.source_ids.map((i) => {
          const source = sources.find((x) => x.id === i)!;
          return (
            <p key={i}>
              <a href={source.url}>{source.title}</a> ·{" "}
              {s.stale.includes(i) ? "Stale reference" : source.verification}
            </p>
          );
        })
      ) : (
        <p>
          I don’t have verified information for this. A professional can help.
        </p>
      )}
      {t.requires_review && (
        <p>
          Human review required {review && "· " + review.decision}{" "}
          {!review && (
            <button onClick={() => s.request(t.title)}>Request review</button>
          )}
        </p>
      )}
      <button
        className="primary"
        disabled={
          ["locked", "archived", "completed"].includes(t.status) ||
          (t.requires_review && review?.decision !== "Approved")
        }
        onClick={() => {
          const before = s.tasks
            .filter((t) => t.status === "available")
            .map((t) => t.id);
          s.complete(id);
          const opened = useStore
            .getState()
            .tasks.filter(
              (t) => t.status === "available" && !before.includes(t.id),
            ).length;
          announce(
            opened === 1
              ? "1 step unlocked"
              : opened > 1
                ? opened + " steps unlocked"
                : "Step completed",
          );
          close();
        }}
      >
        Complete step
      </button>
    </dialog>
  );
}
export function Impact({
  proposal,
  reason,
  onClose,
  readOnly = false,
}: {
  proposal: Profile;
  reason: string;
  onClose: () => void;
  readOnly?: boolean;
}) {
  const s = useStore();
  const updated = plan(proposal, s.tasks);
  const changes = diff(s.tasks, updated, reason);
  const headline =
    reason === "Lower monthly budget"
      ? "Your budget dropped"
      : reason === "New city"
        ? "You’re moving to a new city"
        : reason === "New job offer"
          ? "You received a job offer"
          : reason === "Family joining"
            ? "Your family is joining you"
            : reason;
  const changeText = (value: string) =>
    value === "Reprioritised"
      ? "Moved up or down"
      : value.charAt(0).toUpperCase() + value.slice(1);
  return (
    <Card className="impact">
      <span className="eyebrow">PLAN PREVIEW</span>
      <h2>
        {headline}
        {changes.length
          ? ", so " +
            changes.length +
            (changes.length === 1 ? " step changed" : " steps changed")
          : ""}
      </h2>
      <p>
        {s.tasks.filter((t) => t.status === "completed").length} completed steps
        stay in your plan.
      </p>
      {changes.length ? (
        changes.map((entry, i) => {
          const before = s.tasks.find((t) => t.title === entry.title),
            after = updated.find(
              (t) => t.title === entry.title && t.status !== "archived",
            );
          const label =
            entry.change === "Reprioritised" && before && after
              ? after.priority > before.priority
                ? "Moved up"
                : "Moved down"
              : changeText(entry.change);
          const why =
            entry.change === "Added"
              ? proposal.budget < s.profile.budget
                ? "This step helps you find a lower-cost option."
                : proposal.city !== s.profile.city
                  ? "Your new city changes where you look for housing or support."
                  : proposal.family && !s.profile.family
                    ? "Your family’s arrival adds a step to prepare for."
                    : proposal.offer && !s.profile.offer
                      ? "A job offer adds a step to prepare your questions."
                      : "This step fits the choices you entered."
              : !after
                ? "This step does not apply to the updated plan."
                : label === "Moved up"
                  ? "This step needs attention sooner in the updated plan."
                  : label === "Moved down"
                    ? "Other steps take priority in the updated plan."
                    : entry.change === "Newly unlocked"
                      ? "The updated plan has no unfinished step in the way."
                      : "This step now depends on work that is still open.";
          return (
            <div className="impact-change" key={entry.title + i}>
              <strong>{entry.title}</strong>{" "}
              <em
                className={
                  "status " +
                  (label === "Archived"
                    ? "archived"
                    : label === "Newly blocked"
                      ? "needs_review"
                      : "available")
                }
              >
                {label}
              </em>
              <div className="impact-columns">
                <div>
                  <strong>Before</strong>
                  <p>
                    {before ? statusText(before.status) : "Outside your plan"}
                  </p>
                </div>
                <div>
                  <strong>After</strong>
                  <p>{after ? statusText(after.status) : "Archived"}</p>
                </div>
              </div>
              <p>{why}</p>
            </div>
          );
        })
      ) : (
        <p>Your steps stay the same.</p>
      )}
      <p>
        Newly unlocked:{" "}
        {changes
          .filter((x) => x.change === "Newly unlocked")
          .map((x) => x.title)
          .join(", ") || "None"}{" "}
        · Newly blocked:{" "}
        {changes
          .filter((x) => x.change === "Newly blocked")
          .map((x) => x.title)
          .join(", ") || "None"}
      </p>
      {!readOnly && (
        <div className="actions">
          <button
            className="primary"
            onClick={() => {
              s.accept(proposal, reason);
              onClose();
            }}
          >
            Accept
          </button>
          <button
            onClick={() => {
              s.log("Roadmap proposal rejected", reason);
              onClose();
            }}
          >
            Keep my plan
          </button>
        </div>
      )}
    </Card>
  );
}
function Dashboard({
  roadmap = false,
  storyPreview = false,
}: {
  roadmap?: boolean;
  storyPreview?: boolean;
}) {
  const s = useStore();
  const [drawer, setDrawer] = useState("");
  const [notice, setNotice] = useState("");
  const [graph, setGraph] = useState(false);
  const [stage, setStage] = useState(-1);
  const [proposal, setProposal] = useState<{
    p: Profile;
    reason: string;
  } | null>(null);
  const [change, setChange] = useState("budget");
  const [onboard, setOnboard] = useState(false);
  const done = s.tasks.filter((t) => t.status === "completed").length;
  const active = s.tasks.filter((t) => t.status === "available");
  const blocked = s.tasks.filter((t) => t.status === "locked");
  const visible = s.tasks.filter(
    (t) =>
      t.status !== "archived" &&
      (stage === -1 || stage === t.stage) &&
      (!new URLSearchParams(window.location.search).has("service") ||
        t.category === "Case management"),
  );
  const lane = lanes(s.tasks);
  const nodes = visible.map((t, i) => ({
    id: t.id,
    data: {
      label: (
        <span className="graph-label">
          <ServiceIcon area={t.category} />
          {t.title}
        </span>
      ),
    },
    position: {
      x: (lane.get(t.id) ?? 0) * 255,
      y:
        ([
          "Case management",
          "Jobs",
          "Credentials",
          "ESL",
          "Housing",
          "Benefits",
          "Translation",
          "Interview",
          "Community",
        ].indexOf(t.category) *
          5 +
          visible
            .slice(0, i)
            .filter(
              (x) =>
                x.category === t.category && lane.get(x.id) === lane.get(t.id),
            ).length) *
        57,
    },
    className: t.status,
  }));
  const country = countries[s.profile.country];
  return (
    <>
      <Heading
        label={roadmap ? "Settlement planning" : "YOUR SETTLEMENT WORKSPACE"}
        title={roadmap ? "My Plan" : "Your settlement journey"}
        description={
          roadmap
            ? "See the steps, dependencies and people helping you move forward."
            : "Know what to do next, what’s in your way, and who can help."
        }
      />
      {!roadmap && (
        <>
          <div className="hero">
            <div>
              <span className="hero-tag">
                <Globe2 size={15} /> {country.name} · {country.region}
              </span>
              <h2>{stages[s.profile.stage]}</h2>
              <p>
                {s.profile.city || "Destination to explore"} ·{" "}
                {s.profile.occupation || "Set your goals"}
              </p>
              <div className="actions">
                <Link className="primary" to="/app/roadmap">
                  View my roadmap <ChevronRight size={16} />
                </Link>
                <button
                  className="hero-button"
                  onClick={() => setOnboard(true)}
                >
                  Personalise roadmap
                </button>
              </div>
            </div>
            <div className="orbit" aria-hidden="true">
              <Compass size={84} strokeWidth={0.8} />
            </div>
          </div>
          <Journey
            stage={s.profile.stage}
            done={done}
            total={s.tasks.filter((t) => t.status !== "archived").length}
          />
        </>
      )}
      {onboard && <Onboarding close={() => setOnboard(false)} />}
      <div className={roadmap ? "" : "dashboard-grid"}>
        <Card>
          <div className="section-head">
            <div>
              <h2>{roadmap ? "Steps in your plan" : "Your next step"}</h2>
              <p>
                {roadmap
                  ? "Finish earlier steps to open the ones that need them."
                  : "Start with one ready step."}
              </p>
            </div>
            {roadmap ? (
              <div className="actions">
                <button
                  className={!graph ? "selected" : ""}
                  onClick={() => setGraph(false)}
                >
                  Checklist
                </button>
                <button
                  className={graph ? "selected" : ""}
                  onClick={() => setGraph(true)}
                >
                  Graph
                </button>
              </div>
            ) : (
              <Link to="/app/roadmap">
                All tasks <ChevronRight size={15} />
              </Link>
            )}
          </div>
          {roadmap && (
            <div className="actions tabs">
              {["All stages", ...stages].map((item, i) => (
                <button
                  key={item}
                  className={stage === i - 1 ? "selected" : ""}
                  onClick={() => setStage(i - 1)}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
          {graph ? (
            <div className="graph-wrap">
              <div className="graph-legend">
                <span className="completed">Done</span>
                <span className="available">Ready</span>
                <span className="locked">Locked</span>
                <span className="needs_review">Needs review</span>
              </div>
              <div className="graph">
                <ReactFlow
                  nodes={nodes}
                  edges={visible.flatMap((t) =>
                    t.prerequisites
                      .filter((p) => visible.some((x) => x.id === p))
                      .map((p) => ({ id: p + t.id, source: p, target: t.id })),
                  )}
                  onNodeClick={(_, n) => setDrawer(n.id)}
                  fitView
                >
                  <Background />
                  <Controls />
                  <MiniMap
                    pannable
                    zoomable
                    nodeColor={(node) =>
                      node.className === "completed"
                        ? "#238956"
                        : node.className === "available"
                          ? "#5898d9"
                          : node.className === "needs_review"
                            ? "#d49f32"
                            : "#adb9c6"
                    }
                  />
                </ReactFlow>
              </div>
            </div>
          ) : roadmap ? (
            <>
              {stages.map((phase, i) => {
                const tasks = visible.filter((t) => t.stage === i);
                const complete = tasks.filter(
                  (t) => t.status === "completed",
                ).length;
                return (
                  tasks.length > 0 && (
                    <section className="plan-stage" key={phase}>
                      <h3>{phase}</h3>
                      <progress
                        max={tasks.length}
                        value={complete}
                        aria-label={phase + " progress"}
                      />
                      <small>
                        {complete} of {tasks.length} done
                      </small>
                      <TaskList tasks={tasks} select={(t) => setDrawer(t.id)} />
                    </section>
                  )
                );
              })}
            </>
          ) : active[0] ? (
            <div>
              <h3>{active[0].title}</h3>
              <p>{active[0].description}</p>
              <button
                className="primary"
                onClick={() => setDrawer(active[0].id)}
              >
                Open this step
              </button>
            </div>
          ) : (
            <p>
              No steps are ready right now. Open My Plan to see what needs
              attention.
            </p>
          )}
        </Card>
        <div className={roadmap ? "secondary-grid" : "stack"}>
          <Card>
            <div className="feature-icon">
              <Sparkles size={21} />
            </div>
            <h2>What if life changes?</h2>
            <details>
              <summary>Why preview a change?</summary>
              <p>
                See how your choices affect upcoming steps before saving your
                plan.
              </p>
            </details>
            <p>
              Preview the effect of a life change before updating your roadmap.
            </p>
            <label className="sr-only" htmlFor="change">
              Circumstance
            </label>
            <select
              id="change"
              value={change}
              onChange={(e) => setChange(e.target.value)}
            >
              <option value="budget">My budget dropped</option>
              <option value="offer">I received a job offer</option>
              <option value="city">I’m moving to a new city</option>
              <option value="family">My family is joining me</option>
            </select>
            <button
              className="wide"
              onClick={() =>
                setProposal({
                  p: {
                    ...s.profile,
                    ...(change === "budget"
                      ? { budget: 1000 }
                      : change === "offer"
                        ? { offer: true }
                        : change === "city"
                          ? {
                              city:
                                s.profile.country === "CA"
                                  ? "Ottawa"
                                  : s.profile.country === "GB"
                                    ? "Manchester"
                                    : "Hamburg",
                              stage: 1,
                            }
                          : { family: true }),
                  },
                  reason:
                    change === "budget"
                      ? "Lower monthly budget"
                      : change === "offer"
                        ? "New job offer"
                        : change === "city"
                          ? "New city"
                          : "Family joining",
                })
              }
            >
              Preview impact <ChevronRight size={16} />
            </button>
          </Card>
          <Card>
            <h2>{roadmap ? "Planning details" : "Who can help"}</h2>
            <p>
              {roadmap
                ? visible.length + " tasks in this view"
                : "Connect with a fictional provider and track your referral."}
            </p>
            {roadmap && stage === -1 ? (
              <>
                <p>
                  Critical path ·{" "}
                  {
                    critical(s.tasks.filter((t) => t.status !== "archived"))
                      .days
                  }{" "}
                  illustrative effort days
                </p>
                <p>{s.versions.length} saved previous versions</p>
                {s.versions.map((v) => (
                  <details key={v.at}>
                    <summary>
                      {v.reason} · {v.at.slice(0, 10)}
                    </summary>
                    <p>{v.tasks.length} tasks in this version</p>
                  </details>
                ))}
              </>
            ) : (
              <Link to="/app/community">
                Explore community support <ChevronRight size={15} />
              </Link>
            )}
          </Card>
        </div>
      </div>
      {proposal && (
        <Impact
          proposal={proposal.p}
          reason={proposal.reason}
          onClose={() => setProposal(null)}
        />
      )}
      {!roadmap && (
        <>
          <Card>
            <h2>What’s blocking you</h2>
            {blocked.length ? (
              <TaskList
                tasks={blocked.slice(0, 3)}
                select={(t) => setDrawer(t.id)}
              />
            ) : (
              <p>No steps are blocked.</p>
            )}
          </Card>
          <Activity />
        </>
      )}
      {storyPreview && (
        <Impact
          proposal={{ ...s.profile, budget: 1000 }}
          reason="Lower monthly budget"
          onClose={() => {}}
          readOnly
        />
      )}
      {notice && (
        <p className="toast" role="status">
          {notice}
        </p>
      )}
      {drawer && (
        <TaskDrawer
          id={drawer}
          close={() => setDrawer("")}
          announce={setNotice}
        />
      )}
    </>
  );
}
function App() {
  const { pathname, search } = useLocation();
  const scene = new URLSearchParams(search).get("story");
  const go = useNavigate();
  const s = useStore();
  const [menu, setMenu] = useState(false);
  const title =
    nav.find((x) => x[1] === pathname)?.[0] ??
    portals.find((x) => x[1] === pathname)?.[0] ??
    "HorizonOS AI";
  return (
    <div className="shell">
      <aside className={menu ? "sidebar shown" : "sidebar"}>
        <Link className="brand" to="/">
          <span>
            <Compass size={24} />
          </span>
          <div>
            HorizonOS <b>AI</b>
            <small>SETTLEMENT WORKSPACE</small>
          </div>
        </Link>
        <div className="nav-group">WORKSPACE</div>
        {nav.map(([label, to, Icon]) => (
          <NavLink key={to} end to={to} onClick={() => setMenu(false)}>
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
        <div className="sidebar-footer">
          <Link to="/demo-user">
            <PanelTop size={17} /> Guided demo
          </Link>
          <Link to="/docs">
            <Files size={17} /> Documentation
          </Link>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <div className="crumb">
            <button
              className="menu"
              aria-label="Toggle navigation"
              onClick={() => setMenu(!menu)}
            >
              <Menu size={21} />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{title}</strong>
          </div>
          <div className="top-actions">
            <span className="sandbox">Sandbox / Simulated</span>
            <label className="sr-only" htmlFor="role">
              Demo role
            </label>
            <select
              id="role"
              value={portals.some((x) => x[1] === pathname) ? pathname : "/app"}
              onChange={(e) => {
                go(e.target.value);
                setMenu(false);
              }}
            >
              {portals.map(([name, to]) => (
                <option value={to} key={to}>
                  {name} demo
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                if (confirm("Reset sandbox data in this browser?")) s.reset();
              }}
            >
              Reset demo
            </button>
          </div>
        </header>
        <main className="content">
          <Story />
          <div key={pathname}>
            {pathname === "/" ? (
              <Landing />
            ) : pathname === "/app" ? (
              <Dashboard />
            ) : pathname === "/app/roadmap" ? (
              <Dashboard roadmap storyPreview={scene === "9"} />
            ) : pathname.startsWith("/app/") ? (
              pathname === "/app/services" ? (
                <Services />
              ) : (
                <Workspace key={search} route={pathname.slice(5)} />
              )
            ) : pathname === "/demo-user" ? null : [
                "/attorney",
                "/nonprofit",
                "/recruiter",
                "/admin",
                "/demo-admin",
              ].includes(pathname) ? (
              <Portal role={pathname.slice(1).replace("demo-", "")} />
            ) : (
              <Governance path={pathname} />
            )}
          </div>
        </main>
        <footer>
          General information, not legal advice. ·{" "}
          <Link to="/data">Data & sovereignty</Link> ·{" "}
          <Link to="/audit">Audit</Link> · <Link to="/security">Security</Link>
        </footer>
      </div>
    </div>
  );
}
function Landing() {
  return (
    <>
      <div className="hero landing">
        <div>
          <span className="hero-tag">
            <Compass size={16} /> HorizonOS AI
          </span>
          <h1>
            Beyond borders.
            <br />
            Beyond arrival.
          </h1>
          <p>
            Build a settlement roadmap that adapts as your plans change. Explore
            a fictional journey from before arrival to long-term success.
          </p>
          <div className="actions">
            <Link className="primary" to="/app">
              Open workspace <ArrowUpRight size={17} />
            </Link>
            <Link className="hero-button" to="/demo-user">
              Run guided demo
            </Link>
          </div>
        </div>
        <div className="orbit">
          <Globe2 size={100} strokeWidth={0.8} />
        </div>
      </div>
      <div className="secondary-grid landing-cards">
        {[
          [
            "Adaptive roadmap",
            "See what to do next and what each step unlocks.",
            "/app/roadmap",
          ],
          [
            "Compare pathways",
            "Model destination, budget and career trade-offs.",
            "/app/simulator",
          ],
          [
            "Connected support",
            "Explore case reviews, referrals and skills-based introductions.",
            "/app/referrals",
          ],
        ].map(([title, desc, to]) => (
          <Card key={to}>
            <h2>{title}</h2>
            <p>{desc}</p>
            <Link to={to}>
              Explore <ChevronRight size={15} />
            </Link>
          </Card>
        ))}
      </div>
      <Card>
        <h2>Public resources</h2>
        <div className="actions">
          {docs.map(([n, to]) => (
            <Link key={to} to={to}>
              {n}
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
