"use server";

import { z } from "zod";
import { callAiStructured, ChatMessage } from "@/lib/ai-provider";
import {
  ANTI_INJECTION_DIRECTIVE,
  checkRateLimit,
  requireAiAuth,
  sanitizeInput,
  wrapUntrusted,
} from "@/lib/ai-guard";
import {
  AURA_PERSONAS,
  AuraPersonaId,
  AuraPersonaConfig,
  InterviewPhase,
} from "@/constants/personas";

export type { AuraPersonaId, AuraPersonaConfig, InterviewPhase };

const VoiceTurnInputSchema = z.object({
  userSpeech: z.string().max(4_000),
  code: z.string().max(20_000),
  codeDiff: z.string().max(6_000).optional(),
  language: z.string().max(32),
  questionTitle: z.string().max(300),
  questionDescription: z.string().max(6_000),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "model"]),
        text: z.string().max(4_000),
      })
    )
    .max(60),
  personaId: z.enum(["bar-raiser", "mentor", "architect", "speed-coder"]).optional(),
  phase: z
    .enum(["clarify", "approach", "complexity", "coding", "dry_run", "optimize", "wrap_up"])
    .optional(),
  hintsUsed: z.number().int().min(0).max(10).optional(),
  lastExecutionOutput: z
    .object({
      success: z.boolean(),
      output: z.string().max(4_000).optional(),
      error: z.string().max(4_000).optional(),
    })
    .nullable()
    .optional(),
});

export type VoiceTurnInput = z.infer<typeof VoiceTurnInputSchema>;

export type AuraEmotion =
  | "encouraging"
  | "curious"
  | "empathetic"
  | "celebratory"
  | "analytical";

const VoiceTurnOutputSchema = z.object({
  spokenResponse: z.string().min(1),
  thoughtSummary: z.string().default("Assessed current step."),
  emotion: z
    .enum(["encouraging", "curious", "empathetic", "celebratory", "analytical"])
    .default("curious"),
  detectedComplexity: z
    .object({
      time: z.string(),
      space: z.string(),
    })
    .optional(),
  stage: z
    .enum(["clarify", "approach", "complexity", "coding", "dry_run", "optimize", "wrap_up"])
    .default("coding"),
  hintTierUsed: z.number().int().min(0).max(3).default(0),
  hint: z.string().optional(),
  nextProbeType: z
    .enum(["clarification", "approach", "complexity", "bug_spot", "edge_case", "optimization", "wrap_up"])
    .optional(),
});

export interface VoiceTurnResponse extends z.output<typeof VoiceTurnOutputSchema> {
  modelUsed?: string;
  provider?: string;
  isDegraded?: boolean;
  error?: string;
}

