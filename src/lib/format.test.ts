import { describe, expect, it } from "vitest";
import { deadlineText, describeEvent, formatDate, isOpenRequest, monthLabel, percent } from "./format";
import { avatarOf, flairOf, quoteOf } from "./flair";

const NOW = new Date("2026-12-01T12:00:00.000Z");
const at = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000).toISOString();

describe("deadlines", () => {
  it("count down in days, then hours, warning inside two days", () => {
    expect(deadlineText(at(24 * 5), NOW)).toEqual({ text: "due in 5 days", tone: "good" });
    expect(deadlineText(at(48), NOW)).toEqual({ text: "due in 2 days", tone: "good" });
    expect(deadlineText(at(30), NOW)).toEqual({ text: "due in 1 day", tone: "warn" });
    expect(deadlineText(at(5), NOW)).toEqual({ text: "due in 5 hours", tone: "warn" });
    expect(deadlineText(at(0.2), NOW)).toEqual({ text: "due in 1 hour", tone: "warn" });
  });

  it("say how long a task is overdue", () => {
    expect(deadlineText(at(-3), NOW)).toEqual({ text: "3 hours overdue", tone: "bad" });
    expect(deadlineText(at(-50), NOW)).toEqual({ text: "2 days overdue", tone: "bad" });
  });

  it("show a task paused for a hiatus as paused, not overdue", () => {
    expect(deadlineText(null, NOW)).toEqual({ text: "paused (on hiatus)", tone: "muted" });
  });
});

describe("dates and numbers", () => {
  it("print the same way everywhere", () => {
    expect(formatDate("2026-12-01T23:30:00.000Z")).toBe("1 Dec 2026");
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
    expect(monthLabel("2026-01")).toBe("Jan");
    expect(percent(75)).toBe("75%");
    expect(percent(null)).toBe("—");
    expect(isOpenRequest("open")).toBe(true);
    expect(isOpenRequest("expired")).toBe(false);
  });
});

describe("history", () => {
  const event = (action: string, extra = {}) => ({
    _id: "e",
    at: "2026-12-01T00:00:00.000Z",
    action,
    reason: null,
    change: null,
    taskId: null,
    taskTitle: null,
    ...extra,
  });

  it("names each change with its task and strike move", () => {
    expect(describeEvent(event("strike.added", { change: { strikes: { from: 0, to: 1 } } }))).toEqual({
      title: "Strike added",
      detail: "0 → 1 strikes",
      tone: "bad",
    });
    expect(describeEvent(event("task.completed", { taskTitle: "Skit" }))).toEqual({
      title: "Task completed",
      detail: "Skit",
      tone: "good",
    });
    expect(describeEvent(event("strike.forgiven", { taskTitle: "Skit", change: { strikes: { from: 2, to: 1 } } })).detail).toBe(
      "Skit · 2 → 1 strikes",
    );
    expect(describeEvent(event("task.excused", { taskTitle: "Skit" }))).toEqual({
      title: "Task closed",
      detail: "Skit",
      tone: "muted",
    });
    expect(describeEvent(event("hiatus.started"))).toEqual({ title: "Hiatus started", detail: null, tone: "info" });
    expect(describeEvent(event("something.new", { change: { strikes: { from: "x" } } }))).toEqual({
      title: "something.new",
      detail: null,
      tone: "info",
    });
  });
});

describe("flair", () => {
  it("marks the architect and founders, and quotes Miku otherwise", () => {
    expect(flairOf("1213817849693478972").map((flair) => flair.label)).toEqual(["Architect"]);
    expect(flairOf("657310325925740561").map((flair) => flair.label)).toEqual(["Founder"]);
    expect(flairOf("1")).toEqual([]);
    expect(quoteOf("383329758697750528", "x", "y")).toMatch(/^My confusion/);
    expect(quoteOf("1", "Busy bee", "Len")).toBe("Busy bee");
    expect(quoteOf("1", undefined, "Len")).toBe("✨ Exploring the Sekai with Len!");
    expect(avatarOf("1", "https://cdn/a.png")).toBe("https://cdn/a.png");
    expect(avatarOf("1 2", null)).toContain("seed=1%202");
  });
});
