import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { fakeApi, one, page, problem, type Answer } from "../../test/fakeApi";
import { event, ME_ID, member, OTHER_ID, request, stats, summary, task } from "../../test/fixtures";
import Profile from "./Profile";

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/me" element={<Profile />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/profile/:idWithExtension" element={<Profile />} />
      </Routes>
    </MemoryRouter>,
  );

const memberRoutes = (id: string, extra: Record<string, Answer> = {}): Record<string, Answer> => ({
  [`/api/v1/users/${id}/summary`]: one(summary({ discordId: id })),
  [`/api/v1/users/${id}/stats`]: one(stats()),
  [`/api/v1/users/${id}/tasks`]: (path) => {
    if (path.includes("status=LATE")) return page([task("late", { status: "LATE", deadline: "2020-01-01T00:00:00.000Z", extensionCount: 1 })]);
    if (path.includes("status=PENDING"))
      return page([task("open"), task("paused", { deadline: null, pausedAt: "2026-11-30T00:00:00.000Z" })]);
    if (path.includes("status=COMPLETED")) return page([task("done", { status: "COMPLETED", completedAt: "2026-11-01T00:00:00.000Z" })]);
    if (path.includes("cursor=next")) return page([task("older", { status: "EXCUSED" })]);
    return page([task("open"), task("done", { status: "COMPLETED", completedAt: "2026-11-01T00:00:00.000Z" })], "next");
  },
  [`/api/v1/users/${id}/requests`]: one([
    request("r1"),
    request("r2", { kind: "extension", state: "approved", reason: "Exams", decidedAt: "2026-11-30T00:00:00.000Z" }),
    request("r3", { kind: "hiatus", state: "expired", task: null, reason: "Trip" }),
  ]),
  [`/api/v1/users/${id}/history`]: (path) =>
    path.includes("type=hiatus")
      ? page([event("h1", { action: "hiatus.started", reason: "Exams", change: null })])
      : page([event("s1")]),
  ...extra,
});

