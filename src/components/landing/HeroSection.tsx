"use client";

import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { ArrowRight, Mic, ShieldCheck, Terminal } from "lucide-react";
import IdePreviewMockup from "./IdePreviewMockup";

export default function HeroSection() {
  const assignRole = (role: "interviewer" | "candidate") => {
    if (typeof window !== "undefined") {
      localStorage.setItem("codeview_signup_role", role);
      localStorage.setItem("codeview_test_role", role);
      window.dispatchEvent(new Event("codeview_role_changed"));
    }
  };

  return (
    <section className="pt-12 pb-20 sm:pt-20 sm:pb-24 px-4 sm:px-6 lg:px-8 border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto space-y-12">
        {/* Header block: clean asymmetric engineering layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-8 space-y-6 text-left">
            <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md border border-white/10 bg-[#0d0d11] font-mono text-[11px] text-zinc-400">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>webrtc_video · monaco_ide · aura_voice · 500k_qps_canvas</span>
            </div>

            <h1 className="font-mono text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-zinc-50 leading-[1.08]">
              Technical interviews,
              <br />
              engineered for real signal.
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 max-w-2xl leading-relaxed">
              One deterministic workspace for live WebRTC pairing, multi-language sandbox execution,
              spoken voice mocks with <span className="text-zinc-200 font-mono">Aura</span>, system
              topology stress testing, and calibrated scorecards.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-3">
            <SignUpButton mode="modal">
              <button
                onClick={() => assignRole("interviewer")}
                className="w-full px-5 py-3 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-mono text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4" />
                  <span>start_as_interviewer()</span>
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </SignUpButton>

            <SignUpButton mode="modal">
              <button
                onClick={() => assignRole("candidate")}
                className="w-full px-5 py-3 rounded-lg bg-[#0d0d11] hover:bg-[#14141b] border border-white/15 hover:border-white/30 text-zinc-200 font-mono text-xs font-medium flex items-center justify-between cursor-pointer transition-colors"
              >
                <span className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-emerald-400" />
                  <span>practice_with_aura()</span>
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500" />
              </button>
            </SignUpButton>

            <div className="flex items-center justify-between pt-1 font-mono text-[11px] text-zinc-500">
              <span>free tier · clerk + convex</span>
              <SignInButton mode="modal">
                <button className="text-zinc-300 hover:text-white underline underline-offset-4 cursor-pointer">
                  sign_in →
                </button>
              </SignInButton>
            </div>
          </div>
        </div>

        {/* Hairline Telemetry Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 border border-white/[0.08] rounded-xl bg-[#0c0c10] divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
          {[
            {
              key: "PERSONAS",
              value: "04",
              desc: "Aura · Alex · Elena · Kai",
            },
            {
              key: "SANDBOX",
              value: "JS / PY / JAVA",
              desc: "Piston isolated runtime",
            },
            {
              key: "LOAD_SIM",
              value: "1k – 500k QPS",
              desc: "Interactive fault & chaos tests",
            },
            {
              key: "RUBRIC",
              value: "5-DIM JSON",
              desc: "Auditable Convex persistence",
            },
          ].map((item) => (
            <div key={item.key} className="p-4 sm:p-5 text-left space-y-1">
              <div className="font-mono text-[10px] tracking-widest text-zinc-500">
                {item.key}
              </div>
              <div className="font-mono text-base sm:text-lg font-bold text-zinc-100">
                {item.value}
              </div>
              <div className="text-xs text-zinc-400">{item.desc}</div>
            </div>
          ))}
        </div>

        {/* Interactive IDE & Telemetry Workbench */}
        <IdePreviewMockup />
      </div>
    </section>
  );
}
