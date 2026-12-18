"use client";

import { SignUpButton } from "@clerk/nextjs";
import { ArrowRight, Mic, Zap, Terminal, Workflow, Award, Code2, Lightbulb } from "lucide-react";

export default function AgentsShowcase() {
  const auraCapabilities = [
    {
      index: "01",
      name: "Natural Pacing",
      role: "Acoustic Prosody",
      badge: "VOICE_ENGINE",
      icon: Zap,
      focus: "Upbeat, crisp cadence tuned with sentence pauses and natural conversational turn-taking.",
      sample:
        '"Classic sliding window pattern. Get a clean pass running first, then tighten memory."',
    },
    {
      index: "02",
      name: "Live Code Diffs",
      role: "AST & Line Context",
      badge: "CODE_AWARE",
      icon: Code2,
      focus: "Inspects every edit between turns to catch off-by-one bugs, complexity regressions, and edge cases.",
      sample:
        '"Right—watch that inner loop on line 14. Look at what happens on a duplicate key."',
    },
    {
      index: "03",
      name: "Execution Loop",
      role: "Sandbox Telemetry",
      badge: "PISTON_SYNC",
      icon: Terminal,
      focus: "Reads real stdout, runtime tracebacks, and test assertions automatically when you hit Run Code.",
      sample:
        '"Clean pass on the base tests. Let\'s dry-run an empty array before wrapping up."',
    },
    {
      index: "04",
      name: "Graduated Hints",
      role: "3-Tier Socratic",
      badge: "STATE_MACHINE",
      icon: Lightbulb,
      focus: "Steers you from clarification through dry-run and optimization without spoiling the solution.",
      sample:
        '"No stress—pick the simplest data structure to get a passing baseline first. What jumps out?"',
    },
  ];

  const modules = [
    {
      index: "01",
      tag: "AURA_VOICE",
      title: "Stateful Voice Mock Studio",
      icon: Mic,
      points: [
        "Tracks phase progression from clarification to optimization",
        "Reads live code diffs and real sandbox stdout/stderr",
        "Calibrated voice synthesis with uninterrupted microphone turn-taking",
      ],
    },
    {
      index: "02",
      tag: "NEXUS_COPILOT",
      title: "Private Interviewer Co-Pilot",
      icon: Terminal,
      points: [
        "Hidden from candidates inside live WebRTC interview rooms",
        "Real-time Big-O diagnostics and concrete bug probes",
        "3-tier graduated hint launcher + private rubric scratchpad",
      ],
    },
    {
      index: "03",
      tag: "ATLAS_CANVAS",
      title: "Distributed Systems Simulator",
      icon: Workflow,
      points: [
        "Interactive drag-and-drop architecture canvas with 4 presets",
        "Live QPS scaling (1k–500k) and fault injection drills",
        "Automated SPOF, caching, and sharding audit feedback",
      ],
    },
    {
      index: "04",
      tag: "VERITAS_RUBRIC",
      title: "Calibrated Executive Scorecards",
      icon: Award,
      points: [
        "Synthesizes code, execution runs, and notes via Zod schemas",
        "5-dimension hiring breakdown with evidence-backed verdicts",
        "Persisted cleanly in Convex per interview & mock session",
      ],
    },
  ];

  return (
    <div className="divide-y divide-white/[0.08]">
      {/* Section 1: Aura Voice AI */}
      <section id="aura-spotlight" className="py-20 px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 text-left">
              <div className="font-mono text-xs text-emerald-400">02 // AURA_VOICE_AI</div>
              <h2 className="font-mono text-2xl sm:text-4xl font-bold text-zinc-100 tracking-tight">
                One calibrated voice coach.
              </h2>
            </div>
            <p className="text-sm text-zinc-400 max-w-md text-left">
              Aura runs with crisp spoken cadence, strict prompting constraints, and real-time awareness of your code diffs and execution output.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {auraCapabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.index}
                  className="surface-card rounded-xl p-5 flex flex-col justify-between gap-5 text-left"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-zinc-500">{cap.index}</span>
                      <span className="px-2 py-0.5 rounded border border-white/10 text-zinc-300 bg-white/[0.02]">
                        {cap.badge}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-white/[0.05] border border-white/10 flex items-center justify-center text-zinc-200">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-mono text-base font-bold text-zinc-100">{cap.name}</h3>
                        <p className="text-xs text-zinc-400">{cap.role}</p>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">{cap.focus}</p>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] font-mono text-[11px] text-zinc-300 leading-relaxed">
                    {cap.sample}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 2: Core Modules */}
      <section id="modules" className="py-20 px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 text-left">
              <div className="font-mono text-xs text-emerald-400">03 // PLATFORM_MODULES</div>
              <h2 className="font-mono text-2xl sm:text-4xl font-bold text-zinc-100 tracking-tight">
                Built for real engineering workflows.
              </h2>
            </div>

            <SignUpButton mode="modal">
              <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 bg-[#0d0d11] font-mono text-xs text-zinc-200 cursor-pointer transition-colors w-fit">
                <span>create_free_account</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </SignUpButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {modules.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.index}
                  className="surface-card rounded-xl p-6 space-y-4 text-left"
                >
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-zinc-500">
                      {mod.index} · {mod.tag}
                    </span>
                    <Icon className="w-4 h-4 text-zinc-400" />
                  </div>

                  <h3 className="font-mono text-lg font-bold text-zinc-100">{mod.title}</h3>

                  <ul className="space-y-2 text-xs text-zinc-400">
                    {mod.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <span className="font-mono text-emerald-400 mt-0.5">&gt;</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
