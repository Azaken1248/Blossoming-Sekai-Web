import type { Me } from "../lib/auth";
import type { HistoryEvent, MemberRequest, MemberStats, MemberTask, Summary } from "../lib/types";

export const ME_ID = "100000000000000001";
export const OTHER_ID = "100000000000000002";

export const member = (role: Me["role"] = "member", visibility: Me["visibility"] = "private"): Me => ({
  id: ME_ID,
  username: "Miku Fan",
  role,
  csrfToken: "csrf-token",
  visibility,
});

export const summary = (fields: Partial<Summary> = {}): Summary => ({
  discordId: ME_ID,
  username: "Miku Fan",
  avatarUrl: null,
  strikes: 1,
  isOnHiatus: false,
  isDeboarded: false,
  joinedAt: "2026-01-05T00:00:00.000Z",
  actualRoles: ["VA", "Editor"],
  topTaskRoles: ["VA"],
  tasksCompleted: 4,
  mikuDescription: "A steady voice in the Sekai.",
  ...fields,
});

export const stats = (fields: Partial<MemberStats> = {}): MemberStats => ({
  total: 7,
  open: 1,
  overdue: 1,
  completed: 4,
  completedOnTime: 3,
  completedLate: 1,
  excused: 1,
  onTimeRate: 75,
  extensionsUsed: 2,
  monthly: Array.from({ length: 12 }, (_, index) => ({
    month: `2026-${String(index + 1).padStart(2, "0")}`,
    completed: index === 10 ? 3 : index === 11 ? 1 : 0,
  })),
  byRole: [
    { roleName: "VA", completed: 3 },
    { roleName: "Editor", completed: 1 },
  ],
  ...fields,
});

export const task = (id: string, fields: Partial<MemberTask> = {}): MemberTask => ({
  _id: id,
  taskName: `Task ${id}`,
  taskType: "skit",
  roleName: "VA",
  status: "PENDING",
  assignedAt: "2026-11-20T00:00:00.000Z",
  deadline: "2099-01-01T00:00:00.000Z",
  completedAt: null,
  extensionCount: 0,
  hasExtended: false,
  ...fields,
});

export const request = (id: string, fields: Partial<MemberRequest> = {}): MemberRequest => ({
  id,
  kind: "submission",
  state: "open",
  reason: null,
  requestedAt: "2026-11-29T00:00:00.000Z",
  decidedAt: null,
  task: { _id: "t1", taskName: "Morning skit", taskType: "skit", roleName: "VA", status: "PENDING" },
  ...fields,
});

export const event = (id: string, fields: Partial<HistoryEvent> = {}): HistoryEvent => ({
  _id: id,
  at: "2026-11-29T00:00:00.000Z",
  action: "strike.added",
  reason: "Missed the deadline",
  change: { strikes: { from: 0, to: 1 } },
  taskId: null,
  taskTitle: null,
  ...fields,
});
