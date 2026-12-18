"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import LoaderUI from "@/components/LoaderUI";
import { getCandidateInfo, groupInterviews } from "@/lib/utils";
import Link from "next/link";
import { INTERVIEW_CATEGORY } from "@/constants";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  CalendarIcon,
  ClockIcon,
  CodeIcon,
  PlusIcon,
  CalendarDays,
  ShieldCheck,
  Search,
  ArrowUpRight,
} from "lucide-react";
import { format } from "date-fns";
import { InterviewComments } from "@/components/InterviewComments";
import { useUserRole } from "@/hooks/useUserRole";

type Interview = Doc<"interviews">;

function DashboardPage() {
  const { isInterviewer, isMounted, isLoading, switchRole } = useUserRole();
  const users = useQuery(api.users.getUsers);
  const interviews = useQuery(api.interviews.getAllInterviews);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  if (!isMounted || isLoading) return <LoaderUI />;

  if (!isInterviewer) {
    return (
      <div className="container mx-auto py-16 px-4 max-w-xl text-center">
        <div className="surface-card rounded-xl p-8 sm:p-10 space-y-6">
          <div className="w-12 h-12 rounded-lg bg-white/[0.04] border border-white/10 text-emerald-400 mx-auto flex items-center justify-center">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <div className="font-mono text-[11px] text-emerald-400">
              ACCESS_CONTROL // INTERVIEWER_ONLY
            </div>
            <h1 className="font-mono text-2xl font-bold text-zinc-100">
              Interviewer Access Required
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
              You are currently in Candidate Mode. Switch to Interviewer Mode to review cohorts,
              manage the question bank, and audit Veritas scorecards.
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3 font-mono">
            <button
              onClick={() => switchRole("interviewer")}
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>switch_to_interviewer()</span>
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-white/15 hover:border-white/30 bg-[#09090d] text-xs text-zinc-300 hover:text-white inline-flex items-center justify-center"
            >
              return_home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!interviews || !users) return <LoaderUI />;

  const queryLower = searchQuery.trim().toLowerCase();
  const filteredInterviews = interviews.filter((interview) => {
    if (!queryLower) return true;
    const candidate = getCandidateInfo(users, interview.candidateId);
    return (
      interview.title.toLowerCase().includes(queryLower) ||
      candidate.name.toLowerCase().includes(queryLower)
    );
  });

  const groupedInterviews = groupInterviews(filteredInterviews) as Record<string, Interview[]>;
  const categoriesToRender =
    statusFilter === "all"
      ? INTERVIEW_CATEGORY
      : INTERVIEW_CATEGORY.filter((c) => c.id === statusFilter);
  const hasVisibleInterviews = categoriesToRender.some(
    (category) => (groupedInterviews[category.id]?.length ?? 0) > 0
  );

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="surface-card p-6 sm:p-8 rounded-xl flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] text-emerald-400">
            01 // INTERVIEWER_DASHBOARD
          </div>
          <h1 className="font-mono text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight">
            Interviews & Evaluations
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Review active cohorts, manage challenges, and inspect Veritas scorecards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono">
          <Link
            href="/dashboard/questions"
            className="px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 bg-[#09090d] text-xs font-medium text-zinc-200 hover:text-white inline-flex items-center gap-2"
          >
            <CodeIcon className="h-3.5 w-3.5 text-emerald-400" />
            <span>question_bank</span>
          </Link>
          <Link
            href="/schedule"
            className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>schedule_session()</span>
          </Link>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
          {[{ id: "all", label: "all" }, ...INTERVIEW_CATEGORY.map((c) => ({ id: c.id, label: c.id }))].map(
            (tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md border cursor-pointer transition-colors ${
                  statusFilter === tab.id
                    ? "bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold"
                    : "bg-[#0c0c10] text-zinc-400 border-white/[0.08] hover:text-zinc-100 hover:border-white/20"
                }`}
              >
                {tab.label}
              </button>
            )
          )}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by candidate or title..."
            aria-label="Filter interviews"
            className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#0c0c10] border border-white/[0.08] focus:border-emerald-500/50 text-xs font-mono text-zinc-100 placeholder:text-zinc-600 focus:outline-none"
          />
        </div>
      </div>

      {!hasVisibleInterviews ? (
        <div className="surface-card rounded-xl p-12 text-center space-y-3">
          <CalendarDays className="h-8 w-8 text-zinc-500 mx-auto stroke-1" />
          <h2 className="font-mono text-base font-bold text-zinc-100">
            No matching interviews
          </h2>
          <p className="text-xs text-zinc-400 max-w-sm mx-auto">
            {searchQuery || statusFilter !== "all"
              ? "Try clearing your search filter or switching category tabs."
              : "Schedule an interview session to start evaluating candidates."}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {categoriesToRender.map(
            (category) =>
              groupedInterviews[category.id]?.length > 0 && (
                <section key={category.id} className="space-y-4">
                  <div className="flex items-center gap-2.5 font-mono">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-200">
                      {category.title}
                    </h2>
                    <span className="px-2 py-0.5 rounded text-[11px] bg-white/[0.04] text-zinc-400 border border-white/10">
                      {groupedInterviews[category.id].length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {groupedInterviews[category.id].map((interview: Interview) => {
                      const candidateInfo = getCandidateInfo(users, interview.candidateId);
                      const startTime = new Date(interview.startTime);

                      return (
                        <div
                          key={interview._id}
                          className="surface-card rounded-xl overflow-hidden flex flex-col justify-between"
                        >
                          <div className="p-5 pb-3">
                            <div className="flex items-center justify-between mb-3 gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <Avatar className="h-9 w-9 border border-white/10 shrink-0">
                                  <AvatarImage src={candidateInfo?.image || undefined} />
                                  <AvatarFallback className="bg-zinc-900 text-zinc-200 font-mono text-xs font-bold">
                                    {candidateInfo?.initials || "CA"}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <h3 className="font-mono text-xs font-bold text-zinc-100 truncate">
                                    {candidateInfo?.name || "Candidate"}
                                  </h3>
                                  <p className="text-xs text-zinc-400 truncate">
                                    {interview.title}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase tracking-wider font-semibold border shrink-0 ${
                                  interview.status === "completed" || interview.status === "succeeded"
                                    ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                                    : interview.status === "live"
                                    ? "bg-emerald-500/20 text-emerald-200 border-emerald-400/40"
                                    : interview.status === "failed"
                                    ? "bg-rose-500/10 text-rose-300 border-rose-500/30"
                                    : "bg-white/[0.04] text-zinc-300 border-white/10"
                                }`}
                              >
                                {interview.status}
                              </span>
                            </div>

                            <div className="flex items-center gap-4 text-[11px] font-mono text-zinc-500 py-1">
                              <div className="flex items-center gap-1.5">
                                <CalendarIcon className="h-3.5 w-3.5" />
                                {format(startTime, "MMM dd, yyyy")}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <ClockIcon className="h-3.5 w-3.5" />
                                {format(startTime, "hh:mm a")}
                              </div>
                            </div>
                          </div>

                          <div className="px-5 py-2.5 bg-[#09090d] border-t border-b border-white/[0.06] flex items-center justify-between">
                            <Link
                              href={`/interviews/${interview._id}`}
                              className="font-mono text-[11px] font-medium text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 transition-colors"
                            >
                              <span>inspect_scorecard()</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>

                          <div className="p-4 pt-3">
                            <InterviewComments
                              interviewId={interview._id}
                              status={interview.status}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )
          )}
        </div>
      )}
    </div>
  );
}

export default DashboardPage;
