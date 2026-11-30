import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { formatDate } from "../../../lib/format";
import type { Assignment, Member } from "../../../lib/types";
import { StatusBadge, StrikeBadges } from "./Badges";

interface Common {
  readonly searchTerm: string;
  readonly onSearchChange: (term: string) => void;
  readonly hasMore?: boolean;
  readonly isLoadingMore?: boolean;
  readonly onLoadMore?: () => void;
}

type DataTableProps =
  | (Common & { readonly mode: "assignments"; readonly rows: readonly Assignment[] })
  | (Common & { readonly mode: "users"; readonly rows: readonly Member[] });

interface Column<T> {
  readonly label: string;
  readonly cell: (row: T) => ReactNode;
}

const ownerOf = (task: Assignment) => (
  <span className="inline-flex items-center gap-2">
    {task.userId?.username || task.discordUserId || "Unknown"}
    {task.userId?.isOnHiatus && (
      <span className="whitespace-nowrap rounded-full border border-(--ctp-surface1) bg-(--ctp-surface2) px-1.5 py-0.5 text-[0.7rem] text-(--ctp-text)">
        <i className="fa-solid fa-bed" aria-hidden="true"></i> Zzz
      </span>
    )}
  </span>
);

const TASK_COLUMNS: readonly Column<Assignment>[] = [
  { label: "Task Type", cell: (task) => task.taskType || "N/A" },
  { label: "Role", cell: (task) => task.roleName || "N/A" },
  { label: "User", cell: ownerOf },
  { label: "Status", cell: (task) => <StatusBadge status={task.status ?? ""} /> },
  { label: "Deadline", cell: (task) => formatDate(task.deadline) },
  { label: "Ext.", cell: (task) => task.extensionCount ?? 0 },
];

const MEMBER_COLUMNS: readonly Column<Member>[] = [
  {
    label: "Username",
    cell: (member) => (
      <Link to={`/profile/${encodeURIComponent(member.discordId)}`} className="font-semibold text-(--ctp-text) hover:text-(--miku-primary)">
        {member.username || "Unknown"}
      </Link>
    ),
  },
  { label: "Discord ID", cell: (member) => member.discordId },
  { label: "Strikes", cell: (member) => <StrikeBadges count={member.strikes ?? 0} /> },
  { label: "Hiatus Status", cell: (member) => <StatusBadge status={member.isOnHiatus ? "EXCUSED" : "COMPLETED"} /> },
  { label: "Join Date", cell: (member) => formatDate(member.joinedAt) },
];

const Rows = <T,>({ rows, columns, keyOf }: { readonly rows: readonly T[]; readonly columns: readonly Column<T>[]; readonly keyOf: (row: T) => string }) =>
  rows.length === 0 ? (
    <p className="rounded-xl border border-dashed border-(--ctp-surface2) p-6 text-center text-(--ctp-subtext0)">No matching records found. Miku is sad.</p>
  ) : (
    <>
      <ul className="m-0 flex list-none flex-col gap-3 p-0 lg:hidden">
        {rows.map((row) => (
          <li key={keyOf(row)} className="rounded-xl border border-(--ctp-surface1) bg-(--ctp-mantle) p-3">
            <dl className="m-0 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[0.85rem]">
              {columns.map((column) => (
                <div key={column.label} className="contents">
                  <dt className="font-bold uppercase tracking-wide text-[0.72rem] text-(--miku-secondary)">{column.label}</dt>
                  <dd className="m-0 min-w-0 break-words text-(--ctp-text)">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full border-collapse text-left font-mono">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.label} scope="col" className="bg-(--ctp-surface1) p-4 text-[0.8rem] font-bold uppercase tracking-wider text-(--miku-secondary)">
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={keyOf(row)} className="border-b border-(--ctp-surface1) transition-colors last:border-0 hover:bg-(--ctp-mantle)">
                {columns.map((column) => (
                  <td key={column.label} className="p-4 text-[0.9rem] text-(--ctp-subtext0)">
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );

export const DataTable = (props: DataTableProps) => {
  const { searchTerm, onSearchChange, hasMore = false, isLoadingMore = false, onLoadMore } = props;
  const isTasks = props.mode === "assignments";
  return (
    <section className="rounded-2xl border border-(--ctp-surface1) bg-(--ctp-surface0) p-4 sm:p-6">
      <div className="mb-5 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h3 className="m-0 text-[1.15rem] font-bold text-(--miku-primary) sm:text-[1.3rem]">
          <i className={`${isTasks ? "fa-solid fa-database" : "fa-solid fa-users-viewfinder"} mr-2`} aria-hidden="true"></i>
          {isTasks ? "Assignment Data" : "User Roster"}
        </h3>
        <div className="relative w-full sm:max-w-87.5">
          <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-(--ctp-subtext0)" aria-hidden="true"></i>
          <input
            type="search"
            aria-label="Search the table"
            placeholder="Super Search anything..."
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            className="w-full rounded-lg border border-(--ctp-surface2) bg-(--ctp-mantle) py-3 pl-10 pr-4 text-(--ctp-text) outline-none transition-colors focus:border-(--miku-primary)"
          />
        </div>
      </div>

      {props.mode === "assignments" ? (
        <Rows rows={props.rows} columns={TASK_COLUMNS} keyOf={(task) => task._id} />
      ) : (
        <Rows rows={props.rows} columns={MEMBER_COLUMNS} keyOf={(member) => member.discordId} />
      )}

      {hasMore && onLoadMore && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            className="cursor-pointer rounded-lg border border-(--ctp-surface2) bg-(--ctp-mantle) px-6 py-3 font-bold text-(--miku-primary) transition-colors hover:border-(--miku-primary) disabled:opacity-60"
          >
            {isLoadingMore ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </section>
  );
};
