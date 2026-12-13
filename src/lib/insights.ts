import type { Assignment, GroupStat, Member } from "./types";

export type InsightPart = string | { readonly strong: string };

export interface RiskStats {
  readonly high: number;
  readonly med: number;
  readonly low: number;
  readonly labels: readonly [string, string, string];
}

export interface Insight {
  readonly parts: readonly InsightPart[];
  readonly risk?: RiskStats;
}

export interface ChartRow {
  readonly label: string;
  readonly value: number;
}

export interface ChartPlan {
  readonly type: "doughnut" | "pie" | "bar";
  readonly rows: readonly ChartRow[];
  readonly colors: readonly string[];
  readonly insight: Insight;
}

export const PALETTE = ["#94e2d5", "#f5c2e7", "#89b4fa", "#a6e3a1", "#f9e2af", "#f38ba8"] as const;
export const RISK_COLORS = ["#f38ba8", "#f9e2af", "#a6e3a1"] as const;

export const NO_DATA: Insight = { parts: ["Not enough data."] };

const HOUR = 60 * 60 * 1000;

export const labelOf = (id: GroupStat["_id"]): string => (id === null || id === "" ? "Unknown" : String(id));

export const taskRiskPlan = (open: readonly Assignment[], now: Date): ChartPlan => {
  const risk = { high: 0, med: 0, low: 0 };
  const pending = open.filter((task): task is Assignment & { readonly deadline: string } => task.deadline !== null);
  for (const task of pending) {
    const hoursLeft = (new Date(task.deadline).getTime() - now.getTime()) / HOUR;
    if (hoursLeft < 24 || (hoursLeft < 48 && task.hasExtended)) risk.high += 1;
    else if (hoursLeft < 72 || task.hasExtended) risk.med += 1;
    else risk.low += 1;
  }
  return {
    type: "pie",
    colors: RISK_COLORS,
    rows: [
      { label: "High Risk", value: risk.high },
      { label: "Medium Risk", value: risk.med },
      { label: "Low Risk", value: risk.low },
    ],
    insight: {
      parts: [
        "Miku analysed ",
        { strong: `${pending.length} pending tasks` },
        '. Tasks marked "High Risk" are due within 24 hours. Consider a reminder!',
      ],
      risk: { ...risk, labels: ["High Risk:", "Med Risk:", "Low Risk:"] },
    },
  };
};

export const statsPlan = (stats: readonly GroupStat[], tab: "distribution" | "extensions"): ChartPlan => {
  const extensions = tab === "extensions";
  const rows = stats
    .map((stat) => ({ label: labelOf(stat._id), value: extensions ? stat.extendedTasks : stat.totalTasks }))
    .filter((row) => !extensions || row.value > 0);
  const top = [...rows].sort((left, right) => right.value - left.value)[0];
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  let insight = NO_DATA;
  if (top && extensions) insight = { parts: ["Watch out! ", { strong: top.label }, " requests the most extensions."] };
  else if (top && total > 0) {
    insight = {
      parts: [
        "Miku noticed ",
        { strong: top.label },
        " dominates the workflow, making up ",
        { strong: `${Math.round((top.value / total) * 100)}%` },
        " of tasks here.",
      ],
    };
  }
  return { type: extensions ? "bar" : "doughnut", colors: PALETTE, rows, insight };
};

const strikesOf = (member: Member) => member.strikes ?? 0;

export const strikeRiskPlan = (members: readonly Member[]): ChartPlan => {
  const danger = members.filter((member) => strikesOf(member) >= 2).length;
  const warning = members.filter((member) => strikesOf(member) === 1).length;
  const safe = members.length - danger - warning;
  return {
    type: "pie",
    colors: RISK_COLORS,
    rows: [
      { label: "Danger (2+)", value: danger },
      { label: "Warning (1)", value: warning },
      { label: "Safe (0)", value: safe },
    ],
    insight: {
      parts:
        danger > 0
          ? [{ strong: "Warning!" }, ` Miku found ${danger} member(s) at risk of demotion from strikes.`]
          : ["Amazing! No members are in the danger zone."],
      risk: { high: danger, med: warning, low: safe, labels: ["Danger (2+):", "Warning (1):", "Safe (0):"] },
    },
  };
};

