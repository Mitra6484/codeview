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

const ScorecardInputSchema = z.object({
  interviewTitle: z.string().max(300),
  candidateName: z.string().max(200),
  interviewerNotes: z.string().max(8_000).optional(),
  comments: z
    .array(
      z.object({
        author: z.string().max(150),
        content: z.string().max(4_000),
        rating: z.number().optional(),
      })
    )
    .max(50)
    .optional(),
  codeSnippet: z.string().max(20_000).optional(),
  language: z.string().max(32).optional(),
});

export type ScorecardInput = z.infer<typeof ScorecardInputSchema>;

const ScorecardDimensionSchema = z.object({
  name: z.string(),
  score: z.number().min(0).max(100),
  feedback: z.string(),
});

export type ScorecardDimension = z.infer<typeof ScorecardDimensionSchema>;

const ExecutiveScorecardOutputSchema = z.object({
  overallScore: z.number().min(0).max(100),
  verdict: z.enum(["Strong Hire", "Hire", "Lean Hire", "No Hire"]),
  verdictRationale: z.string(),
  dimensions: z.object({
    algorithmicRigor: ScorecardDimensionSchema,
    verbalCommunication: ScorecardDimensionSchema,
    codeHygiene: ScorecardDimensionSchema,
    problemSolvingAgility: ScorecardDimensionSchema,
    edgeCaseDefensiveness: ScorecardDimensionSchema,
  }),
  keyStrengths: z.array(z.string()),
  growthAreas: z.array(z.string()),
  candidateFeedbackLetter: z.string(),
});

export type ExecutiveScorecardResponse = z.infer<
  typeof ExecutiveScorecardOutputSchema
> & {
  modelUsed?: string;
  isDegraded?: boolean;
};

