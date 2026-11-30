import { useState } from "react";
import Card from "../../../components/ui/Card";
import EmptyState from "../../../components/ui/EmptyState";
import Pill from "../../../components/ui/Pill";
import Skeleton from "../../../components/ui/Skeleton";
import { useAsync } from "../../../hooks/useAsync";
import { formatDate, isOpenRequest, REQUEST_KIND, REQUEST_STATE } from "../../../lib/format";
import { getRequests } from "../../../lib/profile";
import type { MemberRequest } from "../../../lib/types";

type Show = "all" | "open" | "closed";

const SHOWS: readonly { readonly value: Show; readonly label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "closed", label: "Closed" },
];

const shown = (show: Show) => (request: MemberRequest) =>
  show === "all" || isOpenRequest(request.state) === (show === "open");

const RequestRow = ({ request }: { readonly request: MemberRequest }) => {
  const kind = REQUEST_KIND[request.kind];
  const state = REQUEST_STATE[request.state];
  return (
    <li className="flex gap-3 rounded-xl border border-(--ctp-surface1) bg-(--ctp-mantle) p-3">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-(--ctp-surface0) text-(--miku-secondary)">
        <i className={kind.icon} aria-hidden="true"></i>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="m-0 min-w-0 truncate font-semibold text-(--ctp-text)">
            {kind.label}
            {request.task && <span className="font-normal text-(--ctp-subtext0)"> · {request.task.taskName || request.task.taskType}</span>}
          </p>
          <Pill tone={state.tone}>{state.label}</Pill>
        </div>
        {request.reason && (
          <p className="m-0 line-clamp-2 text-[0.82rem] italic text-(--ctp-subtext0)">“{request.reason}”</p>
        )}
        <p className="m-0 text-[0.75rem] text-(--ctp-subtext0)">
          Asked {formatDate(request.requestedAt)}
          {request.decidedAt && ` · decided ${formatDate(request.decidedAt)}`}
        </p>
      </div>
    </li>
  );
};

const Requests = ({ discordId }: { readonly discordId: string }) => {
  const [show, setShow] = useState<Show>("all");
  const { data, error, loading } = useAsync(discordId, getRequests);
  const visible = data?.filter(shown(show)) ?? [];
  const openCount = data?.filter((request) => isOpenRequest(request.state)).length ?? 0;
  return (
    <Card
      title="Requests"
      icon="fa-solid fa-inbox"
      actions={
        <div role="group" aria-label="Filter requests" className="flex gap-1 rounded-lg bg-(--ctp-mantle) p-1">
          {SHOWS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={option.value === show}
              onClick={() => setShow(option.value)}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[0.78rem] font-semibold transition-colors ${
                option.value === show ? "bg-(--ctp-surface1) text-(--ctp-text)" : "text-(--ctp-subtext0) hover:text-(--ctp-text)"
              }`}
            >
              {option.label}
              {option.value === "open" && openCount > 0 && ` (${openCount})`}
            </button>
          ))}
        </div>
      }
    >
      {loading && <Skeleton />}
      {Boolean(error) && <EmptyState icon="fa-solid fa-plug-circle-xmark" text="Requests could not be loaded." />}
      {data && visible.length === 0 && (
        <EmptyState
          icon="fa-regular fa-paper-plane"
          text={show === "open" ? "Nothing waiting for a decision." : "No submission, extension or hiatus requests yet."}
        />
      )}
      {visible.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
          {visible.map((request) => (
            <RequestRow key={request.id} request={request} />
          ))}
        </ul>
      )}
    </Card>
  );
};

export default Requests;
