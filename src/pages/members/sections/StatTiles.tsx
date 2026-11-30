import { percent } from "../../../lib/format";
import type { MemberStats } from "../../../lib/types";

interface Tile {
  readonly label: string;
  readonly value: string;
  readonly note: string;
  readonly icon: string;
  readonly accent: string;
}

const tilesOf = (stats: MemberStats, strikes: number): readonly Tile[] => [
  {
    label: "Completed",
    value: String(stats.completed),
    note: `of ${stats.total} assigned`,
    icon: "fa-solid fa-circle-check",
    accent: "text-(--ctp-green) bg-[rgba(166,227,161,0.12)]",
  },
  {
    label: "On time",
    value: percent(stats.onTimeRate),
    note: `${stats.completedOnTime} on time, ${stats.completedLate} late`,
    icon: "fa-solid fa-stopwatch",
    accent: "text-(--miku-primary) bg-[rgba(148,226,213,0.12)]",
  },
  {
    label: "In progress",
    value: String(stats.open),
    note: "open tasks",
    icon: "fa-solid fa-person-running",
    accent: "text-(--ctp-sky) bg-[rgba(137,220,235,0.12)]",
  },
  {
    label: "Overdue",
    value: String(stats.overdue),
    note: "past their deadline",
    icon: "fa-solid fa-clock",
    accent: "text-(--ctp-red) bg-[rgba(243,139,168,0.12)]",
  },
  {
    label: "Extensions",
    value: String(stats.extensionsUsed),
    note: "used in total",
    icon: "fa-solid fa-hourglass-half",
    accent: "text-(--ctp-yellow) bg-[rgba(249,226,175,0.12)]",
  },
  {
    label: "Strikes",
    value: `${strikes}/3`,
    note: strikes === 0 ? "clean record" : "a finished task removes one",
    icon: "fa-solid fa-gavel",
    accent: "text-(--miku-secondary) bg-[rgba(245,194,231,0.12)]",
  },
];

const StatTiles = ({ stats, strikes }: { readonly stats: MemberStats; readonly strikes: number }) => (
  <ul aria-label="Stats" className="m-0 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 xl:grid-cols-6">
    {tilesOf(stats, strikes).map((tile) => (
      <li
        key={tile.label}
        className="flex min-w-0 flex-col gap-2 rounded-2xl border border-(--ctp-surface1) bg-(--ctp-surface0) p-3 transition-colors hover:border-(--miku-secondary) sm:p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-[0.78rem] font-bold uppercase tracking-wide text-(--ctp-subtext0)">
            {tile.label}
          </span>
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tile.accent}`}>
            <i className={tile.icon} aria-hidden="true"></i>
          </span>
        </div>
        <span className="font-mono text-[1.6rem] font-extrabold leading-none text-(--ctp-text)">{tile.value}</span>
        <span className="line-clamp-2 text-[0.75rem] leading-snug text-(--ctp-subtext0)">{tile.note}</span>
      </li>
    ))}
  </ul>
);

export default StatTiles;
