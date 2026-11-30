import Card from "../../../components/ui/Card";
import EmptyState from "../../../components/ui/EmptyState";
import { monthLabel } from "../../../lib/format";
import type { MemberStats } from "../../../lib/types";

const MonthBars = ({ monthly }: { readonly monthly: MemberStats["monthly"] }) => {
  const most = Math.max(1, ...monthly.map(({ completed }) => completed));
  const total = monthly.reduce((sum, { completed }) => sum + completed, 0);
  return (
    <figure className="m-0">
      <figcaption className="mb-3 text-[0.85rem] text-(--ctp-subtext0)">
        {total} completed in the last 12 months
      </figcaption>
      <div className="flex h-44 items-end gap-1 sm:gap-2" aria-hidden="true">
        {monthly.map(({ month, completed }) => (
          <div key={month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[0.7rem] font-bold text-(--ctp-text)">{completed > 0 ? completed : ""}</span>
            <div
              className={`w-full max-w-9 rounded-t-md ${completed > 0 ? "bg-[linear-gradient(180deg,var(--miku-primary),rgba(148,226,213,0.35))]" : "bg-(--ctp-surface1)"}`}
              style={{ height: `${Math.max(4, (completed / most) * 100)}%` }}
            />
            <span className="text-[0.62rem] uppercase text-(--ctp-subtext0) sm:text-[0.7rem]">{monthLabel(month)}</span>
          </div>
        ))}
      </div>
      <ul className="sr-only">
        {monthly.map(({ month, completed }) => (
          <li key={month}>
            {monthLabel(month)} {month.slice(0, 4)}: {completed} completed
          </li>
        ))}
      </ul>
    </figure>
  );
};

const RoleBars = ({ byRole }: { readonly byRole: MemberStats["byRole"] }) => {
  const total = byRole.reduce((sum, { completed }) => sum + completed, 0);
  return (
    <ul aria-label="Completed work by role" className="m-0 flex list-none flex-col gap-3 p-0">
      {byRole.map(({ roleName, completed }) => {
        const share = Math.round((completed / total) * 100);
        return (
          <li key={roleName} className="flex flex-col gap-1">
            <div className="flex justify-between gap-2 text-[0.85rem]">
              <span className="truncate font-semibold text-(--ctp-text)">{roleName || "Other"}</span>
              <span className="shrink-0 font-mono text-(--ctp-subtext0)">
                {completed} · {share}%
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-(--ctp-surface1)">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,var(--miku-secondary),var(--miku-primary))]"
                style={{ width: `${share}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
};

const Progression = ({ stats }: { readonly stats: MemberStats }) => (
  <Card title="Progression" icon="fa-solid fa-chart-column">
    {stats.completed === 0 ? (
      <EmptyState icon="fa-solid fa-seedling" text="Nothing completed yet. The first finished task shows up here." />
    ) : (
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <MonthBars monthly={stats.monthly} />
        <div>
          <h3 className="mb-3 mt-0 text-[0.85rem] font-bold uppercase tracking-wide text-(--ctp-subtext0)">By role</h3>
          <RoleBars byRole={stats.byRole} />
        </div>
      </div>
    )}
  </Card>
);

export default Progression;
