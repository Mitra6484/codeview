"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "convex/react"
import { api } from "../../../../../convex/_generated/api"
import LoaderUI from "@/components/LoaderUI"
import { Button } from "@/components/ui/button"
import { PlusIcon, ShieldCheck, Sparkles } from "lucide-react"
import QuestionsList from "@/components/questions/QuestionsList"
import AddQuestionDialog from "@/components/questions/AddQuestionDialog"
import AiQuestionGeneratorModal from "@/components/questions/AiQuestionGeneratorModal"
import { useUserRole } from "@/hooks/useUserRole"

export default function QuestionsPage() {
  const { isInterviewer, isMounted, isLoading, switchRole } = useUserRole()
  const questions = useQuery(api.questions.getAllQuestions)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isAiGeneratorOpen, setIsAiGeneratorOpen] = useState(false)

  if (!isMounted || isLoading) return <LoaderUI />

  if (!isInterviewer) {
    return (
      <div className="container mx-auto py-16 px-4 max-w-2xl text-center">
        <div className="glass-card rounded-3xl border border-white/10 p-8 sm:p-12 space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 text-indigo-400 mx-auto flex items-center justify-center">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-extrabold text-white">Interviewer Access Required</h1>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Switch to Interviewer Mode to curate coding challenges and generate new bank items.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => switchRole("interviewer")}
              className="w-full sm:w-auto glass-btn-primary px-6 py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Switch to Interviewer Mode</span>
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto glass-btn-secondary px-5 py-3 rounded-xl text-sm font-medium text-slate-300 hover:text-white border border-white/10"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (questions === undefined) return <LoaderUI />

  return (
    <div className="container mx-auto py-10 px-4 max-w-7xl">
      <div className="glass-card p-6 sm:p-8 rounded-3xl border border-white/10 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass-surface text-xs font-mono text-indigo-400 mb-2 border border-indigo-500/20">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Assisted Question Bank</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Coding Challenges</h1>
          <p className="text-sm text-slate-400 mt-1">Manage, curate, or synthesize AI-generated coding challenges</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAiGeneratorOpen(true)}
            className="glass-btn-primary px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-500/25 transition-transform active:scale-95"
          >
            <Sparkles className="h-4 w-4 text-indigo-300" />
            <span>Generate with AI</span>
          </button>
          <Button
            onClick={() => setIsAddDialogOpen(true)}
            variant="outline"
            className="glass-btn-secondary border-white/15 text-slate-200 hover:text-white rounded-xl text-xs sm:text-sm h-10 px-4"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Add Manual
          </Button>
        </div>
      </div>

      <QuestionsList questions={questions} />

      <AddQuestionDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} />
      <AiQuestionGeneratorModal isOpen={isAiGeneratorOpen} onClose={() => setIsAiGeneratorOpen(false)} />
    </div>
  )
}
