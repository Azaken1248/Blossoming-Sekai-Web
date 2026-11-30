import type { ReactNode } from "react";
import Pill from "../../../components/ui/Pill";
import { avatarOf, flairOf, quoteOf } from "../../../lib/flair";
import { formatDate } from "../../../lib/format";
import type { Summary } from "../../../lib/types";

const MAX_STRIKES = 3;

interface ProfileHeaderProps {
  readonly summary: Summary;
  readonly own: boolean;
  readonly side?: ReactNode;
}

const statusPill = (summary: Summary) => {
  if (summary.isDeboarded) return <Pill tone="muted" icon="fa-solid fa-passport">Moved on</Pill>;
  if (summary.isOnHiatus) return <Pill tone="info" icon="fa-solid fa-moon">On hiatus</Pill>;
  return <Pill tone="good" icon="fa-solid fa-star">Active</Pill>;
};

const strikePill = (strikes: number) =>
  strikes > 0 ? (
    <Pill tone="bad" icon="fa-solid fa-triangle-exclamation">
      {strikes} of {MAX_STRIKES} strikes
    </Pill>
  ) : (
    <Pill tone="good" icon="fa-solid fa-shield-heart">Clean record</Pill>
  );

const ProfileHeader = ({ summary, own, side }: ProfileHeaderProps) => {
  const name = summary.username || "Unknown member";
  const roles = summary.actualRoles?.length ? summary.actualRoles : (summary.roles ?? []);
  return (
    <section
      aria-label="Profile"
      className="relative overflow-hidden rounded-2xl border border-(--ctp-surface1) bg-(--ctp-surface0) p-4 sm:p-6"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(148,226,213,0.16),transparent_55%),radial-gradient(ellipse_at_top_right,rgba(245,194,231,0.1),transparent_50%)]" />
      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
          <img
            src={avatarOf(summary.discordId, summary.avatarUrl)}
            alt=""
            className="h-20 w-20 shrink-0 rounded-2xl border-2 border-(--miku-primary) bg-(--ctp-mantle) object-cover shadow-[0_0_20px_var(--glow-color)] sm:h-24 sm:w-24"
          />
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="m-0 truncate text-[1.5rem] font-extrabold leading-tight text-(--ctp-text) sm:text-[1.9rem]">
                {name}
              </h1>
              {flairOf(summary.discordId).map((flair) => (
                <span
                  key={flair.label}
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.7rem] font-extrabold uppercase tracking-wide ${flair.className}`}
                >
                  <i className={flair.icon} aria-hidden="true"></i> {flair.label}
                </span>
              ))}
            </div>
            <p className="m-0 font-mono text-[0.8rem] text-(--ctp-subtext0)">@{summary.discordId}</p>
            <div className="flex flex-wrap gap-2">
              {statusPill(summary)}
              {strikePill(summary.strikes ?? 0)}
              {own && <Pill tone="info" icon="fa-solid fa-user">This is you</Pill>}
            </div>
            {roles.length > 0 && (
              <ul aria-label="Roles" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
                {roles.map((role) => (
                  <li
                    key={role}
                    className="rounded-full border border-(--ctp-surface2) bg-(--ctp-surface1) px-2.5 py-0.5 text-[0.75rem] text-(--ctp-text)"
                  >
                    {role}
                  </li>
                ))}
              </ul>
            )}
            <blockquote className="m-0 flex gap-2 rounded-lg border border-dashed border-(--miku-secondary) bg-(--ctp-mantle) px-3 py-2 text-[0.88rem] italic text-(--ctp-text)">
              <i className="fa-solid fa-quote-left mt-1 text-(--miku-secondary)" aria-hidden="true"></i>
              <span>
                {summary.isDeboarded
                  ? summary.deboarded_statusMessage || "✨ ~Scouted in a different SEKAI~ ✨"
                  : quoteOf(summary.discordId, summary.mikuDescription, name)}
              </span>
            </blockquote>
            <p className="m-0 text-[0.8rem] text-(--ctp-subtext0)">
              <i className="fa-regular fa-calendar mr-1.5" aria-hidden="true"></i>
              Joined {formatDate(summary.joinedAt)}
            </p>
          </div>
        </div>
        {side}
      </div>
    </section>
  );
};

export default ProfileHeader;