export async function generateExecutiveScorecard(
  rawInput: ScorecardInput
): Promise<ExecutiveScorecardResponse> {
  const input = ScorecardInputSchema.parse(rawInput);

  try {
    const { userId } = await requireAiAuth();
    checkRateLimit(userId, "generate-scorecard", 12, 60_000);

    const systemPrompt = `
You are Veritas, the Principal Technical Bar Raiser & Hiring Review Board Chair evaluating an engineering interview on Codeview.
Be 100% objective, rigorous, and calibrated.

CALIBRATION SCORING RUBRIC:
- 85-100 ("Strong Hire"): Verified optimal solution, clean idioms, defensive edge-case handling, and clear articulation.
- 70-84 ("Hire"): Working solution with good structure and communication, minor guidance needed.
- 50-69 ("Lean Hire"): Brute-force/incomplete solution or required substantial hints.
- 0-49 ("No Hire"): Broken/absent code or fundamental CS gaps. If interviewer ratings average <= 2.5/5 and code is absent, verdict MUST be "No Hire".

${ANTI_INJECTION_DIRECTIVE}

Output STRICTLY valid JSON matching:
{
  "overallScore": number (0-100),
  "verdict": "Strong Hire" | "Hire" | "Lean Hire" | "No Hire",
  "verdictRationale": "Executive summary of hiring recommendation",
  "dimensions": {
    "algorithmicRigor": { "name": "Algorithmic Rigor", "score": number, "feedback": "Detailed observation" },
    "verbalCommunication": { "name": "Verbal Communication", "score": number, "feedback": "Detailed observation" },
    "codeHygiene": { "name": "Code Hygiene & Style", "score": number, "feedback": "Detailed observation" },
    "problemSolvingAgility": { "name": "Problem-Solving Agility", "score": number, "feedback": "Detailed observation" },
    "edgeCaseDefensiveness": { "name": "Edge Case Defensiveness", "score": number, "feedback": "Detailed observation" }
  },
  "keyStrengths": ["Strength 1", "Strength 2", "Strength 3"],
  "growthAreas": ["Growth Area 1", "Growth Area 2"],
  "candidateFeedbackLetter": "Constructive feedback letter to candidate."
}`;

    const commentsSummary = input.comments?.length
      ? input.comments
          .map(
            (c) =>
              `- [${sanitizeInput(c.author, 80)}${c.rating ? ` (${c.rating}/5)` : ""}]: ${sanitizeInput(c.content, 1000)}`
          )
          .join("\n")
      : "No formal interviewer comments entered yet.";

    const prompt = `
INTERVIEW SESSION: ${sanitizeInput(input.interviewTitle, 250)}
CANDIDATE: ${sanitizeInput(input.candidateName, 120)}
LANGUAGE: ${sanitizeInput(input.language || "text", 24)}

PRIVATE INTERVIEWER OBSERVATION NOTES:
${wrapUntrusted("interviewer_notes", sanitizeInput(input.interviewerNotes || "None provided.", 4000))}

INTERVIEWER LOGGED COMMENTS & RATINGS:
${wrapUntrusted("comments", commentsSummary)}

CANDIDATE SUBMITTED CODE:
${wrapUntrusted("candidate_code", sanitizeInput(input.codeSnippet || "// No code snippet captured", 15000))}

Generate the calibrated Executive Hiring Scorecard in valid JSON.`;

    const { data, modelUsed } = await callAiStructured(
      {
        taskType: "EVALUATION",
        systemPrompt,
        prompt,
        temperature: 0.2,
        maxTokens: 1400,
        timeoutMs: 14_000,
      },
      ExecutiveScorecardOutputSchema
    );

    return {
      ...data,
      modelUsed,
      isDegraded: false,
    };
  } catch (error) {
    console.warn("Veritas scorecard degraded fallback:", error);
    const ratings =
      input.comments
        ?.map((c) => c.rating)
        .filter((r): r is number => typeof r === "number") || [];
    const avgRating = ratings.length
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;
    const hasCode = Boolean(input.codeSnippet && input.codeSnippet.trim().length > 30);

    let overall = 64;
    let verdict: "Strong Hire" | "Hire" | "Lean Hire" | "No Hire" = "Lean Hire";

    if (avgRating !== null) {
      if (avgRating >= 4.5 && hasCode) {
        overall = 88;
        verdict = "Strong Hire";
      } else if (avgRating >= 3.5) {
        overall = 76;
        verdict = "Hire";
      } else if (avgRating >= 2.5) {
        overall = 58;
        verdict = "Lean Hire";
      } else {
        overall = 36;
        verdict = "No Hire";
      }
    } else if (!hasCode) {
      overall = 32;
      verdict = "No Hire";
    }

    return {
      overallScore: overall,
      verdict,
      verdictRationale:
        "Provisional calibrated baseline (live AI synthesis timed out); grounded in logged ratings and code presence.",
      dimensions: {
        algorithmicRigor: {
          name: "Algorithmic Rigor",
          score: overall,
          feedback: hasCode
            ? "Baseline score derived from submitted code and interviewer rubric."
            : "No verified code implementation was available.",
        },
        verbalCommunication: {
          name: "Verbal Communication",
          score: overall,
          feedback: "Reflects logged session notes.",
        },
        codeHygiene: {
          name: "Code Hygiene & Style",
          score: hasCode ? overall : 20,
          feedback: hasCode ? "Pending full AI syntax audit." : "Incomplete submission.",
        },
        problemSolvingAgility: {
          name: "Problem-Solving Agility",
          score: overall,
          feedback: "Based on interviewer ratings.",
        },
        edgeCaseDefensiveness: {
          name: "Edge Case Defensiveness",
          score: Math.max(20, overall - 5),
          feedback: "Verify boundary coverage manually.",
        },
      },
      keyStrengths: ["Session completed and rubric signals recorded."],
      growthAreas: ["Retry AI synthesis once model connectivity recovers."],
      candidateFeedbackLetter: `Hi ${input.candidateName},\n\nThank you for interviewing for ${input.interviewTitle}. Our engineering team has recorded your session feedback and will follow up with next steps shortly.\n\nBest regards,\nHiring Committee`,
      modelUsed: "calibrated-baseline",
      isDegraded: true,
    };
  }
}
