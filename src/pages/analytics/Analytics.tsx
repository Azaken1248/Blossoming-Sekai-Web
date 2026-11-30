import { lazy } from "react";
import AccessNotice from "../../components/AccessNotice";
import Navbar from "../../components/Navbar";
import { SITE_NAV } from "../../components/navItems";
import Skeleton from "../../components/ui/Skeleton";
import { useMe } from "../../hooks/useMe";

const Dashboard = lazy(() => import("./Dashboard"));

const Analytics = () => {
  const { me, checked } = useMe();
  if (checked && me?.role === "staff") return <Dashboard />;
  return (
    <>
      <Navbar title="Sekai Analytics" mobileTitle="Analytics" items={SITE_NAV} />
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {!checked && <Skeleton lines={4} />}
        {checked && !me && <AccessNotice refusal="login" />}
        {checked && me && <AccessNotice refusal="staff" />}
      </main>
    </>
  );
};

export default Analytics;
