import { describe, expect, it } from "vitest";
import { ApiProblem } from "./api";
import { getMe, loginOutcome, loginUrl, logout, setVisibility, type Me } from "./auth";

const json = (body: unknown, status = 200, statusText = "") =>
  new Response(JSON.stringify(body), { status, statusText, headers: { "content-type": "application/json" } });

const recorder = (answers: Response[]) => {
  const calls: [string, RequestInit | undefined][] = [];
  const fetcher = async (url: string, init?: RequestInit) => {
    calls.push([url, init]);
    return answers.shift() as Response;
  };
  return { calls, fetcher };
};

const ME: Me = { id: "1", username: "Member One", role: "member", csrfToken: "tok", visibility: "private" };

describe("logging in", () => {
  it("sends the browser to the API login, coming back to the same page", () => {
    expect(loginUrl("/profile/1?x=1")).toBe(
      "https://sekaiapi.azaken.com/auth/discord/login?return=%2Fprofile%2F1%3Fx%3D1",
    );
  });

  it("explains what came back from a failed login, and nothing else", () => {
    expect(loginOutcome("?login=denied")).toMatch(/^Only onboarded Blossoming Sekai crew can log in/);
    expect(loginOutcome("?login=unavailable")).toMatch(/could not check the server/);
    expect(loginOutcome("?login=failed")).toBe("Logging in did not work. Please try again.");
    expect(loginOutcome("?login=cancelled")).toBe("Login was cancelled.");
    expect(loginOutcome("?login=other")).toBeNull();
    expect(loginOutcome("")).toBeNull();
  });
});

describe("getMe", () => {
  it("returns who is logged in, sending the cookie", async () => {
    const { calls, fetcher } = recorder([json({ data: ME })]);
    expect(await getMe(fetcher)).toEqual(ME);
    expect(calls).toEqual([["https://sekaiapi.azaken.com/auth/me", { credentials: "include" }]]);
  });

  it("returns nobody when no one is logged in or login is not set up", async () => {
    expect(await getMe(recorder([json({ code: "LOGIN_REQUIRED" }, 401)]).fetcher)).toBeNull();
    expect(await getMe(recorder([json({ code: "LOGIN_DISABLED" }, 503)]).fetcher)).toBeNull();
  });

  it("throws any other failure as a problem", async () => {
    const problem = { status: 500, code: "INTERNAL", title: "Something went wrong on our side" };
    await expect(getMe(recorder([json(problem, 500)]).fetcher)).rejects.toMatchObject({ problem });
    await expect(getMe(recorder([new Response("<html>", { status: 502, statusText: "Bad Gateway" })]).fetcher)).rejects.toMatchObject({
      problem: { status: 502, code: "UNKNOWN", title: "Bad Gateway" },
    });
    await expect(getMe(recorder([new Response("", { status: 500 })]).fetcher)).rejects.toMatchObject({
      problem: { title: "Request failed" },
    });
  });

  it("uses the browser fetch by default", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = async () => json({ code: "LOGIN_REQUIRED" }, 401);
    try {
      expect(await getMe()).toBeNull();
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe("changes made while logged in", () => {
  it("logs out with the CSRF token", async () => {
    const { calls, fetcher } = recorder([new Response(null, { status: 204 })]);
    await logout(ME, fetcher);
    expect(calls).toEqual([
      ["https://sekaiapi.azaken.com/auth/logout", { method: "POST", headers: { "x-csrf-token": "tok" }, credentials: "include" }],
    ]);
  });

  it("sets the member's own profile visibility, as JSON with the CSRF token", async () => {
    const { calls, fetcher } = recorder([json({ data: { visibility: "public" } })]);
    expect(await setVisibility(ME, "public", fetcher)).toBe("public");
    expect(calls).toEqual([
      [
        "https://sekaiapi.azaken.com/api/v1/me/visibility",
        {
          method: "PUT",
          headers: { "content-type": "application/json", "x-csrf-token": "tok" },
          body: '{"visibility":"public"}',
          credentials: "include",
        },
      ],
    ]);
  });

  it("throws a refusal as a problem", async () => {
    const problem = { status: 403, code: "CSRF_FAILED", title: "Request not trusted" };
    const error = await setVisibility(ME, "private", recorder([json(problem, 403)]).fetcher).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiProblem);
    expect((error as ApiProblem).problem).toEqual(problem);
  });

  it("uses the browser fetch by default, sending the method, headers and body it was given", async () => {
    const original = globalThis.fetch;
    const sent: (RequestInit | undefined)[] = [];
    globalThis.fetch = async (_url: string | URL | Request, init?: RequestInit) => {
      sent.push(init);
      return new Response(null, { status: 204 });
    };
    try {
      await expect(logout(ME)).resolves.toBeUndefined();
      globalThis.fetch = async (_url: string | URL | Request, init?: RequestInit) => {
        sent.push(init);
        return json({ data: { visibility: "private" } });
      };
      expect(await setVisibility(ME, "private")).toBe("private");
    } finally {
      globalThis.fetch = original;
    }
    expect(sent).toEqual([
      { method: "POST", headers: { "x-csrf-token": "tok" }, credentials: "include" },
      {
        method: "PUT",
        headers: { "content-type": "application/json", "x-csrf-token": "tok" },
        body: '{"visibility":"private"}',
        credentials: "include",
      },
    ]);
  });
});
