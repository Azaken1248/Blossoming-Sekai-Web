export type TaskStatus = "PENDING" | "COMPLETED" | "LATE" | "EXCUSED";

export interface TaskOwner {
  readonly username?: string;
  readonly isOnHiatus?: boolean;
}

export interface Assignment {
  readonly _id: string;
  readonly taskName?: string;
  readonly taskType?: string;
  readonly roleName?: string;
  readonly discordUserId?: string;
  readonly status?: string;
  readonly deadline: string | null;
  readonly pausedAt?: string | null;
  readonly extensionCount?: number;
  readonly hasExtended?: boolean;
  readonly userId?: TaskOwner | null;
}

export interface Member {
  readonly discordId: string;
  readonly username?: string;
  readonly avatarUrl?: string | null;
  readonly strikes?: number;
  readonly isOnHiatus?: boolean;
  readonly isDeboarded?: boolean;
  readonly deboarded_statusMessage?: string;
  readonly joinedAt?: string;
  readonly profileVisibility?: "public" | "private";
}

export interface GroupStat {
  readonly _id: string | boolean | null;
  readonly totalTasks: number;
  readonly avgExtensions: number;
  readonly extendedTasks: number;
  readonly firstRemindersSent: number;
}

export interface Summary {
  readonly discordId: string;
  readonly username?: string;
  readonly avatarUrl?: string | null;
  readonly strikes?: number;
  readonly isOnHiatus?: boolean;
  readonly isDeboarded?: boolean;
  readonly deboarded_at?: string | null;
  readonly deboarded_statusMessage?: string;
  readonly joinedAt?: string;
  readonly roles?: readonly string[];
  readonly actualRoles?: readonly string[];
  readonly topTaskRoles?: readonly string[];
  readonly tasksCompleted?: number;
  readonly totalAssignments?: number;
  readonly mikuDescription?: string;
  readonly isGuildMember?: boolean;
}

export interface MemberTask {
  readonly _id: string;
  readonly taskName: string;
  readonly taskType: string;
  readonly roleName: string;
  readonly status: TaskStatus;
  readonly assignedAt: string | null;
  readonly deadline: string | null;
  readonly pausedAt?: string | null;
  readonly completedAt: string | null;
  readonly extensionCount: number;
  readonly hasExtended: boolean;
}

export interface MonthCount {
  readonly month: string;
  readonly completed: number;
}

export interface RoleCount {
  readonly roleName: string;
  readonly completed: number;
}

export interface MemberStats {
  readonly total: number;
  readonly open: number;
  readonly overdue: number;
  readonly completed: number;
  readonly completedOnTime: number;
  readonly completedLate: number;
  readonly excused: number;
  readonly onTimeRate: number | null;
  readonly extensionsUsed: number;
  readonly monthly: readonly MonthCount[];
  readonly byRole: readonly RoleCount[];
}

export type RequestKind = "submission" | "extension" | "hiatus";
export type RequestState = "open" | "closed" | "expired" | "approved" | "denied";

export interface MemberRequest {
  readonly id: string;
  readonly kind: RequestKind;
  readonly state: RequestState;
  readonly reason: string | null;
  readonly requestedAt: string;
  readonly decidedAt: string | null;
  readonly task: Pick<MemberTask, "_id" | "taskName" | "taskType" | "roleName" | "status"> | null;
}

export type HistoryType = "all" | "strikes" | "hiatus" | "tasks" | "membership";

export interface HistoryEvent {
  readonly _id: string;
  readonly at: string;
  readonly action: string;
  readonly reason: string | null;
  readonly change: Readonly<Record<string, unknown>> | null;
  readonly taskId: string | null;
  readonly taskTitle: string | null;
}
