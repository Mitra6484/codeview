import { CallRecording } from "@stream-io/video-react-sdk";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { calculateRecordingDuration } from "@/lib/utils";
import { CalendarIcon, ClockIcon, CopyIcon, PlayIcon, Loader2Icon } from "lucide-react";
import { useState } from "react";

function RecordingCard({ recording }: { recording: CallRecording }) {
  const [isCopying, setIsCopying] = useState(false);

  const handleCopyLink = async () => {
    try {
      setIsCopying(true);
      await navigator.clipboard.writeText(recording.url);
      toast.success("Recording link copied to clipboard");
    } catch {
      toast.error("Failed to copy link to clipboard");
    } finally {
      setIsCopying(false);
    }
  };

  const formattedStartTime = recording.start_time
    ? format(new Date(recording.start_time), "MMM d, yyyy · hh:mm a")
    : "Unknown";

  const duration =
    recording.start_time && recording.end_time
      ? calculateRecordingDuration(recording.start_time, recording.end_time)
      : "Unknown duration";

  return (
    <div className="surface-card rounded-xl overflow-hidden flex flex-col justify-between group">
      <div className="p-4 pb-3 flex items-center justify-between font-mono text-[11px]">
        <div className="flex items-center text-zinc-400 gap-1.5">
          <CalendarIcon className="h-3.5 w-3.5 text-zinc-500" />
          <span>{formattedStartTime}</span>
        </div>
        <div className="flex items-center text-emerald-300 gap-1 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25">
          <ClockIcon className="h-3 w-3" />
          <span>{duration}</span>
        </div>
      </div>

      <div className="px-4">
        <button
          type="button"
          className="w-full aspect-video rounded-lg relative overflow-hidden bg-[#09090d] border border-white/[0.08] flex items-center justify-center cursor-pointer group/thumb focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          onClick={() => window.open(recording.url, "_blank")}
          aria-label="Play interview recording"
        >
          <div className="size-11 rounded-full bg-zinc-100 text-zinc-950 flex items-center justify-center group-hover/thumb:scale-105 transition-transform shadow-md">
            <PlayIcon className="size-4 fill-zinc-950 ml-0.5" />
          </div>
        </button>
      </div>

      <div className="p-4 pt-3 flex gap-2 font-mono">
        <button
          className="flex-1 bg-zinc-100 hover:bg-white text-zinc-950 py-2 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          onClick={() => window.open(recording.url, "_blank")}
        >
          <PlayIcon className="size-3.5 fill-zinc-950" />
          <span>play_recording()</span>
        </button>
        <button
          className="p-2 rounded-lg border border-white/10 hover:border-white/25 bg-[#09090d] text-zinc-300 hover:text-white cursor-pointer"
          onClick={handleCopyLink}
          disabled={isCopying}
          title="Copy Link"
          aria-label="Copy recording link"
        >
          {isCopying ? (
            <Loader2Icon className="size-4 animate-spin text-emerald-400" />
          ) : (
            <CopyIcon className="size-4" />
          )}
        </button>
      </div>
    </div>
  );
}
export default RecordingCard;
