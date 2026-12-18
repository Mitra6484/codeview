"use server";

import { z } from "zod";
import { callAiStructured } from "@/lib/ai-provider";
import {
  ANTI_INJECTION_DIRECTIVE,
  checkRateLimit,
  requireAiAuth,
  sanitizeInput,
  wrapUntrusted,
} from "@/lib/ai-guard";

const CopilotInputSchema = z.object({
  code: z.string().max(20_000),
  language: z.string().max(32),
  questionTitle: z.string().max(300),
  questionDescription: z.string().max(6_000),
  candidateName: z.string().max(150).optional(),
});

export type CopilotInput = z.infer<typeof CopilotInputSchema>;

const CopilotOutputSchema = z.object({
  detectedComplexity: z.object({
    time: z.string(),
    space: z.string(),
    isOptimal: z.boolean(),
    note: z.string(),
  }),
  codeQualityScore: z.number().min(0).max(100),
  potentialBugs: z.array(z.string()),
  followUpQuestions: z.array(
    z.object({
      category: z.enum(["Optimization", "Edge Cases", "Scalability", "Trade-offs"]),
      question: z.string(),
      whyAsk: z.string(),
    })
  ),
  tieredHints: z.object({
    level1_nudge: z.string(),
    level2_structural: z.string(),
    level3_algorithmic: z.string(),
  }),
});

export type CopilotResponse = z.infer<typeof CopilotOutputSchema> & {
  modelUsed?: string;
  isDegraded?: boolean;
};

export async function generateInterviewerCopilot(
  rawInput: CopilotInput
): Promise<CopilotResponse> {
  const input = CopilotInputSchema.parse(rawInput);

  try {
    const { userId } = await requireAiAuth();
    checkRateLimit(userId, "copilot", 25, 60_000);

    const systemPrompt = `
You are Nexus, an elite Principal Staff Engineer assisting a human interviewer in real time during a live coding interview on Codeview.

CALIBRATION RULES:
- Starter code or stub (< 40 meaningful chars / pass / TODO): codeQualityScore MUST be 10-25, detectedComplexity.time MUST be "Incomplete / Stub", isOptimal MUST be false.
- Nested loops over input collections: time MUST be "O(N^2)" and isOptimal MUST be false unless inherently quadratic.
- List any concrete bugs, off-by-one indexing, unhandled nulls, or missing returns in potentialBugs.

${ANTI_INJECTION_DIRECTIVE}

Output STRICTLY valid JSON:
{
  "detectedComplexity": { "time": "string", "space": "string", "isOptimal": boolean, "note": "1-sentence Big-O note" },
  "codeQualityScore": number (0-100),
  "potentialBugs": ["bug or edge-case string"],
  "followUpQuestions": [{ "category": "Optimization" | "Edge Cases" | "Scalability" | "Trade-offs", "question": "string", "whyAsk": "string" }],
  "tieredHints": { "level1_nudge": "string", "level2_structural": "string", "level3_algorithmic": "string" }
}`;

    const prompt = `
INTERVIEW PROBLEM: ${sanitizeInput(input.questionTitle, 250)}
${wrapUntrusted("problem", sanitizeInput(input.questionDescription, 3000))}
LANGUAGE: ${sanitizeInput(input.language, 24)}

${wrapUntrusted("candidate_code", sanitizeInput(input.code || "// No code written yet", 15000))}

Generate the interviewer co-pilot telemetry in valid JSON.`;

    const { data, modelUsed } = await callAiStructured(
      {
        taskType: "CODING",
        systemPrompt,
        prompt,
        temperature: 0.2,
        maxTokens: 900,
        timeoutMs: 11_000,
      },
      CopilotOutputSchema
    );

    return {
      ...data,
      modelUsed,
      isDegraded: false,
    };
  } catch (error) {
    console.warn("Nexus copilot degraded baseline:", error);
    const code = (input.code || "").trim();
    const isStub = code.length < 50 || /pass|write your solution/i.test(code);
    const hasNestedLoops = /(for|while)[\s\S]{1,120}(for|while)/.test(code);

    if (isStub) {
      return {
        detectedComplexity: {
          time: "Incomplete (Stub)",
          space: "O(1)",
          isOptimal: false,
          note: "Candidate has not implemented algorithmic logic yet.",
        },
        codeQualityScore: 20,
        potentialBugs: ["Function stub contains no implementation."],
        followUpQuestions: [
          {
            category: "Trade-offs",
            question: "Before typing, what data structure are you planning to use?",
            whyAsk: "Confirms clear algorithmic thinking upfront.",
          },
        ],
        tieredHints: {
          level1_nudge: "Outline the brute-force steps first.",
          level2_structural: "Identify what value needs repeated lookup.",
          level3_algorithmic: "Consider tracking visited values in a hash map.",
        },
        modelUsed: "calibrated-baseline",
        isDegraded: true,
      };
    }

    if (hasNestedLoops) {
      return {
        detectedComplexity: {
          time: "O(N^2)",
          space: "O(1)",
          isOptimal: false,
          note: "Nested loop structure detected; quadratic scaling at large N.",
        },
        codeQualityScore: 60,
        potentialBugs: ["Verify performance under upper input constraints."],
        followUpQuestions: [
          {
            category: "Optimization",
            question: "Can we trade O(N) auxiliary memory to remove the inner loop?",
            whyAsk: "Probes space-time trade-off awareness.",
          },
        ],
        tieredHints: {
          level1_nudge: "Look at what the inner loop checks each pass.",
          level2_structural: "Could an O(1) lookup structure replace that scan?",
          level3_algorithmic: "Cache previously seen entries in a hash map.",
        },
        modelUsed: "calibrated-baseline",
        isDegraded: true,
      };
    }

    return {
      detectedComplexity: {
        time: "Unverified (Degraded)",
        space: "Unverified",
        isOptimal: false,
        note: "Live AI AST evaluation unavailable; inspect complexity manually.",
      },
      codeQualityScore: 65,
      potentialBugs: ["Live AI analysis unavailable; verify null/empty edge cases manually."],
      followUpQuestions: [
        {
          category: "Edge Cases",
          question: "How does your function behave on empty or duplicate inputs?",
          whyAsk: "Validates defensive bounds handling.",
        },
      ],
      tieredHints: {
        level1_nudge: "Walk through a minimal boundary case step by step.",
        level2_structural: "Verify loop termination and return value invariants.",
        level3_algorithmic: "Check asymptotic time and auxiliary memory bounds.",
      },
      modelUsed: "calibrated-baseline",
      isDegraded: true,
    };
  }
}
