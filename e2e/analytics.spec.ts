import { expect, test } from "@playwright/test";
import { data, loggedIn, member, mockApi, noHorizontalScroll, page as pageOf } from "./api";

const staffData = {
  "/api/v1/analytics/assignments": pageOf([
    { _id: "a1", taskType: "skit", roleName: "VA", status: "PENDING", deadline: "2026-12-05T00:00:00.000Z", userId: { username: "Len" } },
    { _id: "a2", taskType: "mix", roleName: "Mixer", status: "COMPLETED", deadline: "2026-11-05T00:00:00.000Z", userId: { username: "Rin" } },
  ]),
  "/api/v1/analytics/users": pageOf([{ discordId: "1", username: "Len", strikes: 0 }]),
  "/api/v1/analytics/stats": data([{ _id: "COMPLETED", totalTasks: 3, avgExtensions: 0, extendedTasks: 0, firstRemindersSent: 0 }]),
};

test.describe("analytics", () => {
  test("is locked for members, without the nav link", async ({ page }) => {
    const calls = await mockApi(page, loggedIn(member()));
    await page.goto("/analytics");
    await expect(page.getByRole("heading", { name: "Managers and owners only" })).toBeVisible();
    expect(calls.list.map((call) => call.path)).toEqual(["/auth/me"]);
    expect(await noHorizontalScroll(page)).toBe(true);
  });

  test("is locked for someone logged out", async ({ page }) => {
    await mockApi(page, loggedIn(null));
    await page.goto("/analytics");
    await expect(page.getByRole("heading", { name: "Log in to see this" })).toBeVisible();
  });

  test("opens for staff, with the table as cards on small screens", async ({ page }, info) => {
    await mockApi(page, { ...loggedIn(member("staff")), ...staffData });
    await page.goto("/analytics");
    await expect(page.getByText("Miku's Analysis Engine")).toBeVisible();
    await expect(page.locator("canvas")).toBeVisible();
    const table = page.getByRole("table");
    if (info.project.name === "desktop") await expect(table).toBeVisible();
    else await expect(table).toBeHidden();
    await expect(page.getByText("Rin").filter({ visible: true })).toBeVisible();
    expect(await noHorizontalScroll(page)).toBe(true);
  });
});
