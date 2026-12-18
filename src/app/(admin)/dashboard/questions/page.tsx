"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../../convex/_generated/api";
import LoaderUI from "@/components/LoaderUI";
import { PlusIcon, ShieldCheck, Sparkles } from "lucide-react";
import QuestionsList from "@/components/questions/QuestionsList";
import AddQuestionDialog from "@/components/questions/AddQuestionDialog";
import AiQuestionGeneratorModal from "@/components/questions/AiQuestionGeneratorModal";
import { useUserRole } from "@/hooks/useUserRole";

export default function QuestionsPage() {
  const { isInterviewer, isMounted, isLoading, switchRole } = useUserRole();
  const questions = useQuery(api.questions.getAllQuestions);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAiGeneratorOpen, setIsAiGeneratorOpen] = useState(false);

  if (!isMounted || isLoading) return <LoaderUI />;

  if (!isInterviewer) {
    return (
      <div className="container mx-auto py-16 px-4 max-w-xl text-center">
        <div className="surface-card rounded-xl p-8 sm:p-10 space-y-6">
          <div className="w-12 h-12 rounded-lg bg-white/[0.04] border border-white/10 text-emerald-400 mx-auto flex items-center justify-center">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-mono text-2xl font-bold text-zinc-100">
              Interviewer Access Required
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
              Switch to Interviewer Mode to curate coding challenges and generate new bank items.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 font-mono">
            <button
              onClick={() => switchRole("interviewer")}
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>switch_to_interviewer()</span>
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto px-5 py-2.5 rounded-lg border border-white/15 bg-[#09090d] text-xs text-zinc-300 hover:text-white inline-flex items-center justify-center"
            >
              return_home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (questions === undefined) return <LoaderUI />;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="surface-card p-6 sm:p-8 rounded-xl flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] text-emerald-400">
            02 // QUESTION_BANK
          </div>
          <h1 className="font-mono text-2xl sm:text-3xl font-bold text-zinc-100 tracking-tight">
            Coding Challenges
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400">
            Manage, curate, or synthesize AI-generated coding problems
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 font-mono">
          <button
            onClick={() => setIsAddDialogOpen(true)}
            className="px-4 py-2 rounded-lg border border-white/15 hover:border-white/30 bg-[#09090d] text-xs font-medium text-zinc-200 hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <PlusIcon className="h-3.5 w-3.5" />
            <span>add_manual</span>
          </button>
          <button
            onClick={() => setIsAiGeneratorOpen(true)}
            className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>generate_with_ai()</span>
          </button>
        </div>
      </div>

      <QuestionsList questions={questions} />

      <AddQuestionDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} />
      <AiQuestionGeneratorModal
        isOpen={isAiGeneratorOpen}
        onClose={() => setIsAiGeneratorOpen(false)}
      />
    </div>
  );
}
