import { useEffect, useRef, type ReactNode } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import AccessNotice from "../../components/AccessNotice";
import Navbar from "../../components/Navbar";
import { SITE_NAV } from "../../components/navItems";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import VisibilityToggle from "../../components/VisibilityToggle";
import { useAsync } from "../../hooks/useAsync";
import { useMe } from "../../hooks/useMe";
import { ApiProblem, refusalOf } from "../../lib/api";
import type { Me } from "../../lib/auth";
import { getStats, getSummary } from "../../lib/profile";
import type { Summary } from "../../lib/types";
import CardActions from "./sections/CardActions";
import { cardBlob, downloadBlob } from "./sections/cardImage";
import IdCard from "./sections/IdCard";
import MemberSearch from "./sections/MemberSearch";
import ProfileHeader from "./sections/ProfileHeader";
import Progression from "./sections/Progression";
import Requests from "./sections/Requests";
import StatTiles from "./sections/StatTiles";
import { OpenTasks, TaskHistory } from "./sections/Tasks";
import Timeline, { StrikeMeter } from "./sections/Timeline";

const PNG_DELAY_MS = 1500;

const Shell = ({ children, search }: { readonly children: ReactNode; readonly search: boolean }) => (
  <>
    <Navbar title="Sekai Members" mobileTitle="Members" items={SITE_NAV} />
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 py-6 sm:px-6 lg:gap-6 lg:px-8">
      {search && (
        <div className="flex justify-end">
          <MemberSearch />
        </div>
      )}
      {children}
    </main>
  </>
);

const isMissing = (error: unknown) => error instanceof ApiProblem && error.problem.status === 404;

const Failure = ({ error }: { readonly error: unknown }) => {
  const refusal = refusalOf(error);
  if (refusal) return <AccessNotice refusal={refusal} />;
  return (
    <Card>
      <EmptyState
        icon={isMissing(error) ? "fa-solid fa-user-slash" : "fa-solid fa-plug-circle-xmark"}
        text={isMissing(error) ? "No member has that ID." : "This profile could not be loaded. Please try again."}
      />
    </Card>
  );
};

const CardImage = ({ summary }: { readonly summary: Summary }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  return (
    <Card title="ID card" icon="fa-solid fa-id-badge">
      <div className="flex flex-col gap-4">
        <div className="flex justify-center rounded-xl bg-(--ctp-base) p-3 sm:p-5">
          <IdCard currentUser={summary} isLoadingProfile={false} isPngRequest={false} cardRef={cardRef} framed={false} />
        </div>
        <div className="mx-auto w-full max-w-112.5">
          <CardActions cardRef={cardRef} discordId={summary.discordId} name={summary.username || summary.discordId} />
        </div>
      </div>
    </Card>
  );
};

const PngExport = ({ summary }: { readonly summary: Summary }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    const timer = setTimeout(() => {
      const back = () => navigate(`/profile/${encodeURIComponent(summary.discordId)}`, { replace: true });
      const card = cardRef.current;
      if (!card) return;
      cardBlob(card)
        .then((blob) => downloadBlob(blob, summary.username || summary.discordId))
        .finally(back);
    }, PNG_DELAY_MS);
    return () => clearTimeout(timer);
  }, [summary, navigate]);
  return (
    <main className="mx-auto flex w-full max-w-xl justify-center px-4 py-8">
      <IdCard currentUser={summary} isLoadingProfile={false} isPngRequest cardRef={cardRef} />
    </main>
  );
};

const MemberProfile = ({ discordId, me }: { readonly discordId: string; readonly me: Me | null }) => {
  const summary = useAsync(discordId, getSummary);
  const stats = useAsync(discordId, getStats);
  const own = me?.id === discordId;

  if (summary.error) return <Failure error={summary.error} />;
  if (!summary.data) {
    return (
      <Card>
        <Skeleton lines={5} />
      </Card>
    );
  }
  const strikes = summary.data.strikes ?? 0;
  return (
    <>
      <ProfileHeader
        summary={summary.data}
        own={own}
        side={own && me?.visibility ? <VisibilityToggle me={me} /> : undefined}
      />
      {stats.data ? <StatTiles stats={stats.data} strikes={strikes} /> : <Skeleton lines={2} />}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:items-start lg:gap-6">
        <div className="contents lg:col-span-2 lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <div className="order-1 min-w-0 lg:order-none">
            <OpenTasks discordId={discordId} />
          </div>
          {stats.data && (
            <div className="order-3 min-w-0 lg:order-none">
              <Progression stats={stats.data} />
            </div>
          )}
          <div className="order-4 min-w-0 lg:order-none">
            <TaskHistory discordId={discordId} />
          </div>
          <div className="order-7 min-w-0 lg:order-none">
            <CardImage summary={summary.data} />
          </div>
        </div>
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
          <div className="order-2 min-w-0 lg:order-none">
            <Requests discordId={discordId} />
          </div>
          <div className="order-5 min-w-0 lg:order-none">
            <Timeline
              discordId={discordId}
              type="hiatus"
              title="Hiatus"
              icon="fa-solid fa-moon"
              empty="No hiatus taken yet."
            />
          </div>
          <div className="order-6 min-w-0 lg:order-none">
            <Timeline
              discordId={discordId}
              type="strikes"
              title="Strikes"
              icon="fa-solid fa-gavel"
              empty="No strikes recorded."
              summary={<StrikeMeter strikes={strikes} />}
            />
          </div>
        </div>
      </div>
    </>
  );
};

const PngProfile = ({ discordId }: { readonly discordId: string }) => {
  const summary = useAsync(discordId, getSummary);
  if (summary.error) return <Failure error={summary.error} />;
  return summary.data ? <PngExport summary={summary.data} /> : null;
};

const Profile = () => {
  const { idWithExtension = "" } = useParams<{ idWithExtension?: string }>();
  const { me, checked } = useMe();
  const isPng = idWithExtension.endsWith(".png");
  const discordId = idWithExtension.replace(/\.png$/, "");

  if (isPng) return <PngProfile discordId={discordId} />;
  if (!discordId) {
    if (me) return <Navigate to={`/profile/${encodeURIComponent(me.id)}`} replace />;
    return <Shell search={false}>{checked ? <AccessNotice refusal="login" /> : <Skeleton lines={4} />}</Shell>;
  }
  return (
    <Shell search={me !== null}>
      <MemberProfile key={discordId} discordId={discordId} me={me} />
    </Shell>
  );
};

export default Profile;
