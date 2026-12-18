import Link from "next/link";
import { ArrowLeft, Terminal } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4">
      <div className="surface-card rounded-xl max-w-md w-full p-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-lg bg-white/[0.04] border border-white/10 text-zinc-300 mx-auto flex items-center justify-center">
          <Terminal className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-xs text-emerald-400">HTTP 404</p>
          <h1 className="font-mono text-2xl font-bold text-zinc-100">Route Not Found</h1>
          <p className="text-xs text-zinc-400">
            The workspace route or session ID you requested does not exist.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 font-mono text-xs font-semibold transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>return_home</span>
        </Link>
      </div>
    </div>
  );
}
