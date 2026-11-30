import { vi } from "vitest";

export interface Reply {
  readonly status?: number;
  readonly body: unknown;
}

export type Answer = Reply | ((path: string, init?: RequestInit) => Reply);

export interface FakeApi {
  readonly calls: { readonly url: string; readonly init?: RequestInit }[];
}

const API = "https://sekaiapi.azaken.com";

export const page = <T>(data: readonly T[], next: string | null = null) => ({ body: { data, page: { next, limit: 20 } } });
export const one = <T>(data: T) => ({ body: { data } });
export const problem = (status: number, code: string) => ({ status, body: { status, code, title: code } });

export const fakeApi = (routes: Readonly<Record<string, Answer>>): FakeApi => {
  const calls: { url: string; init?: RequestInit }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      calls.push({ url: input, init });
      const path = input.replace(API, "");
      const match = Object.keys(routes)
        .sort((left, right) => right.length - left.length)
        .find((route) => path === route || path.startsWith(`${route}?`) || (route.endsWith("*") && path.startsWith(route.slice(0, -1))));
      if (!match) return new Response(JSON.stringify({ status: 404, code: "NOT_FOUND", title: "No fake" }), { status: 404 });
      const route = routes[match] as Answer;
      const answer = typeof route === "function" ? route(path, init) : route;
      return new Response(JSON.stringify(answer.body), { status: answer.status ?? 200, headers: { "content-type": "application/json" } });
    }),
  );
  return { calls };
};
