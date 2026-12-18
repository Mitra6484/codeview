"use client";

import { Terminal } from "lucide-react";

export default function LandingFooter() {
  return (
    <footer className="w-full border-t border-white/[0.08] bg-[#09090b] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 font-mono text-xs text-zinc-500">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded bg-zinc-100 text-zinc-950 flex items-center justify-center">
            <Terminal className="w-3.5 h-3.5" />
          </div>
          <span className="text-zinc-200 font-bold">codeview_</span>
          <span className="text-zinc-600">|</span>
          <span>© {new Date().getFullYear()} Codeview</span>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-[11px]">
          <span>convex_db</span>
          <span>getstream_webrtc</span>
          <span>piston_sandbox</span>
          <span className="text-emerald-400 inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>openrouter_ready</span>
          </span>
        </div>
      </div>
    </footer>
  );
}
