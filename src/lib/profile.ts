import { defaultFetch, getData, getPage, type Fetcher, type Page } from "./api";
import type {
  HistoryEvent,
  HistoryType,
  Member,
  MemberRequest,
  MemberStats,
  MemberTask,
  Summary,
  TaskStatus,
} from "./types";

export const PAGE_SIZE = 20;

const member = (discordId: string, part: string) => `/users/${encodeURIComponent(discordId)}/${part}`;

export const getSummary = (discordId: string, fetcher: Fetcher = defaultFetch) =>
  getData<Summary>(member(discordId, "summary"), fetcher);

export const getStats = (discordId: string, fetcher: Fetcher = defaultFetch) =>
  getData<MemberStats>(member(discordId, "stats"), fetcher);

export const getRequests = (discordId: string, fetcher: Fetcher = defaultFetch) =>
  getData<MemberRequest[]>(member(discordId, "requests"), fetcher);

export const getTasks = (
  discordId: string,
  status: TaskStatus | null,
  cursor: string | null = null,
  fetcher: Fetcher = defaultFetch,
): Promise<Page<MemberTask>> => {
  const filter = status ? `&status=${status}` : "";
  return getPage<MemberTask>(`${member(discordId, "tasks")}?limit=${PAGE_SIZE}${filter}`, cursor, fetcher);
};

export const getHistory = (
  discordId: string,
  type: HistoryType,
  cursor: string | null = null,
  fetcher: Fetcher = defaultFetch,
): Promise<Page<HistoryEvent>> =>
  getPage<HistoryEvent>(`${member(discordId, "history")}?type=${type}&limit=${PAGE_SIZE}`, cursor, fetcher);

export const searchMembers = (term: string, fetcher: Fetcher = defaultFetch): Promise<Page<Member>> => {
  const search = term.trim();
  const query = search ? `&search=${encodeURIComponent(search)}` : "";
  return getPage<Member>(`/users?limit=${PAGE_SIZE}${query}`, null, fetcher);
};
