import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { fakeApi, one, problem } from "../test/fakeApi";
import { member } from "../test/fixtures";
import AccountButton from "./AccountButton";
import Navbar from "./Navbar";
import { SITE_NAV } from "./navItems";

const renderNav = () =>
  render(
    <MemoryRouter>
      <Navbar items={SITE_NAV} />
    </MemoryRouter>,
  );

describe("the account menu", () => {
  it("shows a logged-out visitor a login button that leads to their profile", async () => {
    fakeApi({ "/auth/me": problem(401, "LOGIN_REQUIRED") });
    renderNav();
    expect(await screen.findByRole("link", { name: /Log in/ })).toHaveAttribute(
      "href",
      "https://sekaiapi.azaken.com/auth/discord/login?return=%2Fme",
    );
    expect(screen.queryByRole("link", { name: /Analytics/ })).not.toBeInTheDocument();
  });

  it("shows the logged-in member's Discord picture, and their name, role and links in a menu", async () => {
    fakeApi({ "/auth/me": one({ ...member("staff"), avatarUrl: "https://cdn.discordapp.com/avatars/1/a.png" }) });
    renderNav();
    const button = await screen.findByRole("button", { name: "Account: Miku Fan" });
    expect(button.querySelector("img")).toHaveAttribute("src", "https://cdn.discordapp.com/avatars/1/a.png");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("link", { name: /Analytics/ })).toBeInTheDocument();
    await userEvent.click(button);
    const menu = screen.getByRole("menu");
    expect(menu).toHaveTextContent("Miku Fan");
    expect(menu).toHaveTextContent("Staff");
    expect(screen.getByRole("menuitem", { name: /My profile/ })).toHaveAttribute("href", "/me");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await userEvent.click(button);
    await userEvent.click(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("falls back to an initials picture, and closes when a link is followed", async () => {
    fakeApi({ "/auth/me": one(member()) });
    const followed = vi.fn();
    render(
      <MemoryRouter>
        <AccountButton onNavigate={followed} />
      </MemoryRouter>,
    );
    const button = await screen.findByRole("button", { name: "Account: Miku Fan" });
    expect(button.querySelector("img")?.getAttribute("src")).toContain("api.dicebear.com");
    await userEvent.click(button);
    expect(screen.getByRole("menu")).toHaveTextContent("Member");
    await userEvent.click(screen.getByRole("menuitem", { name: /My profile/ }));
    expect(followed).toHaveBeenCalledOnce();
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("logs out with the CSRF token and goes home", async () => {
    const api = fakeApi({ "/auth/me": one(member()), "/auth/logout": { status: 204, body: null } });
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    render(
      <MemoryRouter>
        <AccountButton />
      </MemoryRouter>,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Account: Miku Fan" }));
    await userEvent.click(screen.getByRole("menuitem", { name: /Log out/ }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("/"));
    const out = api.calls.find(({ url }) => url.endsWith("/auth/logout"));
    expect(out?.init).toMatchObject({ method: "POST", headers: { "x-csrf-token": "csrf-token" } });
  });
});
