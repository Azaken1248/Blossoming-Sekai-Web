import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { fakeApi, one, page, problem } from "../../test/fakeApi";
import { member } from "../../test/fixtures";
import Analytics from "./Analytics";

const charts = vi.hoisted(() => ({ drawn: [] as unknown[], destroyed: 0 }));

vi.mock("chart.js/auto", () => ({
  default: class {
    constructor(_canvas: unknown, config: unknown) {
      charts.drawn.push(config);
    }
    destroy() {
      charts.destroyed += 1;
    }
  },
}));

const renderAnalytics = () =>
  render(
    <MemoryRouter initialEntries={["/analytics"]}>
      <Analytics />
    </MemoryRouter>,
  );

const STATS = [
  { _id: "COMPLETED", totalTasks: 6, avgExtensions: 0.5, extendedTasks: 2, firstRemindersSent: 0 },
  { _id: "PENDING", totalTasks: 2, avgExtensions: 0, extendedTasks: 0, firstRemindersSent: 0 },
];

const MEMBERS = [
  { discordId: "1", username: "Len", strikes: 0, isOnHiatus: false, joinedAt: "2026-01-02T00:00:00.000Z" },
  { discordId: "2", username: "Rin", strikes: 2, isOnHiatus: true },
];

const staffApi = () =>
  fakeApi({
    "/auth/me": one(member("staff")),
    "/api/v1/analytics/assignments": (path) =>
      path.includes("cursor=")
        ? page([{ _id: "a2", taskType: "art", roleName: "Artist", status: "COMPLETED", deadline: "2026-12-02T00:00:00.000Z" }])
        : page(
            [
              {
                _id: "a1",
                taskType: "skit",
                roleName: "VA",
                status: "PENDING",
                deadline: "2026-12-01T00:00:00.000Z",
                extensionCount: 1,
                userId: { username: "Len", isOnHiatus: true },
              },
            ],
            "more",
          ),
    "/api/v1/analytics/users": page(MEMBERS),
    "/api/v1/analytics/stats": one(STATS),
  });

describe("analytics", () => {
  it("asks someone logged out to log in, without loading any data", async () => {
    const api = fakeApi({ "/auth/me": problem(401, "LOGIN_REQUIRED") });
    renderAnalytics();
    expect(await screen.findByRole("heading", { name: "Log in to see this" })).toBeInTheDocument();
    expect(api.calls.map(({ url }) => url)).toEqual(["https://sekaiapi.azaken.com/auth/me"]);
  });

  it("tells a member it is for managers and owners, without loading any data", async () => {
    const api = fakeApi({ "/auth/me": one(member()) });
    renderAnalytics();
    expect(await screen.findByRole("heading", { name: "Managers and owners only" })).toBeInTheDocument();
    expect(api.calls).toHaveLength(1);
    expect(screen.queryByRole("link", { name: /Analytics/ })).not.toBeInTheDocument();
  });

  it("shows staff the totals, the chart with Miku's insight, and the task table", async () => {
    staffApi();
    renderAnalytics();
    expect(await screen.findByText("Miku's Analysis Engine")).toBeInTheDocument();
    expect(screen.getByText("75%", { selector: "h4" })).toBeInTheDocument();
    expect(await screen.findByText("COMPLETED", { selector: "b" })).toBeInTheDocument();
    expect(screen.getByText("75%", { selector: "b" })).toBeInTheDocument();
    await waitFor(() => expect(charts.drawn.length).toBeGreaterThan(0));
    expect(screen.getAllByText("Len").length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole("button", { name: "Load more" }));
    expect((await screen.findAllByText("Artist")).length).toBeGreaterThan(0);
    expect(screen.getByRole("link", { name: /Analytics/ })).toBeInTheDocument();
  });

  it("switches to the roster, filters it, and searches it", async () => {
    staffApi();
    renderAnalytics();
    await userEvent.click(await screen.findByRole("button", { name: /Users/ }));
    expect(await screen.findByText("User Roster")).toBeInTheDocument();
    const roster = screen.getByText("User Roster").closest("section") as HTMLElement;
    expect(within(roster).getAllByRole("link", { name: "Rin" }).length).toBeGreaterThan(0);
    await userEvent.selectOptions(screen.getByRole("combobox", { name: /Has Strikes/ }), "yes");
    await userEvent.click(screen.getByRole("button", { name: /Apply Filters/ }));
    expect(within(roster).queryAllByRole("link", { name: "Len" })).toHaveLength(0);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await userEvent.type(within(roster).getByRole("searchbox", { name: "Search the table" }), "len");
    expect(within(roster).queryAllByRole("link", { name: "Rin" })).toHaveLength(0);
    expect(within(roster).getAllByRole("link", { name: "Len" }).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByRole("button", { name: "Ban Risk Radar" }));
    expect(await screen.findByText("Danger (2+):")).toBeInTheDocument();
  });

  it("says when analytics could not be loaded", async () => {
    fakeApi({ "/auth/me": one(member("staff")), "/api/v1/analytics/assignments": problem(500, "INTERNAL") });
    renderAnalytics();
    expect(await screen.findByText(/Analytics could not be loaded/)).toBeInTheDocument();
  });
});
