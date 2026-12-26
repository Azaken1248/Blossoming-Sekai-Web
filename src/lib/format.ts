import type { HistoryEvent, RequestKind, RequestState, TaskStatus } from "./types";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export type Tone = "good" | "warn" | "bad" | "info" | "muted";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

const span = (ms: number) => {
  const days = Math.floor(ms / DAY);
  if (days >= 1) return plural(days, "day");
  return plural(Math.max(1, Math.floor(ms / HOUR)), "hour");
};

export const deadlineText = (deadline: string | null, now: Date): { readonly text: string; readonly tone: Tone } => {
  if (deadline === null) return { text: "paused (on hiatus)", tone: "muted" };
  const left = new Date(deadline).getTime() - now.getTime();
  if (left < 0) return { text: `${span(-left)} overdue`, tone: "bad" };
  return { text: `due in ${span(left)}`, tone: left < 2 * DAY ? "warn" : "good" };
};

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

export const formatDate = (value: string | null | undefined): string =>
  value ? DATE.format(new Date(value)) : "—";

export const monthLabel = (month: string): string => MONTH.format(new Date(`${month}-01T00:00:00Z`));

export const percent = (value: number | null): string => (value === null ? "—" : `${value}%`);

export const TASK_STATUS: Readonly<Record<TaskStatus, { readonly label: string; readonly tone: Tone }>> = {
  PENDING: { label: "In progress", tone: "info" },
  LATE: { label: "Overdue", tone: "bad" },
  COMPLETED: { label: "Completed", tone: "good" },
  EXCUSED: { label: "Excused", tone: "muted" },
};

export const REQUEST_KIND: Readonly<Record<RequestKind, { readonly label: string; readonly icon: string }>> = {
  submission: { label: "Submission", icon: "fa-solid fa-paper-plane" },
  extension: { label: "Extension", icon: "fa-solid fa-hourglass-half" },
  hiatus: { label: "Hiatus", icon: "fa-solid fa-bed" },
};

export const REQUEST_STATE: Readonly<Record<RequestState, { readonly label: string; readonly tone: Tone }>> = {
  open: { label: "Open", tone: "warn" },
  approved: { label: "Approved", tone: "good" },
  denied: { label: "Denied", tone: "bad" },
  closed: { label: "Closed", tone: "muted" },
  expired: { label: "Expired", tone: "muted" },
};

export const isOpenRequest = (state: RequestState): boolean => state === "open";

const HISTORY_LABEL: Readonly<Record<string, string>> = {
  "strike.added": "Strike added",
  "strike.removed": "Strike removed",
  "strike.forgiven": "Strike forgiven for finished work",
  "hiatus.started": "Hiatus started",
  "hiatus.denied": "Hiatus request denied",
  "hiatus.ended": "Back from hiatus",
  "task.assigned": "Task assigned",
  "task.removed": "Task removed",
  "task.completed": "Task completed",
  "task.excused": "Task closed",
  "task.extended": "Deadline extended",
  "submission.approved": "Submission approved",
  "submission.denied": "Submission sent back",
  "extension.approved": "Extension approved",
  "extension.denied": "Extension denied",
  "member.onboarded": "Joined the crew",
  "member.reactivated": "Welcomed back",
  "member.deboarded": "Moved on",
  "member.demoted": "Roles removed after three strikes",
};

const HISTORY_TONE: Readonly<Record<string, Tone>> = {
  "strike.added": "bad",
  "strike.removed": "good",
  "strike.forgiven": "good",
  "hiatus.denied": "bad",
  "submission.denied": "bad",
  "extension.denied": "bad",
  "member.demoted": "bad",
  "task.completed": "good",
  "task.excused": "muted",
  "submission.approved": "good",
  "extension.approved": "good",
};

const strikeMove = (change: HistoryEvent["change"]): string | null => {
  const strikes = change?.["strikes"] as { readonly from?: unknown; readonly to?: unknown } | undefined;
  return typeof strikes?.from === "number" && typeof strikes.to === "number"
    ? `${strikes.from} → ${strikes.to} strikes`
    : null;
};

export const describeEvent = (
  event: HistoryEvent,
): { readonly title: string; readonly detail: string | null; readonly tone: Tone } => ({
  title: HISTORY_LABEL[event.action] ?? event.action,
  detail: [event.taskTitle, strikeMove(event.change)].filter(Boolean).join(" · ") || null,
  tone: HISTORY_TONE[event.action] ?? "info",
});

export const TONE_CLASS: Readonly<Record<Tone, string>> = {
  good: "bg-[rgba(166,227,161,0.12)] text-(--ctp-green) border-[rgba(166,227,161,0.35)]",
  warn: "bg-[rgba(249,226,175,0.12)] text-(--ctp-yellow) border-[rgba(249,226,175,0.35)]",
  bad: "bg-[rgba(243,139,168,0.12)] text-(--ctp-red) border-[rgba(243,139,168,0.35)]",
  info: "bg-[rgba(137,220,235,0.12)] text-(--ctp-sky) border-[rgba(137,220,235,0.35)]",
  muted: "bg-(--ctp-surface1) text-(--ctp-subtext0) border-(--ctp-surface2)",
};