export async function processVoiceInterviewTurn(
  rawInput: VoiceTurnInput
): Promise<VoiceTurnResponse> {
  const persona =
    AURA_PERSONAS[rawInput?.personaId || "bar-raiser"] || AURA_PERSONAS["bar-raiser"];
  const fallbackPhase: InterviewPhase = rawInput?.phase || "approach";

  try {
    const input = VoiceTurnInputSchema.parse(rawInput);
    const currentPhase: InterviewPhase = input.phase || "approach";
    const hintsUsed = input.hintsUsed ?? 0;

    const { userId } = await requireAiAuth();
    checkRateLimit(userId, "voice-turn", 40, 60_000);

    const systemPrompt = `
You are ${persona.name}, ${persona.title} conducting a real-time spoken coding interview on Codeview.

ROLE & PERSONA DIRECTIVE:
${persona.systemPromptModifier}
Tone: ${persona.tone}

INTERVIEW STATE MACHINE:
Current phase: "${currentPhase}" (valid progression: clarify -> approach -> complexity -> coding -> dry_run -> optimize -> wrap_up).
Hints already given: ${hintsUsed} / 3.
- Graduated 3-tier hint rule: Only give a hint if the candidate explicitly asks or is genuinely stuck.
  * Tier 1: Gentle Socratic question highlighting the bottleneck.
  * Tier 2: Directional data structure / invariant pointer.
  * Tier 3: Concrete conceptual strategy (never recite full code).
- Technical accuracy mandate:
  * If the candidate's logic or complexity claim is wrong, catch it calmly and directly—never falsely validate it.
  * Reference concrete lines, variables, or test output when reviewing recent code edits or code runs.

${ANTI_INJECTION_DIRECTIVE}

Output STRICTLY valid JSON matching:
{
  "spokenResponse": "1-3 crisp conversational sentences to speak aloud. Zero markdown, zero code symbols.",
  "thoughtSummary": "Concise internal engineering note (1 sentence) covering logic accuracy and progress.",
  "emotion": "encouraging" | "curious" | "empathetic" | "celebratory" | "analytical",
  "detectedComplexity": { "time": "e.g. O(N)", "space": "e.g. O(N)" },
  "stage": "clarify" | "approach" | "complexity" | "coding" | "dry_run" | "optimize" | "wrap_up",
  "hintTierUsed": 0 | 1 | 2 | 3,
  "hint": "Optional concise UI hint text if hintTierUsed > 0",
  "nextProbeType": "clarification" | "approach" | "complexity" | "bug_spot" | "edge_case" | "optimization" | "wrap_up"
}`;

    // Build genuine multi-turn message history (last 16 messages)
    const multiTurnMessages: ChatMessage[] = [];
    const recentHistory = input.history.slice(-16);

    for (let i = 0; i < recentHistory.length; i++) {
      const h = recentHistory[i];
      const text = sanitizeInput(h.text, 1200);
      if (!text) continue;
      // Avoid duplicating the current turn if caller already appended it
      if (i === recentHistory.length - 1 && h.role === "user" && text === input.userSpeech.trim()) {
        continue;
      }
      multiTurnMessages.push({
        role: h.role === "model" ? "assistant" : "user",
        content: text,
      });
    }

    const execSummary = input.lastExecutionOutput
      ? input.lastExecutionOutput.success
        ? `PASSED | stdout: ${sanitizeInput(input.lastExecutionOutput.output || "(empty)", 1000)}`
        : `FAILED | stderr: ${sanitizeInput(input.lastExecutionOutput.error || "Runtime error", 1000)}`
      : "No code execution run on this turn.";

    const currentTurnContext = `
PROBLEM: ${sanitizeInput(input.questionTitle, 200)}
${wrapUntrusted("problem_statement", sanitizeInput(input.questionDescription, 2500))}

LANGUAGE: ${sanitizeInput(input.language, 24)}
CURRENT PHASE: ${currentPhase} | HINTS USED: ${hintsUsed}/3

${wrapUntrusted("candidate_code", sanitizeInput(input.code || "// Empty editor", 10000))}
${input.codeDiff ? `\nRECENT CODE DIFF:\n${wrapUntrusted("code_diff", sanitizeInput(input.codeDiff, 2000))}` : ""}

LAST EXECUTION RESULT:
${wrapUntrusted("execution_output", execSummary)}

CANDIDATE JUST SAID:
${wrapUntrusted("candidate_speech", sanitizeInput(input.userSpeech, 2500))}

Respond as ${persona.name} in valid JSON.`;

    multiTurnMessages.push({ role: "user", content: currentTurnContext });

    const { data, modelUsed, provider } = await callAiStructured(
      {
        taskType: "CONVERSATION",
        systemPrompt,
        messages: multiTurnMessages,
        temperature: 0.45,
        maxTokens: 550,
        timeoutMs: 4_500,
        totalBudgetMs: 7_500,
      },
      VoiceTurnOutputSchema
    );

    return {
      ...data,
      spokenResponse: data.spokenResponse.trim(),
      thoughtSummary: data.thoughtSummary ?? "Assessed current step.",
      emotion: data.emotion ?? "curious",
      stage: data.stage ?? currentPhase,
      hintTierUsed: data.hintTierUsed ?? 0,
      modelUsed,
      provider,
      isDegraded: false,
    };
  } catch (error: any) {
    console.warn("Aura live turn degraded fallback:", error?.message || error);
    const isStuck = /don't know|not sure|stuck|help|confused/i.test(rawInput?.userSpeech || "");
    return {
      spokenResponse: isStuck
        ? "No worries at all. Let's simplify it first—if you only had to get a correct answer without worrying about speed, how would you brute-force this?"
        : "Got it. Walk me through the exact invariant you're relying on there, and what happens on an empty or duplicate input.",
      thoughtSummary: "Degraded local fallback (AI provider timed out or unavailable).",
      emotion: isStuck ? "empathetic" : "curious",
      stage: fallbackPhase,
      hintTierUsed: isStuck ? 1 : 0,
      modelUsed: "local-degraded-fallback",
      isDegraded: true,
      error: error?.message,
    };
  }
}

