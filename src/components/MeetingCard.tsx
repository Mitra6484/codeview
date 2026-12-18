import useMeetingActions from "@/hooks/useMeetingActions";
import { Doc } from "../../convex/_generated/dataModel";
import { getMeetingStatus } from "@/lib/utils";
import { format } from "date-fns";
import { CalendarIcon, Play, ArrowUpRight } from "lucide-react";

type Interview = Doc<"interviews">;

interface MeetingCardProps {
  interview: Interview;
  onEdit?: (interview: Interview) => void;
}

function MeetingCard({ interview, onEdit }: MeetingCardProps) {
  const { joinMeeting } = useMeetingActions();

  const status = getMeetingStatus(interview);
  const formattedDate = format(new Date(interview.startTime), "EEE, MMM d · h:mm a");

  return (
    <div className="surface-card rounded-xl p-5 h-full flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
          <div className="flex items-center gap-1.5 text-zinc-400">
            <CalendarIcon className="h-3.5 w-3.5 text-zinc-500" />
            <span>{formattedDate}</span>
          </div>
          <span
            className={`px-2 py-0.5 rounded border text-[10px] uppercase tracking-wider font-semibold ${
              status === "live"
                ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                : status === "scheduled"
                ? "bg-white/[0.04] text-zinc-300 border-white/15"
                : "bg-zinc-900 text-zinc-500 border-white/[0.07]"
            }`}
          >
            {status === "live" ? "live" : status === "scheduled" ? "scheduled" : "completed"}
          </span>
        </div>

        <h3 className="font-mono font-bold text-base text-zinc-100 line-clamp-2 leading-snug">
          {interview.title}
        </h3>

        {interview.description && (
          <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
            {interview.description}
          </p>
        )}
      </div>

      <div className="pt-3 border-t border-white/[0.06] flex items-center gap-2">
        {status === "live" ? (
          <button
            className="w-full bg-zinc-100 hover:bg-white text-zinc-950 font-mono py-2 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            onClick={() => joinMeeting(interview.streamCallId)}
          >
            <Play className="w-3.5 h-3.5 fill-zinc-950" />
            <span>join_session()</span>
          </button>
        ) : status === "scheduled" ? (
          <button
            className="w-full border border-white/10 hover:border-white/25 bg-[#09090d] text-zinc-300 hover:text-white font-mono py-2 px-3 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            onClick={() => (onEdit ? onEdit(interview) : joinMeeting(interview.streamCallId))}
          >
            <span>{onEdit ? "edit_details" : "open_room"}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <span className="font-mono text-[11px] text-zinc-500">session_archived</span>
        )}
      </div>
    </div>
  );
}

export default MeetingCard;
