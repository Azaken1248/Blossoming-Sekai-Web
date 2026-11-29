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
  readonly deadline: string;
  readonly extensionCount?: number;
  readonly hasExtended?: boolean;
  readonly userId?: TaskOwner | null;
}

export interface Member {
  readonly discordId: string;
  readonly username?: string;
  readonly strikes?: number;
  readonly isOnHiatus?: boolean;
  readonly joinedAt?: string;
  readonly createdAt?: string;
}

export interface GroupStat {
  readonly _id: string | boolean | null;
  readonly totalTasks: number;
  readonly avgExtensions: number;
  readonly extendedTasks: number;
  readonly firstRemindersSent: number;
}

export type Summary = Readonly<Record<string, unknown>>;
