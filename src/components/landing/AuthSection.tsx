"use client";

import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { ArrowRight, Check, Lock, Mic, ShieldCheck, UserPlus, LogIn } from "lucide-react";

export default function AuthSection() {
  const assignRole = (role: "interviewer" | "candidate") => {
    if (typeof window !== "undefined") {
      localStorage.setItem("codeview_signup_role", role);
      localStorage.setItem("codeview_test_role", role);
      window.dispatchEvent(new Event("codeview_role_changed"));
    }
  };

  return (
    <section id="auth-section" className="py-20 px-4 sm:px-6 lg:px-8 border-t border-white/[0.08] scroll-mt-20">
      <div className="max-w-7xl mx-auto">
        <div className="surface-card rounded-xl p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Comparison Matrix */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="font-mono text-xs text-emerald-400">04 // ACCESS_WORKSPACE</div>
              <h2 className="font-mono text-2xl sm:text-4xl font-bold text-zinc-100 tracking-tight">
                Select your role and ship.
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-xl">
                Switch between Interviewer and Candidate views anytime inside the authenticated workspace, powered by Clerk auth and real-time Convex sync.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-lg border border-white/[0.08] bg-[#09090d] space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs font-semibold text-zinc-200">
                    <ShieldCheck className="w-4 h-4 text-zinc-300" />
                    <span>interviewer_mode</span>
                  </div>
                  <ul className="space-y-2 text-xs text-zinc-400">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Schedule & host live WebRTC sessions</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Private Nexus Co-Pilot & hints</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Question Bank & Veritas scorecards</span>
                    </li>
                  </ul>
                </div>

                <div className="p-4 rounded-lg border border-white/[0.08] bg-[#09090d] space-y-3">
                  <div className="flex items-center gap-2 font-mono text-xs font-semibold text-zinc-200">
                    <Mic className="w-4 h-4 text-emerald-400" />
                    <span>candidate_mode</span>
                  </div>
                  <ul className="space-y-2 text-xs text-zinc-400">
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Voice mock rounds with Aura personas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>500k QPS system design canvas</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Join scheduled interviews & feedback</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Right Auth Box */}
            <div className="lg:col-span-5 p-6 rounded-xl border border-white/10 bg-[#09090d] space-y-4 text-left">
              <div className="flex items-center gap-2 font-mono text-xs text-zinc-400 pb-2 border-b border-white/[0.07]">
                <Lock className="w-3.5 h-3.5 text-emerald-400" />
                <span>clerk_auth :: ready</span>
              </div>

              <SignUpButton mode="modal">
                <button
                  onClick={() => assignRole("interviewer")}
                  className="w-full py-3 px-4 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-mono text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Continue as Interviewer</span>
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </SignUpButton>

              <SignUpButton mode="modal">
                <button
                  onClick={() => assignRole("candidate")}
                  className="w-full py-3 px-4 rounded-lg border border-white/15 hover:border-white/30 bg-[#101016] text-zinc-100 font-mono text-xs font-medium flex items-center justify-between cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2.5">
                    <UserPlus className="w-4 h-4 text-emerald-400" />
                    <span>Continue as Candidate</span>
                  </span>
                  <ArrowRight className="w-4 h-4 text-zinc-500" />
                </button>
              </SignUpButton>

              <div className="pt-2 border-t border-white/[0.07]">
                <SignInButton mode="modal">
                  <button className="w-full py-2.5 px-4 rounded-lg border border-white/[0.08] hover:border-white/20 text-zinc-400 hover:text-zinc-100 font-mono text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign in to existing account</span>
                  </button>
                </SignInButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
