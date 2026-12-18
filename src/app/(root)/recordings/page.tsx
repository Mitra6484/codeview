"use client";

import LoaderUI from "@/components/LoaderUI";
import RecordingCard from "@/components/RecordingCard";
import { ScrollArea } from "@/components/ui/scroll-area";
import useGetCalls from "@/hooks/useGetCalls";
import { CallRecording } from "@stream-io/video-react-sdk";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw, Video } from "lucide-react";

function RecordingsPage() {
  const { calls, isLoading } = useGetCalls();
  const [recordings, setRecordings] = useState<CallRecording[]>([]);
  const [isFetchingRecordings, setIsFetchingRecordings] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchRecordings = useCallback(async () => {
    if (!calls) return;
    setFetchError(null);
    try {
      setIsFetchingRecordings(true);
      const callData = await Promise.all(calls.map((call) => call.queryRecordings()));
      const allRecordings = callData.flatMap((call) => call.recordings);
      setRecordings(allRecordings);
    } catch (error) {
      console.error("Error fetching recordings:", error);
      setFetchError("Unable to load recordings right now. Please try again.");
    } finally {
      setIsFetchingRecordings(false);
    }
  }, [calls]);

  useEffect(() => {
    fetchRecordings();
  }, [fetchRecordings]);

  if (isLoading || isFetchingRecordings) return <LoaderUI />;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="surface-card p-6 sm:p-8 rounded-xl flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] text-emerald-400">
            04 // RECORDINGS_ARCHIVE
          </div>
          <h1 className="font-mono text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight">
            Call Recordings
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Playback and share recorded WebRTC technical interview sessions
          </p>
        </div>

        <div className="px-3.5 py-2 rounded-lg bg-[#09090d] border border-white/10 font-mono text-xs text-zinc-300">
          <span className="font-bold text-emerald-400 mr-1.5">{recordings.length}</span>
          <span>{recordings.length === 1 ? "recording" : "recordings"}</span>
        </div>
      </div>

      {fetchError ? (
        <div className="surface-card rounded-xl border border-rose-500/25 p-10 text-center space-y-3">
          <AlertCircle className="w-7 h-7 text-rose-400 mx-auto" />
          <p className="font-mono text-sm font-semibold text-zinc-100">{fetchError}</p>
          <button
            onClick={fetchRecordings}
            className="px-4 py-2 rounded-lg border border-white/15 bg-[#09090d] font-mono text-xs text-zinc-200 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>retry()</span>
          </button>
        </div>
      ) : (
        <ScrollArea className="h-[calc(100vh-14rem)]">
          {recordings.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 pb-6">
              {recordings.map((r, index) => (
                <RecordingCard key={r.url || `${r.start_time}-${index}`} recording={r} />
              ))}
            </div>
          ) : (
            <div className="surface-card rounded-xl p-12 flex flex-col items-center justify-center text-center gap-3">
              <Video className="w-8 h-8 text-zinc-500 stroke-1" />
              <p className="font-mono text-sm font-bold text-zinc-100">
                No recordings available
              </p>
              <p className="text-xs text-zinc-500 max-w-sm">
                Completed sessions with cloud recording enabled appear here automatically.
              </p>
            </div>
          )}
        </ScrollArea>
      )}
    </div>
  );
}
export default RecordingsPage;
