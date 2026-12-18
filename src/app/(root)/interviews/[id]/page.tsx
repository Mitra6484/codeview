"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { InterviewComments } from "@/components/InterviewComments";
import { api } from "../../../../../convex/_generated/api";
import { Id } from "../../../../../convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import LoaderUI from "@/components/LoaderUI";
import { ArrowLeft, Calendar, Clock, Sparkles, AlertCircle } from "lucide-react";
import { generateExecutiveScorecard } from "@/actions/ai/generate-scorecard";
import type { ExecutiveScorecardResponse } from "@/actions/ai/generate-scorecard";
import ExecutiveScorecardView from "@/components/evaluation/ExecutiveScorecardView";
import toast from "react-hot-toast";

export default function InterviewPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const interviewId = params.id as Id<"interviews">;
  const interview = useQuery(api.interviews.getInterview, { id: interviewId });
  const comments = useQuery(api.comments.getComments, { interviewId });
  const savedScorecardDoc = useQuery(api.scorecards.getScorecardByInterview, { interviewId });
  const candidate = useQuery(
    api.users.getUserByClerkId,
    interview?.candidateId ? { clerkId: interview.candidateId } : "skip"
  );
  const saveScorecard = useMutation(api.scorecards.saveScorecard);

  const [scorecard, setScorecard] = useState<ExecutiveScorecardResponse | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    if (savedScorecardDoc?.payload) {
      try {
        setScorecard(JSON.parse(savedScorecardDoc.payload));
        return;
      } catch {}
    }
    try {
      const cached = localStorage.getItem(`codeview_scorecard_${params.id}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.scorecard) setScorecard(parsed.scorecard);
      }
    } catch {}
  }, [savedScorecardDoc, params.id]);

  if (interview === undefined) {
    return <LoaderUI />;
  }

  if (interview === null) {
    return (
      <div className="container max-w-xl mx-auto py-16 px-4 text-center">
        <div className="surface-card rounded-xl p-8 space-y-4">
          <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
          <h1 className="font-mono text-lg font-bold text-zinc-100">Interview Not Found</h1>
          <p className="text-xs text-zinc-400">
            This interview record does not exist or may have been removed.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="px-4 py-2 rounded-lg border border-white/15 bg-[#09090d] font-mono text-xs text-zinc-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>back_to_dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  const candidateName = candidate?.name || "Candidate";

  const handleGenerateScorecard = async () => {
    setIsGenerating(true);
    try {
      const res = await generateExecutiveScorecard({
        interviewTitle: interview.title,
        candidateName,
        interviewerNotes: interview.description || "",
        comments: comments?.map((c) => ({
          author: c.userId,
          content: c.content,
          rating: c.rating,
        })),
        codeSnippet: "// Session notes and comments synthesized",
        language: "python",
      });
      setScorecard(res);
      saveScorecard({
        interviewId: interview._id,
        verdict: res.verdict,
        overallScore: res.overallScore,
        payload: JSON.stringify(res),
        modelUsed: res.modelUsed || "gemini-3-flash-preview",
      }).catch(() => {});
      if (res.isDegraded) {
        toast("AI timed out — showing provisional calibrated baseline.", { icon: "⚠️" });
      } else {
        toast.success("Executive scorecard saved!");
      }
    } catch (err) {
      console.error("Scorecard generation error:", err);
      toast.error("Failed to generate executive scorecard.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 px-4 sm:px-6 space-y-6 min-h-screen">
      <div className="flex flex-wrap items-center justify-between gap-3 font-mono">
        <button
          onClick={() => router.push("/dashboard")}
          className="px-3.5 py-1.5 rounded-lg border border-white/10 hover:border-white/25 bg-[#0c0c10] text-xs flex items-center gap-1.5 text-zinc-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>back_to_dashboard</span>
        </button>

        <button
          onClick={handleGenerateScorecard}
          disabled={isGenerating}
          className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <Sparkles className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`} />
          <span>{isGenerating ? "synthesizing..." : "generate_scorecard()"}</span>
        </button>
      </div>

      <div className="surface-card rounded-xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="text-emerald-400">SESSION_RECORD // {candidateName}</span>
              <span className="px-2 py-0.5 rounded border border-white/15 bg-white/[0.04] text-zinc-200 uppercase">
                {interview.status}
              </span>
            </div>
            <h1 className="font-mono text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight">
              {interview.title}
            </h1>
            {interview.description && (
              <p className="text-xs sm:text-sm text-zinc-400 max-w-2xl">
                {interview.description}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:items-end gap-1.5 text-xs text-zinc-400 font-mono">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-zinc-500" />
              <span>{new Date(interview.startTime).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {new Date(interview.startTime).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          </div>
        </div>
      </div>

      {scorecard && (
        <ExecutiveScorecardView
          scorecard={scorecard}
          interviewTitle={interview.title}
          candidateName={candidateName}
        />
      )}

      <div className="surface-card rounded-xl p-6 sm:p-8">
        <h2 className="font-mono text-base font-bold text-zinc-100 mb-5">
          Interviewer Notes & Team Voting
        </h2>
        <InterviewComments interviewId={interview._id} status={interview.status} />
      </div>
    </div>
  );
}
