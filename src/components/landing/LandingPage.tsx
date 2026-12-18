"use client";

import LandingNavbar from "./LandingNavbar";
import HeroSection from "./HeroSection";
import AgentsShowcase from "./AgentsShowcase";
import AuthSection from "./AuthSection";
import LandingFooter from "./LandingFooter";

export default function LandingPage() {
  return (
    <div className="min-h-screen mono-grid-bg text-zinc-100 flex flex-col justify-between selection:bg-emerald-500/25 selection:text-emerald-200">
      <LandingNavbar />

      <div className="flex-1 flex flex-col">
        <HeroSection />
        <AgentsShowcase />
        <AuthSection />
      </div>

      <LandingFooter />
    </div>
  );
}
