import { useState } from "react";
import Card from "../../../components/ui/Card";
import EmptyState from "../../../components/ui/EmptyState";
import Pill from "../../../components/ui/Pill";
import Skeleton from "../../../components/ui/Skeleton";
import { useAsync } from "../../../hooks/useAsync";
import { deadlineText, formatDate, TASK_STATUS } from "../../../lib/format";
import { getTasks } from "../../../lib/profile";
import type { MemberTask, TaskStatus } from "../../../lib/types";

const titleOf = (task: MemberTask) => task.taskName || task.taskType;

const loadOpen = async (discordId: string): Promise<MemberTask[]> => {
  const [late, pending] = await Promise.all([getTasks(discordId, "LATE"), getTasks(discordId, "PENDING")]);
  return [...late.items, ...pending.items];
};

export const OpenTasks = ({ discordId }: { readonly discordId: string }) => {
  const [now] = useState(() => new Date());
  const { data, error, loading } = useAsync(discordId, loadOpen);
  return (
    <Card title="Current tasks" icon="fa-solid fa-list-check">
      {loading && <Skeleton />}
      {Boolean(error) && <EmptyState icon="fa-solid fa-plug-circle-xmark" text="Tasks could not be loaded." />}
      {data && data.length === 0 && <EmptyState icon="fa-solid fa-mug-hot" text="No open tasks right now." />}
      {data && data.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {data.map((task) => {
            const due = deadlineText(task.deadline, now);
            return (
              <li
                key={task._id}
                className="flex flex-col gap-2 rounded-xl border border-(--ctp-surface1) bg-(--ctp-mantle) p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="m-0 truncate font-semibold text-(--ctp-text)">{titleOf(task)}</p>
                  <p className="m-0 text-[0.8rem] text-(--ctp-subtext0)">
                    {task.roleName} · assigned {formatDate(task.assignedAt)}
                    {task.extensionCount > 0 && ` · ${task.extensionCount} extension${task.extensionCount === 1 ? "" : "s"} used`}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Pill tone={due.tone} icon="fa-regular fa-clock">
                    {due.text}
                  </Pill>
                  <span className="font-mono text-[0.75rem] text-(--ctp-subtext0)">{formatDate(task.deadline)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
};

const FILTERS: readonly { readonly value: TaskStatus | null; readonly label: string }[] = [
  { value: null, label: "All" },
  { value: "COMPLETED", label: "Completed" },
  { value: "PENDING", label: "In progress" },
  { value: "LATE", label: "Overdue" },
  { value: "EXCUSED", label: "Excused" },
];

const SEPARATOR = "|";

const loadFirst = (key: string) => {
  const [discordId = "", status = ""] = key.split(SEPARATOR);
  return getTasks(discordId, (status || null) as TaskStatus | null);
};

interface More {
  readonly key: string;
  readonly items: readonly MemberTask[];
  readonly next: string | null;
}

const TaskRow = ({ task }: { readonly task: MemberTask }) => {
  const status = TASK_STATUS[task.status];
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-(--ctp-surface1) py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_8rem_8rem_auto]">
      <div className="min-w-0">
        <p className="m-0 truncate font-semibold text-(--ctp-text)">{titleOf(task)}</p>
        <p className="m-0 truncate text-[0.78rem] text-(--ctp-subtext0)">{task.roleName}</p>
      </div>
      <span className="col-start-1 text-[0.78rem] text-(--ctp-subtext0) sm:col-start-auto">
        <span className="sm:hidden">Due </span>
        {formatDate(task.deadline)}
      </span>
      <span className="hidden text-[0.78rem] text-(--ctp-subtext0) sm:inline">
        {task.completedAt ? `Done ${formatDate(task.completedAt)}` : "—"}
      </span>
      <span className="col-start-2 row-start-1 justify-self-end sm:col-start-auto sm:row-start-auto">
        <Pill tone={status.tone}>{status.label}</Pill>
      </span>
    </li>
  );
};

export const TaskHistory = ({ discordId }: { readonly discordId: string }) => {
  const [status, setStatus] = useState<TaskStatus | null>(null);
  const [more, setMore] = useState<More | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const key = [discordId, status ?? ""].join(SEPARATOR);
  const first = useAsync(key, loadFirst);
  const extra = more?.key === key ? more : null;
  const items = [...(first.data?.items ?? []), ...(extra?.items ?? [])];
  const next = extra ? extra.next : (first.data?.next ?? null);

  const loadMore = async () => {
    if (!next) return;
    setLoadingMore(true);
    try {
      const page = await getTasks(discordId, status, next);
      setMore({ key, items: [...(extra?.items ?? []), ...page.items], next: page.next });
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <Card
      title="Task history"
      icon="fa-solid fa-clock-rotate-left"
      actions={
        <div role="group" aria-label="Filter tasks" className="flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => (
            <button
              key={filter.label}
              type="button"
              aria-pressed={filter.value === status}
              onClick={() => setStatus(filter.value)}
              className={`cursor-pointer rounded-full border px-3 py-1 text-[0.78rem] font-semibold transition-colors ${
                filter.value === status
                  ? "border-(--miku-primary) bg-[rgba(148,226,213,0.15)] text-(--miku-primary)"
                  : "border-(--ctp-surface2) bg-(--ctp-mantle) text-(--ctp-subtext0) hover:text-(--ctp-text)"
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
      }
    >
      {first.loading && <Skeleton lines={4} />}
      {Boolean(first.error) && <EmptyState icon="fa-solid fa-plug-circle-xmark" text="Tasks could not be loaded." />}
      {first.data && items.length === 0 && <EmptyState icon="fa-solid fa-inbox" text="No tasks here yet." />}
      {items.length > 0 && (
        <ul className="m-0 list-none p-0">
          {items.map((task) => (
            <TaskRow key={task._id} task={task} />
          ))}
        </ul>
      )}
      {next && (
        <button
          type="button"
          onClick={() => void loadMore()}
          disabled={loadingMore}
          className="mt-4 w-full cursor-pointer rounded-lg border border-(--ctp-surface2) bg-(--ctp-mantle) py-2.5 font-semibold text-(--miku-primary) transition-colors hover:border-(--miku-primary) disabled:opacity-60"
        >
          {loadingMore ? "Loading…" : "Show more"}
        </button>
      )}
    </Card>
  );
};
