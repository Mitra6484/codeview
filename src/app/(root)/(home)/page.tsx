"use client";

import ActionCard from "@/components/ActionCard";
import { QUICK_ACTIONS } from "@/constants";
import { useUserRole } from "@/hooks/useUserRole";
import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { useRouter } from "next/navigation";
import MeetingModal from "@/components/MeetingModal";
import {
  Loader2Icon,
  Link2,
  Mic,
  Workflow,
  Calendar,
  ArrowUpRight,
  Terminal,
  Award,
} from "lucide-react";
import MeetingCard from "@/components/MeetingCard";
import { useUser, SignedIn, SignedOut } from "@clerk/nextjs";
import LandingPage from "@/components/landing/LandingPage";
import { getMeetingStatus } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

function DashboardView() {
  const router = useRouter();
  const { user } = useUser();
  const { isInterviewer, isMounted, switchRole } = useUserRole();
  const interviews = useQuery(api.interviews.getMyInterviews);
  const mockSessions = useQuery(api.mockSessions.getMyMockSessions);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<"start" | "join">();

  const handleQuickAction = (title: string) => {
    switch (title) {
      case "AI Mock Interview":
        router.push("/mock-interview");
        break;
      case "System Design":
        router.push("/system-design");
        break;
      case "New Call":
        setModalType("start");
        setShowModal(true);
        break;
      case "Join Interview":
        setModalType("join");
        setShowModal(true);
        break;
      case "Schedule":
        router.push("/schedule");
        break;
      case "Recordings":
        router.push("/recordings");
        break;
      default:
        router.push(`/${title.toLowerCase()}`);
    }
  };

  const upcomingCount =
    interviews?.filter((i) => getMeetingStatus(i) === "scheduled").length ?? 0;
  const liveCount =
    interviews?.filter((i) => getMeetingStatus(i) === "live").length ?? 0;
  const completedCount =
    interviews?.filter((i) => getMeetingStatus(i) === "completed").length ?? 0;
  const mockCount = mockSessions?.length ?? 0;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-10">
      {/* MONOSPACE WORKSPACE COMMAND HEADER */}
      <div className="surface-card rounded-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3 text-left">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-white/10 bg-[#09090d] font-mono text-[11px] text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>workspace :: active</span>
          </div>

          <h1 className="font-mono text-2xl sm:text-4xl font-bold text-zinc-50 tracking-tight">
            Welcome back, {user?.firstName || "Engineer"}.
          </h1>

          <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
            {isMounted && isInterviewer
              ? "Run live WebRTC coding calls, manage candidate schedules, curate questions, and audit Veritas scorecards."
              : "Practice conversational coding rounds with Aura, stress-test distributed architectures, or join your scheduled call."}
          </p>
        </div>

        {isMounted && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0 font-mono">
            <button
              onClick={() => switchRole(isInterviewer ? "candidate" : "interviewer")}
              className="px-3.5 py-2 rounded-lg border border-white/15 hover:border-white/30 bg-[#09090d] text-xs text-zinc-200 flex items-center gap-2 cursor-pointer transition-colors"
              title="Toggle between Candidate and Interviewer modes"
            >
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              <span>role: {isInterviewer ? "interviewer" : "candidate"}</span>
              <span className="text-zinc-500">⇄</span>
            </button>

            <button
              onClick={() => {
                setModalType(isInterviewer ? "start" : "join");
                setShowModal(true);
              }}
              className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <span>{isInterviewer ? "new_call()" : "join_room()"}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 4-COLUMN LIVE TELEMETRY BAR */}
      <div className="grid grid-cols-2 md:grid-cols-4 border border-white/[0.08] rounded-xl bg-[#0c0c10] divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
        {[
          { label: "UPCOMING_CALLS", value: upcomingCount, hint: "Scheduled sessions" },
          { label: "LIVE_NOW", value: liveCount, hint: "Active WebRTC rooms", highlight: liveCount > 0 },
          { label: "COMPLETED", value: completedCount, hint: "Finished evaluations" },
          { label: "AURA_MOCKS", value: mockCount, hint: "Persisted voice rounds" },
        ].map((stat) => (
          <div key={stat.label} className="p-4 sm:p-5 text-left space-y-1">
            <div className="font-mono text-[10px] tracking-widest text-zinc-500">
              {stat.label}
            </div>
            <div
              className={`font-mono text-2xl font-bold ${
                stat.highlight ? "text-emerald-400" : "text-zinc-100"
              }`}
            >
              {String(stat.value).padStart(2, "0")}
            </div>
            <div className="text-xs text-zinc-500">{stat.hint}</div>
          </div>
        ))}
      </div>

      {/* ROLE ACTIONS */}
      {!isMounted ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-xl surface-card animate-pulse" />
          ))}
        </div>
      ) : isInterviewer ? (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <div>
              <div className="font-mono text-[11px] text-emerald-400">01 // ACTIONS</div>
              <h2 className="font-mono text-lg sm:text-xl font-bold text-zinc-100 tracking-tight">
                Interviewer Modules
              </h2>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {QUICK_ACTIONS.map((action) => (
              <ActionCard
                key={action.title}
                action={action}
                onClick={() => handleQuickAction(action.title)}
              />
            ))}
          </div>
        </section>
      ) : (
        <section className="space-y-4">
          <div>
            <div className="font-mono text-[11px] text-emerald-400">01 // CANDIDATE_TOOLS</div>
            <h2 className="font-mono text-lg sm:text-xl font-bold text-zinc-100 tracking-tight">
              Practice & Join
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => {
                setModalType("join");
                setShowModal(true);
              }}
              className="text-left surface-card p-5 rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 group flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
                  <Link2 className="w-4 h-4" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-zinc-600 group-hover:text-zinc-200" />
              </div>
              <div className="space-y-1">
                <h3 className="font-mono font-bold text-sm text-zinc-100">
                  Join Live Interview
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Paste a meeting URL or call ID from your interviewer to enter the session.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push("/mock-interview")}
              className="text-left surface-card p-5 rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 group flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-zinc-200">
                  <Mic className="w-4 h-4" />
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
                  voice_ai
                </span>
              </div>
              <div className="space-y-1">
                <h3 className="font-mono font-bold text-sm text-zinc-100">
                  AI Voice Mock (Aura)
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Run spoken coding rounds with 4 interviewer personas, code diffs, and live execution feedback.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => router.push("/system-design")}
              className="text-left surface-card p-5 rounded-xl cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 group flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-zinc-200">
                  <Workflow className="w-4 h-4" />
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded border border-white/10 text-zinc-400">
                  500k_qps
                </span>
              </div>
              <div className="space-y-1">
                <h3 className="font-mono font-bold text-sm text-zinc-100">
                  System Design (Atlas)
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Model distributed topologies with fault injection and Atlas bottleneck critiques.
                </p>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* SCHEDULED INTERVIEWS */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] text-emerald-400">02 // SESSIONS</div>
            <h2 className="font-mono text-lg sm:text-xl font-bold text-zinc-100 tracking-tight">
              Your Scheduled Interviews
            </h2>
          </div>
          <button
            onClick={() => router.push("/schedule")}
            className="font-mono text-xs text-zinc-400 hover:text-zinc-100 flex items-center gap-1 cursor-pointer"
          >
            <span>view_all</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {interviews === undefined ? (
          <div className="flex justify-center py-12">
            <Loader2Icon className="h-6 w-6 animate-spin text-zinc-400" />
          </div>
        ) : interviews.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {interviews.map((interview) => (
              <MeetingCard key={interview._id} interview={interview} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 surface-card rounded-xl text-zinc-400 space-y-2">
            <Calendar className="w-7 h-7 text-zinc-500 mx-auto stroke-1" />
            <p className="font-mono text-sm font-medium text-zinc-200">
              No scheduled interviews yet
            </p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              {isInterviewer
                ? "Schedule a session or launch an instant call above."
                : "When an interviewer schedules a session with you, it will appear here."}
            </p>
          </div>
        )}
      </section>

      {/* RECENT AURA MOCK SESSIONS (PERSISTED IN CONVEX) */}
      {mockSessions && mockSessions.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[11px] text-emerald-400">03 // PRACTICE_LOG</div>
              <h2 className="font-mono text-lg sm:text-xl font-bold text-zinc-100 tracking-tight">
                Recent Aura Voice Mocks
              </h2>
            </div>
            <button
              onClick={() => router.push("/mock-interview")}
              className="font-mono text-xs text-zinc-400 hover:text-zinc-100 flex items-center gap-1 cursor-pointer"
            >
              <span>new_mock</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {mockSessions.slice(0, 6).map((session) => (
              <div
                key={session._id}
                className="surface-card rounded-xl p-4 flex flex-col justify-between gap-3 text-left"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-zinc-500">
                    {session.personaId} · {session.language}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-semibold ${
                      session.recommendation === "Strong Hire" || session.recommendation === "Hire"
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {session.recommendation} ({session.overallScore})
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-zinc-400 shrink-0" />
                  <span className="font-mono text-sm font-semibold text-zinc-100 truncate">
                    {session.questionTitle}
                  </span>
                </div>

                <div className="font-mono text-[10px] text-zinc-500">
                  {formatDistanceToNow(new Date(session.createdAt), { addSuffix: true })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SHARED MEETING MODAL */}
      <MeetingModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={modalType === "join" ? "join_live_interview" : "start_instant_call"}
        isJoinMeeting={modalType === "join"}
      />
    </div>
  );
}

export default function Home() {
  return (
    <>
      <SignedIn>
        <DashboardView />
      </SignedIn>
      <SignedOut>
        <LandingPage />
      </SignedOut>
    </>
  );
}
