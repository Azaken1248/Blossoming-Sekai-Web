import { useLocation } from "react-router-dom";
import { loginUrl, logout } from "../lib/auth";
import { forgetMe, useMe } from "../hooks/useMe";

const AccountButton = () => {
  const { me, checked, setMe } = useMe();
  const { pathname, search } = useLocation();
  if (!checked) return null;

  if (!me) {
    return (
      <a
        href={loginUrl(`${pathname}${search}`)}
        className="flex items-center gap-2 text-[0.95rem] font-semibold text-(--text-muted) no-underline hover:text-(--miku-primary)"
      >
        <i className="fa-brands fa-discord"></i> Log in
      </a>
    );
  }

  const leave = async () => {
    await logout(me).catch(() => undefined);
    forgetMe();
    setMe(null);
    window.location.assign("/");
  };

  return (
    <span className="flex items-center gap-3 text-[0.95rem] font-semibold text-(--text-muted)">
      <span className="text-(--miku-primary)">{me.username}</span>
      <button type="button" onClick={leave} className="cursor-pointer hover:text-(--miku-primary)">
        Log out
      </button>
    </span>
  );
};

export default AccountButton;
