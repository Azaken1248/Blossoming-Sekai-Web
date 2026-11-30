import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useLocation,
} from "react-router-dom";
import { legacyProfilePath } from "./lib/legacy";

const Home = lazy(() => import("./pages/home/Home"));
const Analytics = lazy(() => import("./pages/analytics/Analytics"));
const Profile = lazy(() => import("./pages/members/Profile"));

const LoadingScreen = () => (
  <div className="flex h-screen w-full flex-col items-center justify-center bg-(--ctp-base) text-(--miku-primary)">
    <i className="fa-solid fa-spinner fa-spin text-[3rem] mb-4"></i>
    <p className="font-bold tracking-wider uppercase text-[0.9rem]">
      Loading Sekai...
    </p>
  </div>
);

const LegacyProfile = () => {
  const { search } = useLocation();
  return <Navigate to={legacyProfilePath(search)} replace />;
};

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/me" element={<Profile />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/:idWithExtension" element={<Profile />} />
          <Route path="/profile.html" element={<LegacyProfile />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