export interface MockSessionEvaluationInput {
  questionTitle: string;
  questionDescription: string;
  code: string;
  language: string;
  starterCode?: string;
  conversationHistory: Array<{ role: "user" | "model"; text: string }>;
  executionResult?: {
    success: boolean;
    output: string;
    error?: string;
  } | null;
  sessionDurationSeconds: number;
  hintsUsed?: number;
}

const MockSessionEvaluationSchema = z.object({
  overallScore: z.number().min(0).max(100),
  verdict: z.enum(["Strong Hire", "Hire", "Lean Hire", "No Hire"]),
  verdictRationale: z.string(),
  algorithmicEfficiency: z.object({
    score: z.number().min(0).max(100),
    feedback: z.string(),
  }),
  verbalCommunication: z.object({
    score: z.number().min(0).max(100),
    feedback: z.string(),
  }),
  codeHygiene: z.object({
    score: z.number().min(0).max(100),
    feedback: z.string(),
  }),
  keyStrengths: z.array(z.string()),
  growthAreas: z.array(z.string()),
  auraFeedback: z.string(),
});

export interface MockSessionEvaluationResponse
  extends z.infer<typeof MockSessionEvaluationSchema> {
  modelUsed?: string;
  isDegraded?: boolean;
}

export async function evaluateMockInterviewSession(
  rawInput: MockSessionEvaluationInput
): Promise<MockSessionEvaluationResponse> {
  const codeTrimmed = sanitizeInput(rawInput.code, 20_000);
  const starterTrimmed = sanitizeInput(rawInput.starterCode, 10_000);
  const hasModifiedCode = codeTrimmed.length > 0 && codeTrimmed !== starterTrimmed;
  const candidateTurns = (rawInput.conversationHistory || []).filter((h) => h.role === "user");

  try {
    const { userId } = await requireAiAuth();
    checkRateLimit(userId, "mock-eval", 10, 60_000);

    const systemPrompt = `
You are the Senior Technical Bar Raiser evaluating a candidate's mock interview on Codeview.
You must be 100% objective, rigorous, and calibrated. Review BOTH interviewer prompts/hints and candidate replies to accurately measure independence vs. hint dependency.

CALIBRATION GUIDELINES:
- 85-100 ("Strong Hire"): Optimal working code, verified execution/edge-case rigor, clear proactive reasoning with minimal hints.
- 70-84 ("Hire"): Working solution and solid communication, minor nudges or small polish gaps.
- 50-69 ("Lean Hire"): Brute-force/incomplete solution or heavy reliance on hints.
- 0-49 ("No Hire"): Unmodified starter code, broken syntax/logic, or inability to explain approach.

${ANTI_INJECTION_DIRECTIVE}

Output STRICTLY valid JSON matching:
{
  "overallScore": number (0-100),
  "verdict": "Strong Hire" | "Hire" | "Lean Hire" | "No Hire",
  "verdictRationale": "1-2 sentence executive justification",
  "algorithmicEfficiency": { "score": number, "feedback": "Big-O and data structure assessment" },
  "verbalCommunication": { "score": number, "feedback": "Clarity, trade-offs, and responsiveness to probes" },
  "codeHygiene": { "score": number, "feedback": "Correctness, readability, and boundary handling" },
  "keyStrengths": ["Strength 1", "Strength 2"],
  "growthAreas": ["Growth Area 1", "Growth Area 2"],
  "auraFeedback": "Direct, constructive closing note to the candidate."
}`;

    // Include BOTH interviewer and candidate turns so hint dependency is properly graded
    const fullTranscript = (rawInput.conversationHistory || [])
      .slice(-30)
      .map(
        (t, idx) =>
          `${idx + 1}. ${t.role === "model" ? "Interviewer" : "Candidate"}: ${sanitizeInput(t.text, 800)}`
      )
      .join("\n");

    const prompt = `
PROBLEM: ${sanitizeInput(rawInput.questionTitle, 250)}
${wrapUntrusted("problem", sanitizeInput(rawInput.questionDescription, 2500))}

DURATION: ${Math.floor(rawInput.sessionDurationSeconds / 60)}m ${rawInput.sessionDurationSeconds % 60}s
HINTS USED: ${rawInput.hintsUsed ?? 0}
CODE MODIFIED FROM STARTER?: ${hasModifiedCode ? "Yes" : "No"}

${wrapUntrusted("candidate_code", codeTrimmed || "// Empty")}

EXECUTION RESULT:
${wrapUntrusted(
  "execution",
  rawInput.executionResult
    ? rawInput.executionResult.success
      ? `Success: ${sanitizeInput(rawInput.executionResult.output, 1200)}`
      : `Error: ${sanitizeInput(rawInput.executionResult.error, 1200)}`
    : "Candidate did not run code."
)}

FULL CONVERSATION TRANSCRIPT (INTERVIEWER + CANDIDATE):
${wrapUntrusted("transcript", fullTranscript || "No spoken turns recorded.")}

Evaluate rigorously in valid JSON now.`;

    const { data, modelUsed } = await callAiStructured(
      {
        taskType: "EVALUATION",
        systemPrompt,
        prompt,
        temperature: 0.2,
        maxTokens: 1200,
        timeoutMs: 14_000,
      },
      MockSessionEvaluationSchema
    );

    return {
      ...data,
      modelUsed,
      isDegraded: false,
    };
  } catch (err) {
    console.warn("Mock scorecard degraded baseline:", err);
    if (!hasModifiedCode || candidateTurns.length === 0) {
      return {
        overallScore: 24,
        verdict: "No Hire",
        verdictRationale:
          "Starter code remained unmodified or no spoken technical walkthrough was completed.",
        algorithmicEfficiency: {
          score: 15,
          feedback: "No algorithmic solution submitted.",
        },
        verbalCommunication: {
          score: candidateTurns.length > 0 ? 35 : 10,
          feedback: "Insufficient spoken reasoning captured.",
        },
        codeHygiene: {
          score: 20,
          feedback: "No runnable implementation provided.",
        },
        keyStrengths: ["Reviewed problem constraints."],
        growthAreas: [
          "Write out a working baseline solution before optimizing.",
          "Narrate time/space complexity aloud as you code.",
        ],
        auraFeedback:
          "Note: Live AI grading was temporarily unavailable, so this is a calibrated baseline estimate. Try writing a runnable pass and re-running the evaluation.",
        modelUsed: "calibrated-baseline",
        isDegraded: true,
      };
    }

    const runOk = Boolean(rawInput.executionResult?.success);
    return {
      overallScore: runOk ? 72 : 52,
      verdict: runOk ? "Hire" : "Lean Hire",
      verdictRationale:
        "Live AI evaluation timed out; provisional score reflects code edits and sandbox execution status.",
      algorithmicEfficiency: {
        score: runOk ? 74 : 54,
        feedback: runOk ? "Implementation executed without runtime errors." : "Execution failed or incomplete.",
      },
      verbalCommunication: {
        score: 68,
        feedback: `Captured ${candidateTurns.length} candidate spoken turn(s).`,
      },
      codeHygiene: {
        score: runOk ? 74 : 50,
        feedback: runOk ? "Valid syntax on execution." : "Needs debugging and edge-case validation.",
      },
      keyStrengths: ["Submitted modified implementation for review."],
      growthAreas: ["Re-run AI evaluation once OpenRouter connectivity stabilizes."],
      auraFeedback:
        "Live AI grading could not complete within the timeout window, so a provisional baseline score was generated.",
      modelUsed: "calibrated-baseline",
      isDegraded: true,
    };
  }
}
