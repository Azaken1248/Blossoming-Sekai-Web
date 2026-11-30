import type { ReactNode } from "react";
import Card from "../../../components/ui/Card";
import EmptyState from "../../../components/ui/EmptyState";
import Skeleton from "../../../components/ui/Skeleton";
import { useAsync } from "../../../hooks/useAsync";
import { describeEvent, formatDate, TONE_CLASS } from "../../../lib/format";
import { getHistory } from "../../../lib/profile";
import type { HistoryEvent, HistoryType } from "../../../lib/types";

const MAX_STRIKES = 3;

const DOT: Readonly<Record<string, string>> = {
  good: "bg-(--ctp-green)",
  warn: "bg-(--ctp-yellow)",
  bad: "bg-(--ctp-red)",
  info: "bg-(--ctp-sky)",
  muted: "bg-(--ctp-overlay0)",
};

const Event = ({ event }: { readonly event: HistoryEvent }) => {
  const { title, detail, tone } = describeEvent(event);
  return (
    <li className="relative pb-4 pl-6 last:pb-0">
      <span className="absolute left-[0.3rem] top-2 h-full w-px bg-(--ctp-surface1)" aria-hidden="true" />
      <span className={`absolute left-0 top-1.5 h-3 w-3 rounded-full ring-4 ring-(--ctp-surface0) ${DOT[tone]}`} aria-hidden="true" />
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="m-0 font-semibold text-(--ctp-text)">{title}</p>
        <time dateTime={event.at} className="text-[0.75rem] text-(--ctp-subtext0)">
          {formatDate(event.at)}
        </time>
      </div>
      {detail && <p className="m-0 text-[0.8rem] text-(--ctp-subtext0)">{detail}</p>}
      {event.reason && (
        <p className={`mt-1.5 mb-0 rounded-lg border px-2.5 py-1.5 text-[0.82rem] italic ${TONE_CLASS.muted}`}>{event.reason}</p>
      )}
    </li>
  );
};

const loaders: Readonly<Record<HistoryType, (discordId: string) => Promise<readonly HistoryEvent[]>>> = {
  all: async (discordId) => (await getHistory(discordId, "all")).items,
  strikes: async (discordId) => (await getHistory(discordId, "strikes")).items,
  hiatus: async (discordId) => (await getHistory(discordId, "hiatus")).items,
  tasks: async (discordId) => (await getHistory(discordId, "tasks")).items,
  membership: async (discordId) => (await getHistory(discordId, "membership")).items,
};

interface TimelineProps {
  readonly discordId: string;
  readonly type: HistoryType;
  readonly title: string;
  readonly icon: string;
  readonly empty: string;
  readonly summary?: ReactNode;
}

const Timeline = ({ discordId, type, title, icon, empty, summary }: TimelineProps) => {
  const { data, error, loading } = useAsync(discordId, loaders[type]);
  return (
    <Card title={title} icon={icon}>
      {summary}
      {loading && <Skeleton />}
      {Boolean(error) && <EmptyState icon="fa-solid fa-plug-circle-xmark" text="History could not be loaded." />}
      {data && data.length === 0 && <EmptyState icon="fa-regular fa-calendar" text={empty} />}
      {data && data.length > 0 && (
        <ol className="m-0 list-none p-0">
          {data.map((event) => (
            <Event key={event._id} event={event} />
          ))}
        </ol>
      )}
      <p className="mb-0 mt-4 text-[0.72rem] text-(--ctp-overlay1)">History is kept from 28 November 2026; older changes were not recorded.</p>
    </Card>
  );
};

export const StrikeMeter = ({ strikes }: { readonly strikes: number }) => (
  <div className="mb-4 flex flex-col gap-2">
    <div className="flex gap-1.5" role="meter" aria-valuemin={0} aria-valuemax={MAX_STRIKES} aria-valuenow={strikes} aria-label="Strikes">
      {Array.from({ length: MAX_STRIKES }, (_, index) => (
        <span key={index} className={`h-2.5 flex-1 rounded-full ${index < strikes ? "bg-(--ctp-red)" : "bg-(--ctp-surface1)"}`} />
      ))}
    </div>
    <p className="m-0 text-[0.8rem] text-(--ctp-subtext0)">
      {strikes === 0 ? "No strikes. Keep it up!" : `${strikes} of ${MAX_STRIKES}. Completing a task removes one.`}
    </p>
  </div>
);

export default Timeline;
