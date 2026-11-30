import iconHome from "../assets/PNG 1.png";
import iconFeatures from "../assets/PNG 2.png";
import iconCommands from "../assets/PNG 5.png";
import iconSetup from "../assets/PNG 7.png";
import iconAnalytics from "../assets/PNG 6.png";
import iconMembers from "../assets/PNG 10.png";
import type { Me } from "../lib/auth";

export interface NavItem {
  readonly label: string;
  readonly href: string;
  readonly iconSrc?: string;
  readonly iconClass?: string;
  readonly staffOnly?: boolean;
  readonly loggedInOnly?: boolean;
}

export const HOME_NAV: readonly NavItem[] = [
  { label: "Home", href: "/", iconSrc: iconHome },
  { label: "Features", href: "#features", iconSrc: iconFeatures },
  { label: "Commands", href: "#commands", iconSrc: iconCommands },
  { label: "Setup", href: "#setup", iconSrc: iconSetup },
  { label: "Analytics", href: "/analytics", iconSrc: iconAnalytics, staffOnly: true },
  { label: "My profile", href: "/me", iconSrc: iconMembers, loggedInOnly: true },
];

export const SITE_NAV: readonly NavItem[] = [
  { label: "Home", href: "/", iconClass: "fa-solid fa-house" },
  { label: "Analytics", href: "/analytics", iconClass: "fa-solid fa-chart-pie", staffOnly: true },
  { label: "My profile", href: "/me", iconClass: "fa-solid fa-id-badge", loggedInOnly: true },
];

export const visibleTo = (items: readonly NavItem[], me: Me | null): NavItem[] =>
  items.filter((item) => (!item.staffOnly || me?.role === "staff") && (!item.loggedInOnly || me !== null));

export const isCurrent = (href: string, pathname: string, section: string): boolean => {
  if (href === "/") return pathname === "/";
  if (href === "/me") return pathname === "/me" || pathname.startsWith("/profile");
  if (href.startsWith("/")) return pathname.startsWith(href);
  return href === `#${section}`;
};
