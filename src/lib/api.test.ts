import { describe, expect, it } from "vitest";
import { API, API_ORIGIN, ApiProblem, getAll, getData, getPage, memberUrl, refusalOf } from "./api";

const json = (body: unknown, status = 200, statusText = "") =>
  new Response(JSON.stringify(body), { status, statusText, headers: { "content-type": "application/json" } });

const recorder = (answers: Response[]) => {
  const urls: string[] = [];
  const fetcher = async (url: string) => {
    urls.push(url);
    const next = answers.shift();
    if (!next) throw new Error("no more answers");
    return next;
  };
  return { urls, fetcher };
};

describe("addresses", () => {
  it("points at version 1 of the API", () => {
    expect(API_ORIGIN).toBe("https://sekaiapi.azaken.com");
    expect(API).toBe("https://sekaiapi.azaken.com/api/v1");
    expect(memberUrl("1 2")).toBe("https://sekaiapi.azaken.com/api/v1/users/1%202");
    expect(memberUrl("1", "/share")).toBe("https://sekaiapi.azaken.com/api/v1/users/1/share");
  });
});

describe("getData", () => {
  it("returns the data of an answer", async () => {
    const { urls, fetcher } = recorder([json({ data: { discordId: "1" } })]);
    expect(await getData("/users/1", fetcher)).toEqual({ discordId: "1" });
    expect(urls).toEqual(["https://sekaiapi.azaken.com/api/v1/users/1"]);
  });

  it("throws the problem the API answered", async () => {
    const problem = { status: 404, code: "NOT_FOUND", title: "Member not found", requestId: "r1" };
    const { fetcher } = recorder([json(problem, 404)]);
    const error = await getData("/users/9", fetcher).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiProblem);
    expect((error as ApiProblem).problem).toEqual(problem);
    expect((error as ApiProblem).message).toBe("Member not found");
    expect((error as ApiProblem).name).toBe("ApiProblem");
  });

  it("prefers the problem detail as the message", async () => {
    const { fetcher } = recorder([json({ status: 400, code: "BAD_QUERY", title: "Query not valid", detail: "bad sort" }, 400)]);
    await expect(getData("/x", fetcher)).rejects.toThrow("bad sort");
  });

  it("describes a failure that is not a problem body", async () => {
    const { fetcher } = recorder([
      new Response("<h1>Bad gateway</h1>", { status: 502, statusText: "Bad Gateway" }),
      json({ error: "old shape" }, 500),
    ]);
    await expect(getData("/x", fetcher)).rejects.toMatchObject({
      problem: { status: 502, code: "UNKNOWN", title: "Bad Gateway" },
    });
    await expect(getData("/x", fetcher)).rejects.toMatchObject({
      problem: { status: 500, code: "UNKNOWN", title: "Request failed" },
    });
  });

  it("uses the browser fetch by default", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => json({ data: 7 });
    try {
      expect(await getData("/x")).toBe(7);
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe("pages", () => {
  it("reads one page and its next cursor, adding the cursor to any query", async () => {
    const { urls, fetcher } = recorder([
      json({ data: [1, 2], page: { next: "c/1", limit: 2 } }),
      json({ data: [3], page: { next: null, limit: 2 } }),
      json({ data: [4] }),
    ]);
    expect(await getPage("/users?limit=2", null, fetcher)).toEqual({ items: [1, 2], next: "c/1" });
    expect(await getPage("/users?limit=2", "c/1", fetcher)).toEqual({ items: [3], next: null });
    expect(await getPage("/users", "c", fetcher)).toEqual({ items: [4], next: null });
    expect(urls).toEqual([
      "https://sekaiapi.azaken.com/api/v1/users?limit=2",
      "https://sekaiapi.azaken.com/api/v1/users?limit=2&cursor=c%2F1",
      "https://sekaiapi.azaken.com/api/v1/users?cursor=c",
    ]);
  });

  it("follows every cursor to the end", async () => {
    const { urls, fetcher } = recorder([
      json({ data: ["a"], page: { next: "1", limit: 1 } }),
      json({ data: ["b"], page: { next: "2", limit: 1 } }),
      json({ data: [], page: { next: null, limit: 1 } }),
    ]);
    expect(await getAll("/analytics/users?limit=1", fetcher)).toEqual(["a", "b"]);
    expect(urls).toHaveLength(3);
  });

  it("stops after fifty pages rather than loop for ever", async () => {
    const fetcher = async () => json({ data: ["x"], page: { next: "again", limit: 1 } });
    await expect(getAll("/loop", fetcher)).rejects.toMatchObject({ problem: { code: "TOO_MANY_PAGES" } });
  });

  it("uses the browser fetch by default", async () => {
    const original = globalThis.fetch;
    const inits: (RequestInit | undefined)[] = [];
    globalThis.fetch = async (_url: string | URL | Request, init?: RequestInit) => {
      inits.push(init);
      return json({ data: [1], page: { next: null, limit: 1 } });
    };
    try {
      expect(await getPage("/x")).toEqual({ items: [1], next: null });
      expect(await getAll("/x")).toEqual([1]);
      expect(inits).toEqual([{ credentials: "include" }, { credentials: "include" }]);
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe("refusalOf", () => {
  const problem = (status: number, code: string) => new ApiProblem({ status, code, title: "t" });

  it("tells a login prompt, a private profile and a staff-only page apart", () => {
    expect(refusalOf(problem(401, "LOGIN_REQUIRED"))).toBe("login");
    expect(refusalOf(problem(401, "UNAUTHORIZED"))).toBe("login");
    expect(refusalOf(problem(403, "PROFILE_PRIVATE"))).toBe("private");
    expect(refusalOf(problem(403, "STAFF_ONLY"))).toBe("staff");
    expect(refusalOf(problem(403, "SCOPE_MISSING"))).toBe("staff");
  });

  it("leaves every other failure alone", () => {
    expect(refusalOf(problem(404, "NOT_FOUND"))).toBeNull();
    expect(refusalOf(problem(500, "INTERNAL"))).toBeNull();
    expect(refusalOf(new Error("offline"))).toBeNull();
  });
});