describe("a profile", () => {
  it("is your own when you open /me, with everything about you and the visibility switch", async () => {
    fakeApi({ "/auth/me": one(member()), ...memberRoutes(ME_ID) });
    renderAt("/me");

    expect(await screen.findByRole("heading", { level: 1, name: "Miku Fan" })).toBeInTheDocument();
    expect(screen.getByText("This is you")).toBeInTheDocument();
    expect(screen.getByText("1 of 3 strikes")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Private/ })).toHaveAttribute("aria-checked", "true");

    const tiles = screen.getByRole("list", { name: "Stats" });
    expect(within(tiles).getByText("75%")).toBeInTheDocument();
    expect(within(tiles).getByText("3 on time, 1 late")).toBeInTheDocument();

    const current = screen.getByRole("region", { name: "Current tasks" });
    expect(await within(current).findByText("Task late")).toBeInTheDocument();
    expect(within(current).getByText(/overdue$/)).toBeInTheDocument();
    expect(within(current).getByText(/1 extension used/)).toBeInTheDocument();
    expect(within(current).getByText(/^due in/)).toBeInTheDocument();
    expect(within(current).getByText("Task paused")).toBeInTheDocument();
    expect(within(current).getByText("paused (on hiatus)")).toBeInTheDocument();

    const requests = screen.getByRole("region", { name: "Requests" });
    expect(await within(requests).findByText("Approved")).toBeInTheDocument();
    expect(within(requests).getByText("“Exams”")).toBeInTheDocument();
    expect(within(requests).getByText("Expired")).toBeInTheDocument();

    const hiatus = screen.getByRole("region", { name: "Hiatus" });
    expect(await within(hiatus).findByText("Hiatus started")).toBeInTheDocument();
    const strikes = screen.getByRole("region", { name: "Strikes" });
    expect(await within(strikes).findByText("Missed the deadline")).toBeInTheDocument();
    expect(within(strikes).getByRole("meter", { name: "Strikes" })).toHaveAttribute("aria-valuenow", "1");

    expect(screen.getByRole("region", { name: "Progression" })).toHaveTextContent("4 completed in the last 12 months");
    expect(screen.getByRole("combobox", { name: "Find a member" })).toBeInTheDocument();
  });

  it("saves the visibility you choose with the CSRF token", async () => {
    const api = fakeApi({
      "/auth/me": one(member()),
      "/api/v1/me/visibility": one({ visibility: "public" }),
      ...memberRoutes(ME_ID),
    });
    renderAt(`/profile/${ME_ID}`);
    await userEvent.click(await screen.findByRole("radio", { name: /Public/ }));
    await waitFor(() => expect(screen.getByRole("radio", { name: /Public/ })).toHaveAttribute("aria-checked", "true"));
    const saved = api.calls.find(({ url }) => url.endsWith("/api/v1/me/visibility"));
    expect(saved?.init?.method).toBe("PUT");
    expect(saved?.init?.headers).toMatchObject({ "x-csrf-token": "csrf-token" });
    expect(screen.getByText("Anyone with the link can see your profile.")).toBeInTheDocument();
  });

  it("says so when the visibility could not be saved", async () => {
    fakeApi({ "/auth/me": one(member()), "/api/v1/me/visibility": problem(403, "CSRF_FAILED"), ...memberRoutes(ME_ID) });
    renderAt(`/profile/${ME_ID}`);
    await userEvent.click(await screen.findByRole("radio", { name: /Public/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That did not save");
    expect(screen.getByRole("radio", { name: /Private/ })).toHaveAttribute("aria-checked", "true");
  });

  it("filters and pages the task history", async () => {
    const api = fakeApi({ "/auth/me": one(member()), ...memberRoutes(ME_ID) });
    renderAt(`/profile/${ME_ID}`);
    const history = await screen.findByRole("region", { name: "Task history" });
    await userEvent.click(await within(history).findByRole("button", { name: "Show more" }));
    expect(await within(history).findByText("Task older")).toBeInTheDocument();
    expect(within(history).queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
    await userEvent.click(within(history).getByRole("button", { name: "Completed" }));
    await waitFor(() => expect(within(history).queryByText("Task older")).not.toBeInTheDocument());
    expect(within(history).getByText("Task done")).toBeInTheDocument();
    expect(api.calls.some(({ url }) => url.includes("tasks?limit=20&status=COMPLETED"))).toBe(true);
  });

  it("shows only open or only closed requests when asked", async () => {
    fakeApi({ "/auth/me": one(member()), ...memberRoutes(ME_ID) });
    renderAt(`/profile/${ME_ID}`);
    const requests = await screen.findByRole("region", { name: "Requests" });
    await within(requests).findByText("Approved");
    await userEvent.click(within(requests).getByRole("button", { name: "Open (1)" }));
    expect(within(requests).queryByText("Approved")).not.toBeInTheDocument();
    expect(within(requests).getByText("Open", { selector: "span" })).toBeInTheDocument();
    await userEvent.click(within(requests).getByRole("button", { name: "Closed" }));
    expect(within(requests).getByText("Approved")).toBeInTheDocument();
    expect(within(requests).getAllByRole("listitem")).toHaveLength(2);
  });

  it("shows someone else's profile without the switch, and finds members by search", async () => {
    fakeApi({
      "/auth/me": one(member()),
      ...memberRoutes(ME_ID),
      ...memberRoutes(OTHER_ID, { [`/api/v1/users/${OTHER_ID}/summary`]: one(summary({ discordId: OTHER_ID, username: "Len" })) }),
      "/api/v1/users": page([
        { discordId: OTHER_ID, username: "Len", profileVisibility: "public" },
        { discordId: "100000000000000003", username: "Rin", profileVisibility: "private" },
      ]),
    });
    renderAt(`/profile/${ME_ID}`);
    const search = await screen.findByRole("combobox", { name: "Find a member" });
    await userEvent.type(search, "len");
    const results = await screen.findByRole("listbox", { name: "Members" });
    expect(await within(results).findByText("Rin")).toBeInTheDocument();
    expect(within(results).getByText("Private")).toBeInTheDocument();
    await userEvent.click(within(results).getByText("Len"));
    expect(await screen.findByRole("heading", { level: 1, name: "Len" })).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    expect(screen.queryByText("This is you")).not.toBeInTheDocument();
  });

  it("sends an old card image link to the profile itself", async () => {
    const api = fakeApi({ "/auth/me": one(member()), ...memberRoutes(ME_ID) });
    renderAt(`/profile/${ME_ID}.png`);
    expect(await screen.findByRole("heading", { level: 1, name: "Miku Fan" })).toBeInTheDocument();
    expect(api.calls.some(({ url }) => url.includes(".png"))).toBe(false);
  });

  it("says a private profile is private", async () => {
    fakeApi({ "/auth/me": one(member()), [`/api/v1/users/${OTHER_ID}/summary`]: problem(403, "PROFILE_PRIVATE") });
    renderAt(`/profile/${OTHER_ID}`);
    expect(await screen.findByRole("heading", { name: "This profile is private" })).toBeInTheDocument();
  });

  it("asks someone logged out to log in, with no search", async () => {
    fakeApi({ "/auth/me": problem(401, "LOGIN_REQUIRED") });
    renderAt("/me");
    expect(await screen.findByRole("heading", { name: "Log in to see this" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Log in with Discord/ })).toHaveAttribute(
      "href",
      "https://sekaiapi.azaken.com/auth/discord/login?return=%2Fme",
    );
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("says when no member has that id, or the profile could not load", async () => {
    fakeApi({ "/auth/me": problem(401, "LOGIN_REQUIRED"), [`/api/v1/users/${OTHER_ID}/summary`]: problem(404, "NOT_FOUND") });
    renderAt(`/profile/${OTHER_ID}`);
    expect(await screen.findByText("No member has that ID.")).toBeInTheDocument();
  });

  it("shows requests and history without a gap or a quote when the API hides their reasons", async () => {
    fakeApi({
      "/auth/me": problem(401, "LOGIN_REQUIRED"),
      ...memberRoutes(OTHER_ID, {
        [`/api/v1/users/${OTHER_ID}/requests`]: one([request("r1", { kind: "hiatus", state: "approved", task: null, reason: null })]),
        [`/api/v1/users/${OTHER_ID}/history`]: page([event("s1", { reason: null }), event("t1", { action: "task.excused", reason: null, change: null })]),
      }),
    });
    renderAt(`/profile/${OTHER_ID}`);
    const requests = await screen.findByRole("region", { name: "Requests" });
    expect(await within(requests).findByText("Hiatus")).toBeInTheDocument();
    expect(within(requests).queryByText(/“/)).not.toBeInTheDocument();
    expect((await screen.findAllByText("Strike added")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText("Task closed")).length).toBeGreaterThan(0);
    expect(screen.queryByText(/null|Missed the deadline/)).not.toBeInTheDocument();
  });

  it("says when the profile could not load for another reason", async () => {
    fakeApi({ "/auth/me": problem(401, "LOGIN_REQUIRED"), [`/api/v1/users/${OTHER_ID}/summary`]: problem(500, "INTERNAL") });
    renderAt(`/profile/${OTHER_ID}`);
    expect(await screen.findByText("This profile could not be loaded. Please try again.")).toBeInTheDocument();
  });

  it("shows a member who has moved on, and empty sections for someone new", async () => {
    fakeApi({
      "/auth/me": problem(401, "LOGIN_REQUIRED"),
      ...memberRoutes(OTHER_ID, {
        [`/api/v1/users/${OTHER_ID}/summary`]: one(
          summary({ discordId: OTHER_ID, isDeboarded: true, deboarded_statusMessage: "Off to new stages", strikes: 0 }),
        ),
        [`/api/v1/users/${OTHER_ID}/stats`]: one(stats({ completed: 0, byRole: [], onTimeRate: null })),
        [`/api/v1/users/${OTHER_ID}/tasks`]: page([]),
        [`/api/v1/users/${OTHER_ID}/requests`]: one([]),
        [`/api/v1/users/${OTHER_ID}/history`]: page([]),
      }),
    });
    renderAt(`/profile/${OTHER_ID}`);
    expect(await screen.findByText("Moved on")).toBeInTheDocument();
    expect(screen.getAllByText("Off to new stages").length).toBeGreaterThan(0);
    expect(screen.getByText("Clean record")).toBeInTheDocument();
    expect(await screen.findByText("No open tasks right now.")).toBeInTheDocument();
    expect(screen.getByText(/Nothing completed yet/)).toBeInTheDocument();
    expect(await screen.findByText("No submission, extension or hiatus requests yet.")).toBeInTheDocument();
    expect(await screen.findByText("No strikes recorded.")).toBeInTheDocument();
    expect(screen.getByText("—", { selector: "span" })).toBeInTheDocument();
  });
});
