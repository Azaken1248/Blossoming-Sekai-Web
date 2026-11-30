import type { Page, Route } from "@playwright/test";
import type { Me } from "../src/lib/auth";
import { event, ME_ID, member, OTHER_ID, request, stats, summary, task } from "../src/test/fixtures";

const API = "https://sekaiapi.azaken.com";

type Body = { readonly status?: number; readonly body: unknown };
export type Routes = Readonly<Record<string, Body | ((url: URL, route: Route) => Body)>>;

export interface Calls {
  readonly list: { readonly method: string; readonly path: string; readonly headers: Record<string, string> }[];
}

export const data = <T>(value: T): Body => ({ body: { data: value } });
export const page = <T>(items: readonly T[], next: string | null = null): Body => ({ body: { data: items, page: { next, limit: 20 } } });
export const refused = (status: number, code: string): Body => ({ status, body: { status, code, title: code } });

const cors = (origin: string) => ({
  "access-control-allow-origin": origin,
  "access-control-allow-credentials": "true",
  "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
  "access-control-allow-headers": "Content-Type,x-csrf-token",
});

export const mockApi = async (page_: Page, routes: Routes): Promise<Calls> => {
  const calls: Calls = { list: [] };
  await page_.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === "localhost") return route.continue();
    if (url.origin !== API) return route.abort();
    const origin = req.headers()["origin"] ?? "http://localhost:4173";
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors(origin) });
    calls.list.push({ method: req.method(), path: url.pathname, headers: req.headers() });
    const key = Object.keys(routes)
      .sort((left, right) => right.length - left.length)
      .find((path) => url.pathname === path);
    const found = key ? routes[key] : undefined;
    const answer = typeof found === "function" ? found(url, route) : (found ?? refused(404, "NOT_FOUND"));
    return route.fulfill({
      status: answer.status ?? 200,
      contentType: "application/json",
      headers: cors(origin),
      body: JSON.stringify(answer.body),
    });
  });
  return calls;
};

export const loggedIn = (me: Me | null): Routes => ({ "/auth/me": me ? data(me) : refused(401, "LOGIN_REQUIRED") });

export const profileRoutes = (id: string, name = "Miku Fan"): Routes => ({
  [`/api/v1/users/${id}/summary`]: data(summary({ discordId: id, username: name })),
  [`/api/v1/users/${id}/stats`]: data(stats()),
  [`/api/v1/users/${id}/tasks`]: (url) => {
    const status = url.searchParams.get("status");
    if (status === "LATE") return page([task("late", { taskName: "Chorus harmonies", status: "LATE", deadline: "2020-01-01T00:00:00.000Z", extensionCount: 1 })]);
    if (status === "PENDING") return page([task("open", { taskName: "Verse two recording" })]);
    return page(
      Array.from({ length: 6 }, (_, index) =>
        task(`h${index}`, {
          taskName: `Episode ${index + 1} voice lines with a rather long descriptive title`,
          status: index % 3 === 0 ? "COMPLETED" : "PENDING",
          completedAt: index % 3 === 0 ? "2026-11-10T00:00:00.000Z" : null,
        }),
      ),
      "next",
    );
  },
  [`/api/v1/users/${id}/requests`]: data([
    request("r1", { task: { _id: "open", taskName: "Verse two recording", taskType: "skit", roleName: "VA", status: "PENDING" } }),
    request("r2", { kind: "extension", state: "approved", reason: "School exams this week, need two more days", decidedAt: "2026-11-30T00:00:00.000Z" }),
    request("r3", { kind: "hiatus", state: "denied", task: null, reason: "Family trip" }),
  ]),
  [`/api/v1/users/${id}/history`]: (url) =>
    url.searchParams.get("type") === "hiatus"
      ? page([event("h1", { action: "hiatus.ended", reason: null, change: null })])
      : page([event("s1")]),
});

export { ME_ID, OTHER_ID, member };

export const noHorizontalScroll = (page_: Page) =>
  page_.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