export const strikeSpreadPlan = (members: readonly Member[]): ChartPlan => {
  const counts = new Map<number, number>();
  for (const member of members) counts.set(strikesOf(member), (counts.get(strikesOf(member)) ?? 0) + 1);
  return {
    type: "bar",
    colors: PALETTE,
    rows: [...counts]
      .sort(([left], [right]) => left - right)
      .map(([strikes, count]) => ({ label: `${strikes} Strikes`, value: count })),
    insight: { parts: ["How strikes are spread across the crew. Aim to keep the bars on the left high!"] },
  };
};

export const hiatusPlan = (members: readonly Member[]): ChartPlan => {
  const resting = members.filter((member) => member.isOnHiatus).length;
  return {
    type: "doughnut",
    colors: PALETTE,
    rows: [
      { label: "Active", value: members.length - resting },
      { label: "On Hiatus", value: resting },
    ],
    insight: { parts: ["Right now, Miku sees ", { strong: String(resting) }, " members taking a well-deserved break."] },
  };
};

export const strikeBucketsPlan = (members: readonly Member[]): ChartPlan => {
  const rows = [
    { label: "0 Strikes", value: members.filter((member) => strikesOf(member) === 0).length },
    { label: "1 Strike", value: members.filter((member) => strikesOf(member) === 1).length },
    { label: "2+ Strikes", value: members.filter((member) => strikesOf(member) >= 2).length },
  ];
  const most = [...rows].sort((left, right) => right.value - left.value)[0] as ChartRow;
  return {
    type: "doughnut",
    colors: PALETTE,
    rows,
    insight: { parts: ["Most of the crew have ", { strong: most.label }, ". Good job keeping everyone accountable!"] },
  };
};

export interface TaskTotals {
  readonly totalTasks: number;
  readonly totalExtensions: number;
  readonly completionRate: string;
}

export const taskTotals = (stats: readonly GroupStat[]): TaskTotals => {
  const totalTasks = stats.reduce((sum, stat) => sum + stat.totalTasks, 0);
  const completed = stats.filter((stat) => stat._id === "COMPLETED").reduce((sum, stat) => sum + stat.totalTasks, 0);
  const extensions = stats.reduce((sum, stat) => sum + (stat.avgExtensions || 0) * stat.totalTasks, 0);
  return {
    totalTasks,
    totalExtensions: Math.round(extensions),
    completionRate: totalTasks > 0 ? `${Math.round((completed / totalTasks) * 100)}%` : "0%",
  };
};

export interface MemberTotals {
  readonly activeMembers: number;
  readonly cleanRecords: number;
  readonly usersOnHiatus: number;
  readonly totalStrikes: number;
}

export const memberTotals = (members: readonly Member[]): MemberTotals => ({
  activeMembers: members.length,
  cleanRecords: members.filter((member) => strikesOf(member) === 0).length,
  usersOnHiatus: members.filter((member) => member.isOnHiatus).length,
  totalStrikes: members.reduce((sum, member) => sum + strikesOf(member), 0),
});

export interface MemberFilters {
  readonly isOnHiatus: string;
  readonly hasStrikes: string;
}

export const filterMembers = (members: readonly Member[], { isOnHiatus, hasStrikes }: MemberFilters): Member[] =>
  members.filter(
    (member) =>
      (isOnHiatus === "" || Boolean(member.isOnHiatus) === (isOnHiatus === "true")) &&
      (hasStrikes === "" || strikesOf(member) > 0 === (hasStrikes === "yes")),
  );

export const matchesSearch = (text: string, search: string): boolean => {
  const haystack = text.toLowerCase();
  return search
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => haystack.includes(term));
};
