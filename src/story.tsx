import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Play, Pause, StepForward, StepBack, RotateCcw } from "lucide-react";
import { useStore } from "./state";
import { jobs, providers } from "./seed";
export const scenes = [
  ["/app", "Meet Nadia, a fictional civil engineer settling in Ontario."],
  ["/app", "Canada is the destination for this journey."],
  ["/app", "Nadia’s plan and saved guidance are ready."],
  ["/app/roadmap", "See which steps are ready and which need an earlier step."],
  ["/app/roadmap", "Setting a goal opens the steps that depend on it."],
  [
    "/app/career",
    "Nadia compares her skills with sample jobs and credential steps.",
  ],
  [
    "/app/career",
    "Nadia uses Situation, Task, Action and Result to practise an interview answer.",
  ],
  ["/app/documents", "Read a sample course certificate in French and English."],
  ["/app/roadmap", "Nadia’s monthly budget drops from CAD 2,400 to CAD 1,000."],
  [
    "/app/roadmap",
    "The preview shows new lower-cost options and keeps completed steps.",
  ],
  ["/app/roadmap", "Nadia accepts the updated plan."],
  [
    "/app/referrals",
    "Nadia agrees to share sample details with a fictional support centre.",
  ],
  ["/nonprofit", "The support centre accepts Nadia’s referral."],
  ["/attorney", "Nadia asks a fictional attorney to review her case timeline."],
  [
    "/app/referrals",
    "A reviewer approves the sample job introduction and Nadia gives consent.",
  ],
  ["/admin", "See the guidance, consent and audit records from the story."],
  ["/audit", "The audit report is ready to review or download."],
] as const;
function act(index: number) {
  const s = useStore.getState();
  switch (index) {
    case 0:
      s.load(0);
      break;
    case 1:
      s.log("Destination selected", "Canada · Ontario");
      break;
    case 2:
      s.run({
        intent: "Build a settlement plan",
        agent: "Settlement Intelligence",
        sources: ["CA-0"],
        confidence: "medium",
        review: false,
        time: new Date().toISOString(),
        masked: "Fictional Ontario profile",
        latency: 0,
      });
      break;
    case 4:
      s.complete("CA-task-0");
      break;
    case 6:
      s.log(
        "Mock interview completed",
        "Fictional answer covers Situation, Task, Action and Result",
      );
      break;
    case 7:
      s.log("Sample translated", "Course completion certificate · unofficial");
      break;
    case 10:
      s.accept({ ...s.profile, budget: 1000 }, "Lower monthly budget");
      break;
    case 11: {
      s.refer(providers[0].name, "Settlement support", "Nonprofit");
      const id = useStore.getState().referrals[0].id;
      s.advance(id);
      s.advance(id);
      break;
    }
    case 12: {
      const referral = s.referrals.find(
        (r) => r.purpose === "Settlement support" && r.phase === 2,
      );
      if (referral) s.advance(referral.id);
      break;
    }
    case 13:
      s.request("Fictional case timeline review");
      break;
    case 14: {
      s.refer(jobs[0].company, "Fictional recruiter introduction", "Recruiter");
      const id = useStore.getState().referrals[0].id;
      s.decide(id, "Approved", "Fictional review");
      s.advance(id);
      s.advance(id);
      break;
    }
  }
}
export function Story() {
  const go = useNavigate();
  const location = useLocation();
  const [index, setIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [furthest, setFurthest] = useState(-1);
  const here =
    location.pathname === "/demo-user" ||
    new URLSearchParams(location.search).has("story");
  function move(next: number) {
    if (next < 0 || next >= scenes.length) return;
    if (next > furthest) {
      act(next);
      setFurthest(next);
    }
    setIndex(next);
    go(scenes[next][0] + "?story=" + next);
    if (next === scenes.length - 1) setPlaying(false);
  }
  useEffect(() => {
    if (!playing || !here || index < 0) return;
    const timeout = window.setTimeout(() => move(index + 1), 3500);
    return () => clearTimeout(timeout);
  }, [playing, here, index, furthest]);
  if (!here) return null;
  if (location.pathname === "/demo-user" || index < 0)
    return (
      <section className="card story-intro">
        <span className="eyebrow">60-SECOND STORY</span>
        <h1>Follow Nadia’s first steps in Ontario</h1>
        <p>
          Watch a sample plan change when Nadia’s budget drops. See how she
          finds help and chooses what to share.
        </p>
        <button
          className="primary"
          onClick={() => {
            act(0);
            setFurthest(0);
            setIndex(0);
            setPlaying(true);
            go("/app?story=0");
          }}
        >
          <Play size={17} /> Play the story
        </button>
      </section>
    );
  return (
    <section className="story-bar" aria-label="Story controls">
      <div aria-live="polite">
        <span className="eyebrow">
          Nadia’s story · {index + 1} of {scenes.length}
        </span>
        <p>{scenes[index][1]}</p>
      </div>
      <div className="actions">
        <button
          aria-label="Previous scene"
          disabled={index === 0}
          onClick={() => move(index - 1)}
        >
          <StepBack size={17} />
        </button>
        <button disabled={index === 16} onClick={() => setPlaying(!playing)}>
          {playing ? <Pause size={16} /> : <Play size={16} />}{" "}
          {playing ? "Pause" : "Resume"}
        </button>
        <button
          aria-label="Next scene"
          disabled={index === 16}
          onClick={() => move(index + 1)}
        >
          <StepForward size={17} />
        </button>
        <button
          onClick={() => {
            useStore.getState().reset();
            setIndex(-1);
            setFurthest(-1);
            setPlaying(false);
            go("/demo-user");
          }}
        >
          <RotateCcw size={16} /> Reset
        </button>
        <Link to={location.pathname} onClick={() => setPlaying(false)}>
          Exit story
        </Link>
      </div>
    </section>
  );
}
