import { describe, expect, it } from "vitest";
import {
  filterMembers,
  hiatusPlan,
  labelOf,
  matchesSearch,
  memberTotals,
  NO_DATA,
  PALETTE,
  RISK_COLORS,
  statsPlan,
  strikeBucketsPlan,
  strikeRiskPlan,
  strikeSpreadPlan,
  taskRiskPlan,
  taskTotals,
} from "./insights";

const NOW = new Date("2026-12-01T00:00:00.000Z");
const inHours = (hours: number) => new Date(NOW.getTime() + hours * 3_600_000).toISOString();
const stat = (id: string | null, totalTasks: number, extendedTasks = 0, avgExtensions = 0) => ({
  _id: id,
  totalTasks,
  extendedTasks,
  avgExtensions,
  firstRemindersSent: 0,
});
const members = [
  { discordId: "1", strikes: 0, isOnHiatus: false },
  { discordId: "2", strikes: 1, isOnHiatus: true },
  { discordId: "3", strikes: 2 },
  { discordId: "4" },
];

describe("chart plans", () => {
  it("rates pending tasks by how soon they are due, counting extended ones as riskier", () => {
    const plan = taskRiskPlan(
      [
        { _id: "a", deadline: inHours(10) },
        { _id: "b", deadline: inHours(30), hasExtended: true },
        { _id: "c", deadline: inHours(30) },
        { _id: "d", deadline: inHours(100), hasExtended: true },
        { _id: "e", deadline: inHours(100) },
        { _id: "paused", deadline: null, pausedAt: inHours(-24) },
      ],
      NOW,
    );
    expect(plan.rows.map((row) => row.value)).toEqual([2, 2, 1]);
    expect(plan.type).toBe("pie");
    expect(plan.colors).toBe(RISK_COLORS);
    expect(plan.insight.parts).toContainEqual({ strong: "5 pending tasks" });
    expect(plan.insight.risk).toEqual({ high: 2, med: 2, low: 1, labels: ["High Risk:", "Med Risk:", "Low Risk:"] });
  });

  it("names the biggest group, or the one asking for the most extensions", () => {
    const stats = [stat("PENDING", 2, 1), stat("COMPLETED", 6, 3), stat(null, 0)];
    const spread = statsPlan(stats, "distribution");
    expect(spread.type).toBe("doughnut");
    expect(spread.colors).toBe(PALETTE);
    expect(spread.rows).toEqual([
      { label: "PENDING", value: 2 },
      { label: "COMPLETED", value: 6 },
      { label: "Unknown", value: 0 },
    ]);
    expect(spread.insight.parts).toEqual([
      "Miku noticed ",
      { strong: "COMPLETED" },
      " dominates the workflow, making up ",
      { strong: "75%" },
      " of tasks here.",
    ]);
    const extensions = statsPlan(stats, "extensions");
    expect(extensions.type).toBe("bar");
    expect(extensions.rows).toEqual([
      { label: "PENDING", value: 1 },
      { label: "COMPLETED", value: 3 },
    ]);
    expect(extensions.insight.parts).toContainEqual({ strong: "COMPLETED" });
  });

  it("has nothing to say about empty or all-zero groups", () => {
    expect(statsPlan([], "distribution").insight).toBe(NO_DATA);
    expect(statsPlan([stat("PENDING", 0)], "distribution").insight).toBe(NO_DATA);
    expect(statsPlan([stat("PENDING", 4)], "extensions").insight).toBe(NO_DATA);
  });

  it("labels a group by its value, or Unknown when it has none", () => {
    expect([labelOf("VA"), labelOf(true), labelOf(null), labelOf("")]).toEqual(["VA", "true", "Unknown", "Unknown"]);
  });

  it("sorts members by strike risk, warning only when someone is in danger", () => {
    const plan = strikeRiskPlan(members);
    expect(plan.rows.map((row) => row.value)).toEqual([1, 1, 2]);
    expect(plan.insight.parts[0]).toEqual({ strong: "Warning!" });
    expect(strikeRiskPlan([{ discordId: "1" }]).insight.parts).toEqual(["Amazing! No members are in the danger zone."]);
  });

  it("spreads strikes, splits hiatus, and buckets members by strikes", () => {
    expect(strikeSpreadPlan(members).rows).toEqual([
      { label: "0 Strikes", value: 2 },
      { label: "1 Strikes", value: 1 },
      { label: "2 Strikes", value: 1 },
    ]);
    expect(hiatusPlan(members).rows).toEqual([
      { label: "Active", value: 3 },
      { label: "On Hiatus", value: 1 },
    ]);
    expect(hiatusPlan(members).insight.parts).toContainEqual({ strong: "1" });
    const buckets = strikeBucketsPlan(members);
    expect(buckets.rows.map((row) => row.value)).toEqual([2, 1, 1]);
    expect(buckets.insight.parts).toContainEqual({ strong: "0 Strikes" });
  });
});

describe("totals and filters", () => {
  it("adds up tasks, extensions and the completion rate", () => {
    expect(taskTotals([stat("COMPLETED", 6, 2, 0.5), stat("PENDING", 2)])).toEqual({
      totalTasks: 8,
      totalExtensions: 3,
      completionRate: "75%",
    });
    expect(taskTotals([])).toEqual({ totalTasks: 0, totalExtensions: 0, completionRate: "0%" });
  });

  it("adds up members, clean records, hiatus and strikes", () => {
    expect(memberTotals(members)).toEqual({ activeMembers: 4, cleanRecords: 2, usersOnHiatus: 1, totalStrikes: 3 });
  });

  it("filters members by hiatus and strikes", () => {
    const ids = (filters: { isOnHiatus: string; hasStrikes: string }) =>
      filterMembers(members, filters).map((member) => member.discordId);
    expect(ids({ isOnHiatus: "", hasStrikes: "" })).toEqual(["1", "2", "3", "4"]);
    expect(ids({ isOnHiatus: "true", hasStrikes: "" })).toEqual(["2"]);
    expect(ids({ isOnHiatus: "false", hasStrikes: "" })).toEqual(["1", "3", "4"]);
    expect(ids({ isOnHiatus: "", hasStrikes: "yes" })).toEqual(["2", "3"]);
    expect(ids({ isOnHiatus: "", hasStrikes: "no" })).toEqual(["1", "4"]);
  });

  it("matches every word of a search, in any case", () => {
    expect(matchesSearch("Len VA pending", "va LEN")).toBe(true);
    expect(matchesSearch("Len VA pending", "va rin")).toBe(false);
    expect(matchesSearch("anything", "   ")).toBe(true);
  });
});
