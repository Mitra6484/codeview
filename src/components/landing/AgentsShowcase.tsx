"use client";

import { SignUpButton } from "@clerk/nextjs";
import { ArrowRight, Mic, HeartHandshake, Layers, Zap, Sparkles, Terminal, Workflow, Award } from "lucide-react";

export default function AgentsShowcase() {
  const personas = [
    {
      index: "01",
      name: "Aura",
      role: "Principal Bar Raiser",
      badge: "FAANG_L7",
      icon: Sparkles,
      focus: "Asymptotic optimality, loop invariants, duplicate and null edge-case scrutiny.",
      sample:
        '"That inner lookup makes it O of N squared. What invariant lets you turn it into a single pass?"',
    },
    {
      index: "02",
      name: "Alex",
      role: "Staff Mentor",
      badge: "SOCRATIC",
      icon: HeartHandshake,
      focus: "Calm, incremental nudges when candidates get stuck—guiding without giving away code.",
      sample:
        '"Take a second—no rush. Let\'s trace what happens on a two-element array first."',
    },
    {
      index: "03",
      name: "Elena",
      role: "Systems Architect",
      badge: "PROD_SCALE",
      icon: Layers,
      focus: "Memory allocations, API contracts, concurrency safety, and throughput limits.",
      sample:
        '"Clean helper boundaries. Under 100k concurrent writes, where does contention land first?"',
    },
    {
      index: "04",
      name: "Kai",
      role: "Speed-Run Coach",
      badge: "EXECUTION",
      icon: Zap,
      focus: "Rapid pattern matching, boundary dry-runs, and refactoring working code cleanly.",
      sample:
        '"Classic monotonic stack pattern. Get a clean pass running first, then tighten memory."',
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
        "Persona-matched voices with Web Audio barge-in detection",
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
      {/* Section 1: Aura Personas */}
      <section id="aura-spotlight" className="py-20 px-4 sm:px-6 lg:px-8 scroll-mt-20">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 text-left">
              <div className="font-mono text-xs text-emerald-400">02 // INTERVIEWER_PERSONAS</div>
              <h2 className="font-mono text-2xl sm:text-4xl font-bold text-zinc-100 tracking-tight">
                Four calibrated voice personas.
              </h2>
            </div>
            <p className="text-sm text-zinc-400 max-w-md text-left">
              Each persona runs with distinct prompting constraints, cadence, and voice profiles—backed by real code diffs and execution output.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {personas.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.index}
                  className="surface-card rounded-xl p-5 flex flex-col justify-between gap-5 text-left"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="text-zinc-500">{p.index}</span>
                      <span className="px-2 py-0.5 rounded border border-white/10 text-zinc-300 bg-white/[0.02]">
                        {p.badge}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-white/[0.05] border border-white/10 flex items-center justify-center text-zinc-200">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-mono text-base font-bold text-zinc-100">{p.name}</h3>
                        <p className="text-xs text-zinc-400">{p.role}</p>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">{p.focus}</p>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] font-mono text-[11px] text-zinc-300 leading-relaxed">
                    {p.sample}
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
