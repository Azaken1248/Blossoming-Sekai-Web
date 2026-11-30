import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { forgetMe, useMe } from "../hooks/useMe";
import { loginUrl, logout } from "../lib/auth";
import { avatarOf } from "../lib/flair";

const ROLE_LABEL = { staff: "Staff", member: "Member" } as const;

const menuItem =
  "flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[0.9rem] font-semibold text-(--ctp-text) no-underline transition-colors hover:bg-(--ctp-surface1)";

const AccountButton = ({ onNavigate }: { readonly onNavigate?: () => void }) => {
  const { me, checked, setMe } = useMe();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const close = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  if (!checked) return <span className="block h-9 w-9" aria-hidden="true" />;

  if (!me) {
    return (
      <a
        href={loginUrl("/me")}
        className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-(--miku-primary) px-3.5 py-1.5 text-[0.95rem] font-semibold text-(--miku-primary) no-underline transition-colors hover:bg-[rgba(148,226,213,0.12)]"
      >
        <i className="fa-brands fa-discord" aria-hidden="true"></i> Log in
      </a>
    );
  }

  const avatar = avatarOf(me.id, me.avatarUrl);
  const leave = async () => {
    await logout(me).catch(() => undefined);
    forgetMe();
    setMe(null);
    window.location.assign("/");
  };

  return (
    <div ref={box} className="relative flex flex-col items-center">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={`Account: ${me.username}`}
        onClick={() => setOpen((shown) => !shown)}
        className="flex cursor-pointer items-center gap-2.5 rounded-full p-0.5 transition-shadow hover:shadow-[0_0_0_3px_rgba(148,226,213,0.25)]"
      >
        <img src={avatar} alt="" className="h-9 w-9 rounded-full border-2 border-(--miku-primary) bg-(--ctp-mantle) object-cover" />
        <span className="max-w-40 truncate text-[1rem] font-semibold text-(--ctp-text) md:hidden">{me.username}</span>
        <i className={`fa-solid fa-chevron-down text-[0.7rem] text-(--ctp-subtext0) transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true"></i>
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          className="mt-3 w-64 rounded-xl border border-(--ctp-surface1) bg-(--ctp-surface0) p-2 shadow-[0_12px_30px_rgba(0,0,0,0.45)] md:absolute md:right-0 md:top-full md:z-1002"
        >
          <div className="flex items-center gap-3 border-b border-(--ctp-surface1) px-2 pb-3 pt-1">
            <img src={avatar} alt="" className="h-10 w-10 shrink-0 rounded-full bg-(--ctp-mantle) object-cover" />
            <div className="min-w-0">
              <p className="m-0 truncate font-bold text-(--ctp-text)">{me.username}</p>
              <p className="m-0 text-[0.75rem] text-(--ctp-subtext0)">{ROLE_LABEL[me.role]}</p>
            </div>
          </div>
          <div className="flex flex-col gap-0.5 pt-2">
            <Link
              role="menuitem"
              to="/me"
              className={menuItem}
              onClick={() => {
                setOpen(false);
                onNavigate?.();
              }}
            >
              <i className="fa-solid fa-id-badge w-4 text-(--miku-primary)" aria-hidden="true"></i> My profile
            </Link>
            <button role="menuitem" type="button" className={menuItem} onClick={() => void leave()}>
              <i className="fa-solid fa-right-from-bracket w-4 text-(--ctp-red)" aria-hidden="true"></i> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountButton;
