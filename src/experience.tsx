import { Link } from "react-router-dom";
import {
  CalendarDays,
  Briefcase,
  GraduationCap,
  Languages,
  House,
  HeartHandshake,
  Files,
  MessagesSquare,
  Users,
  GitCompare,
  MapPin,
} from "lucide-react";
import { areas, stages, type Task } from "./lib/planning";
export const serviceIcons = [
  CalendarDays,
  Briefcase,
  GraduationCap,
  Languages,
  House,
  HeartHandshake,
  Files,
  MessagesSquare,
  Users,
];
const names = [
  "My case",
  "Jobs",
  "Credentials",
  "Language",
  "Housing",
  "Benefits",
  "Translation",
  "Interview practice",
  "Community",
];
const descriptions = [
  "Track dates and prepare for a review.",
  "Find sample work that fits your skills.",
  "Organise your qualifications.",
  "Practise words for everyday work.",
  "Estimate what you can spend on rent.",
  "Find questions to ask about support.",
  "Read unofficial sample translations.",
  "Practise answering a job question.",
  "Meet fictional providers and mentors.",
];
const links = [
  "/app/roadmap?service=0",
  "/app/career?tab=Jobs",
  "/app/career?tab=Credentials",
  "/app/language",
  "/app/housing-benefits#housing",
  "/app/housing-benefits#benefits",
  "/app/documents",
  "/app/career?tab=Interview",
  "/app/community",
];
export function ServiceIcon({
  area,
  size = 17,
}: {
  area: Task["category"];
  size?: number;
}) {
  const i = areas.indexOf(area);
  const Icon = serviceIcons[i];
  return (
    <span className={"service-icon service-" + i}>
      <Icon size={size} aria-hidden="true" />
    </span>
  );
}
export function Services() {
  return (
    <>
      <header className="page-heading">
        <h1>Settlement services</h1>
        <p>Pick a service to practise a step in your plan.</p>
      </header>
      <div className="service-grid">
        {areas.map((area, i) => (
          <Link className="card service-tile" to={links[i]} key={area}>
            <ServiceIcon area={area} size={23} />
            <h2>{names[i]}</h2>
            <p>{descriptions[i]}</p>
          </Link>
        ))}
      </div>
      <Link to="/app/simulator">
        <GitCompare size={17} /> Compare plans
      </Link>
    </>
  );
}
export function Journey({
  stage,
  done,
  total,
}: {
  stage: number;
  done: number;
  total: number;
}) {
  const progress = total ? Math.round((done / total) * 100) : 0;
  return (
    <section className="card journey" aria-label="Journey progress">
      <ol>
        {stages.map((phase, i) => (
          <li key={phase} aria-current={stage === i ? "step" : undefined}>
            <span className="stage-marker">
              {stage === i ? <MapPin size={17} /> : i + 1}
            </span>
            <div>
              <strong>{phase}</strong>
              {stage === i && <small>You are here</small>}
            </div>
          </li>
        ))}
      </ol>
      <div
        className="progress-ring"
        style={{
          background: "conic-gradient(#0f816f " + progress + "%, #dce9eb 0)",
        }}
      >
        <span>{progress}%</span>
      </div>
      <p>
        {done} of {total} steps done
      </p>
    </section>
  );
}
