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

  // Hydrate persisted scorecard from Convex (fallback to localStorage cache)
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
      <div className="container max-w-2xl mx-auto py-16 px-4 text-center">
        <div className="glass-card rounded-2xl p-8 border border-white/10 space-y-4">
          <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
          <h1 className="text-xl font-bold text-white">Interview Not Found</h1>
          <p className="text-xs text-slate-400">
            This interview record does not exist or may have been removed.
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="glass-btn-secondary px-4 py-2 rounded-xl text-xs text-slate-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Dashboard</span>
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
        modelUsed: res.modelUsed || "openrouter",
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
    <div className="container max-w-6xl mx-auto py-8 px-4 space-y-8 min-h-screen">
      {/* TOP NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => router.push("/dashboard")}
          className="glass-btn-secondary px-3.5 py-1.5 rounded-xl text-xs flex items-center gap-1.5 text-slate-300 hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Dashboard</span>
        </button>

        <button
          onClick={handleGenerateScorecard}
          disabled={isGenerating}
          className="glass-btn-primary px-4 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-500/25 disabled:opacity-50"
        >
          <Sparkles className={`w-3.5 h-3.5 ${isGenerating ? "animate-spin" : ""}`} />
          <span>{isGenerating ? "Synthesizing Evaluation..." : "Generate AI Executive Scorecard"}</span>
        </button>
      </div>

      {/* SESSION OVERVIEW GLASS CARD */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/10 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="glass-pill px-3 py-1 rounded-full text-xs font-semibold text-indigo-300">
                Session Record · {candidateName}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  interview.status === "completed"
                    ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                    : "bg-indigo-500/20 text-indigo-300 border-indigo-500/30"
                }`}
              >
                {interview.status.toUpperCase()}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-white tracking-tight">{interview.title}</h1>
            {interview.description && (
              <p className="text-sm text-slate-400 mt-1 max-w-2xl">{interview.description}</p>
            )}
          </div>

          <div className="flex flex-col sm:items-end gap-1.5 text-xs text-slate-400 font-mono">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <span>{new Date(interview.startTime).toLocaleDateString()}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{new Date(interview.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          </div>
        </div>
      </div>

      {/* EXECUTIVE SCORECARD */}
      {scorecard && (
        <ExecutiveScorecardView
          scorecard={scorecard}
          interviewTitle={interview.title}
          candidateName={candidateName}
        />
      )}

      {/* COMMENTS & INTERVIEWER RUBRIC NOTES */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-white/10">
        <h2 className="text-xl font-bold text-white mb-6">Interviewer Notes & Team Voting</h2>
        <InterviewComments interviewId={interview._id} status={interview.status} />
      </div>
    </div>
  );
}
