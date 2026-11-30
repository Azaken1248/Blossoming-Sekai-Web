import React from "react";
import { useLocation } from "react-router-dom";
import { loginOutcome } from "../../lib/auth";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";

import Hero from "./sections/Hero";
import Features from "./sections/Features";
import Commands from "./sections/Commands";
import Setup from "./sections/Setup";

const Home: React.FC = () => {
  const outcome = loginOutcome(useLocation().search);
  return (
    <>
      <Navbar />
      {outcome && (
        <p role="status" className="mx-auto mt-4 max-w-3xl rounded-xl border border-(--ctp-surface1) bg-(--ctp-mantle) px-5 py-3 text-center text-(--ctp-subtext0)">
          {outcome}
        </p>
      )}
      <div className="flex flex-col min-h-screen bg-(--bg-body) relative overflow-x-hidden">
        <div className="stars block"></div>
        <div className="stars2 block"></div>
        <div className="stars3 block"></div>

        <main className="grow">
          <Hero />
          <Features />
          <Commands />
          <Setup />
        </main>

        <Footer />
      </div>
    </>
  );
};

export default Home;
