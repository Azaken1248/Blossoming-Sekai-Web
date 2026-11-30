export const API_ORIGIN = "https://sekaiapi.azaken.com";
export const API = `${API_ORIGIN}/api/v1`;

export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;

export const defaultFetch: Fetcher = (url, init = {}) => fetch(url, { ...init, credentials: "include" });

export interface Problem {
  readonly status: number;
  readonly code: string;
  readonly title: string;
  readonly detail?: string;
  readonly requestId?: string;
}

export class ApiProblem extends Error {
  readonly problem: Problem;

  constructor(problem: Problem) {
    super(problem.detail ?? problem.title);
    this.name = "ApiProblem";
    this.problem = problem;
  }
}

export interface Page<T> {
  readonly items: T[];
  readonly next: string | null;
}

const MAX_PAGES = 50;

const withCursor = (path: string, cursor: string | null) =>
  cursor === null
    ? path
    : `${path}${path.includes("?") ? "&" : "?"}cursor=${encodeURIComponent(cursor)}`;

const read = async (path: string, fetcher: Fetcher) => {
  const response = await fetcher(`${API}${path}`);
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiProblem(
      body && typeof body.code === "string"
        ? body
        : {
            status: response.status,
            code: "UNKNOWN",
            title: response.statusText || "Request failed",
          },
    );
  }
  return body;
};

export const getData = async <T>(
  path: string,
  fetcher: Fetcher = defaultFetch,
): Promise<T> => (await read(path, fetcher)).data as T;

export const getPage = async <T>(
  path: string,
  cursor: string | null = null,
  fetcher: Fetcher = defaultFetch,
): Promise<Page<T>> => {
  const body = await read(withCursor(path, cursor), fetcher);
  return { items: body.data as T[], next: body.page?.next ?? null };
};

export const getAll = async <T>(
  path: string,
  fetcher: Fetcher = defaultFetch,
): Promise<T[]> => {
  const items: T[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const next: Page<T> = await getPage<T>(path, cursor, fetcher);
    items.push(...next.items);
    if (next.next === null) return items;
    cursor = next.next;
  }
  throw new ApiProblem({
    status: 0,
    code: "TOO_MANY_PAGES",
    title: `Stopped after ${MAX_PAGES} pages`,
  });
};

export const memberUrl = (discordId: string, suffix = "") =>
  `${API}/users/${encodeURIComponent(discordId)}${suffix}`;

export type Refusal = "login" | "private" | "staff";

export const refusalOf = (error: unknown): Refusal | null => {
  if (!(error instanceof ApiProblem)) return null;
  if (error.problem.status === 401) return "login";
  if (error.problem.code === "PROFILE_PRIVATE") return "private";
  return error.problem.status === 403 ? "staff" : null;
};
