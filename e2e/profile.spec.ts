import { expect, test } from "@playwright/test";
import { data, loggedIn, ME_ID, member, mockApi, noHorizontalScroll, OTHER_ID, profileRoutes, refused } from "./api";

test.describe("profile", () => {
  test("logging in lands on your own profile, with every section and no sideways scrolling", async ({ page }) => {
    await mockApi(page, { ...loggedIn(member()), ...profileRoutes(ME_ID) });
    await page.goto("/me");
    await expect(page).toHaveURL(new RegExp(`/profile/${ME_ID}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Miku Fan" })).toBeVisible();
    await expect(page.getByText("This is you")).toBeVisible();
    for (const section of ["Current tasks", "Progression", "Task history", "Requests", "Hiatus", "Strikes", "ID card"]) {
      await expect(page.getByRole("region", { name: section })).toBeVisible();
    }
    await expect(page.getByText("Chorus harmonies")).toBeVisible();
    await expect(page.getByText("School exams this week", { exact: false })).toBeVisible();
    await expect(page.getByRole("radio", { name: /Private/ })).toHaveAttribute("aria-checked", "true");
    expect(await noHorizontalScroll(page)).toBe(true);
  });

  test("switching your profile to public sends the CSRF token", async ({ page }) => {
    const calls = await mockApi(page, {
      ...loggedIn(member()),
      ...profileRoutes(ME_ID),
      "/api/v1/me/visibility": data({ visibility: "public" }),
    });
    await page.goto(`/profile/${ME_ID}`);
    await page.getByRole("radio", { name: /Public/ }).click();
    await expect(page.getByRole("radio", { name: /Public/ })).toHaveAttribute("aria-checked", "true");
    const saved = calls.list.find((call) => call.path === "/api/v1/me/visibility");
    expect(saved?.method).toBe("PUT");
    expect(saved?.headers["x-csrf-token"]).toBe("csrf-token");
  });

  test("a private profile says so, and a logged-out visitor gets no search", async ({ page }) => {
    await mockApi(page, { ...loggedIn(null), [`/api/v1/users/${OTHER_ID}/summary`]: refused(401, "LOGIN_REQUIRED") });
    await page.goto(`/profile/${OTHER_ID}`);
    await expect(page.getByRole("heading", { name: "Log in to see this" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Log in with Discord/ })).toHaveAttribute(
      "href",
      `https://sekaiapi.azaken.com/auth/discord/login?return=${encodeURIComponent(`/profile/${OTHER_ID}`)}`,
    );
    await expect(page.getByRole("combobox", { name: "Find a member" })).toHaveCount(0);
    expect(await noHorizontalScroll(page)).toBe(true);
  });

  test("a member opening someone's private profile is told it is private", async ({ page }) => {
    await mockApi(page, { ...loggedIn(member()), [`/api/v1/users/${OTHER_ID}/summary`]: refused(403, "PROFILE_PRIVATE") });
    await page.goto(`/profile/${OTHER_ID}`);
    await expect(page.getByRole("heading", { name: "This profile is private" })).toBeVisible();
  });

  test("members find each other by search, private ones marked", async ({ page }) => {
    await mockApi(page, {
      ...loggedIn(member()),
      ...profileRoutes(ME_ID),
      ...profileRoutes(OTHER_ID, "Len"),
      "/api/v1/users": {
        body: {
          data: [
            { discordId: OTHER_ID, username: "Len", profileVisibility: "public" },
            { discordId: "100000000000000003", username: "Rin", profileVisibility: "private" },
          ],
          page: { next: null, limit: 20 },
        },
      },
    });
    await page.goto(`/profile/${ME_ID}`);
    await page.getByRole("combobox", { name: "Find a member" }).fill("l");
    const results = page.getByRole("listbox", { name: "Members" });
    await expect(results.getByText("Private")).toBeVisible();
    await results.getByText("Len").click();
    await expect(page.getByRole("heading", { level: 1, name: "Len" })).toBeVisible();
    await expect(page.getByRole("radiogroup")).toHaveCount(0);
  });
});
