import { describe, it, expect } from "vitest";
import { addEdge, critical, derive, diff, downstream, lanes } from "./index";
import { plan, personas } from "../../seed";
const p = personas[0].profile;
const fixture = plan(p);
const root = fixture[0].id;
describe("settlement planning", () => {
  it("unlocks only after prerequisites complete", () => {
    expect(fixture[1].status).toBe("locked");
    expect(
      derive(
        fixture.map((t) => (t.id === root ? { ...t, status: "completed" } : t)),
      )[1].status,
    ).toBe("available");
  });
  it("names and rejects cycles", () =>
    expect(() => addEdge(fixture, root, fixture[1].id)).toThrow(
      /CA-task-0.*CA-task-1.*CA-task-0/,
    ));
  it("computes lanes, downstream tasks and critical path", () => {
    expect(lanes(fixture).get(fixture[1].id)).toBe(1);
    expect(downstream(fixture, root).length).toBeGreaterThan(10);
    expect(critical(fixture).days).toBeGreaterThan(4);
  });
  it("preserves completed tasks and surfaces a budget change", () => {
    const before = derive(
      fixture.map((t) => (t.id === root ? { ...t, status: "completed" } : t)),
    );
    const after = plan({ ...p, budget: 1000 }, before);
    expect(after[0].status).toBe("completed");
    expect(
      diff(before, after, "Budget changed").filter((t) => t.change === "Added"),
    ).toHaveLength(2);
  });
  it("adds a locality-specific action and updates housing priority after a move", () => {
    const changes = diff(
      fixture,
      plan({ ...p, city: "Ottawa" }, fixture),
      "New city",
    );
    expect(
      changes.some((c) => c.change === "Added" && c.title.includes("Ottawa")),
    ).toBe(true);
    expect(
      changes.some(
        (c) => c.change === "Reprioritised" && c.title.includes("housing"),
      ),
    ).toBe(true);
  });
  it("isolates country references", () =>
    expect(
      plan({ ...p, country: "GB" }).every((t) =>
        t.source_ids.every((id) => id.startsWith("GB")),
      ),
    ).toBe(true));
});
