"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary:", error);
  }, [error]);

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4">
      <div className="surface-card rounded-xl max-w-md w-full p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 mx-auto flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-[11px] text-rose-400">RUNTIME_EXCEPTION</p>
          <h1 className="font-mono text-xl font-bold text-zinc-100">
            Something went wrong
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {error.message || "An unexpected client error occurred while rendering this view."}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
          <button
            onClick={reset}
            className="w-full sm:w-auto px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-mono text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>try_again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 text-zinc-300 hover:text-white font-mono text-xs flex items-center justify-center gap-1.5"
          >
            <Home className="w-3.5 h-3.5" />
            <span>home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
