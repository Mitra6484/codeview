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

const AnalyzeCodeSchema = z.object({
  code: z.string().max(20_000),
  language: z.string().max(32),
  questionTitle: z.string().max(300),
  questionDescription: z.string().max(6_000),
});

const AnalyzeCodeOutputSchema = z.object({
  isPlagiarized: z.boolean(),
  confidence: z.number().min(0).max(100),
  reasoning: z.string(),
  suggestions: z.string().optional(),
});

export type CodeAnalysisResult = z.infer<typeof AnalyzeCodeOutputSchema> & {
  modelUsed?: string;
  isDegraded?: boolean;
};

export async function analyzeCode(
  data: z.infer<typeof AnalyzeCodeSchema>
): Promise<CodeAnalysisResult> {
  try {
    const { userId } = await requireAiAuth();
    checkRateLimit(userId, "analyze-code", 20, 60_000);

    const { code, language, questionTitle, questionDescription } =
      AnalyzeCodeSchema.parse(data);

    const systemPrompt = `
You are an expert code reviewer on Codeview analyzing a coding interview submission for authenticity, LLM-copy-paste patterns, and quality.

${ANTI_INJECTION_DIRECTIVE}

Output STRICTLY valid JSON:
{
  "isPlagiarized": boolean,
  "confidence": number (0-100),
  "reasoning": "Concrete explanation referencing structure, naming, or solution fit",
  "suggestions": "Specific follow-up probes for the interviewer"
}`;

    const prompt = `
Question: ${sanitizeInput(questionTitle, 250)}
${wrapUntrusted("problem", sanitizeInput(questionDescription, 3000))}
Language: ${sanitizeInput(language, 24)}

${wrapUntrusted("submitted_code", sanitizeInput(code, 15000))}

Evaluate structure, style consistency, and plagiarism likelihood in valid JSON.`;

    const { data: analysis, modelUsed } = await callAiStructured(
      {
        taskType: "CODING",
        systemPrompt,
        prompt,
        temperature: 0.2,
        maxTokens: 700,
        timeoutMs: 11_000,
      },
      AnalyzeCodeOutputSchema
    );

    return {
      ...analysis,
      modelUsed,
      isDegraded: false,
    };
  } catch (error) {
    console.error("Code analysis error:", error);
    return {
      isPlagiarized: false,
      confidence: 0,
      reasoning: "Automated plagiarism analysis was unavailable (service degraded).",
      suggestions: "Ask the candidate to walk line-by-line through time/space trade-offs.",
      modelUsed: "calibrated-baseline",
      isDegraded: true,
    };
  }
}
