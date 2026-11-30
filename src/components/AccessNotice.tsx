import { useLocation } from "react-router-dom";
import type { Refusal } from "../lib/api";
import { loginUrl } from "../lib/auth";

const NOTICES: Readonly<Record<Refusal, { title: string; text: string }>> = {
  login: {
    title: "Log in to see this",
    text: "Profiles and analytics are for the Blossoming Sekai crew. Log in with Discord to continue.",
  },
  private: {
    title: "This profile is private",
    text: "Its owner has chosen to keep it to themselves, managers and owners.",
  },
  staff: {
    title: "Managers and owners only",
    text: "This page is for managers and owners. Your own profile is under Members.",
  },
};

const AccessNotice = ({ refusal }: { refusal: Refusal }) => {
  const { pathname, search } = useLocation();
  const notice = NOTICES[refusal];
  return (
    <div className="mx-auto my-16 max-w-xl rounded-2xl border border-(--ctp-surface1) bg-(--ctp-mantle) p-8 text-center">
      <h2 className="mb-3 text-2xl font-bold text-(--miku-primary)">{notice.title}</h2>
      <p className="mb-6 text-(--ctp-subtext0)">{notice.text}</p>
      {refusal === "login" && (
        <a
          href={loginUrl(`${pathname}${search}`)}
          className="inline-flex items-center gap-2 rounded-lg bg-(--miku-primary) px-5 py-2.5 font-semibold text-(--ctp-base) no-underline"
        >
          <i className="fa-brands fa-discord"></i> Log in with Discord
        </a>
      )}
    </div>
  );
};

export default AccessNotice;
