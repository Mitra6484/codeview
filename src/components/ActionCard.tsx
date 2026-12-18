import { QuickActionType } from "@/constants";
import { ArrowUpRight } from "lucide-react";

function ActionCard({ action, onClick }: { action: QuickActionType; onClick: () => void }) {
  return (
    <button
      type="button"
      className="w-full text-left surface-card group rounded-xl p-5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 flex flex-col justify-between gap-4"
      onClick={onClick}
    >
      <div className="flex items-center justify-between w-full">
        <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/[0.04] border border-white/10 text-zinc-200 group-hover:border-white/25 transition-colors">
          <action.icon className="h-4 w-4" />
        </div>
        <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-200 transition-colors" />
      </div>

      <div className="space-y-1">
        <h3 className="font-mono font-bold text-sm text-zinc-100">
          {action.title}
        </h3>
        <p className="text-xs text-zinc-400 leading-relaxed">{action.description}</p>
      </div>
    </button>
  );
}

export default ActionCard;
