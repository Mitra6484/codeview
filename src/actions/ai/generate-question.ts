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

const GenerateQuestionInputSchema = z.object({
  role: z.string().max(150).optional(),
  topic: z.string().max(200).optional(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  languageFocus: z.string().max(100).optional(),
});

export type GenerateQuestionInput = z.infer<typeof GenerateQuestionInputSchema>;

const GeneratedQuestionOutputSchema = z.object({
  title: z.string().min(2),
  description: z.string().min(10),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string().optional(),
      })
    )
    .min(1),
  starterCode: z.object({
    javascript: z.string(),
    python: z.string(),
    java: z.string(),
  }),
  constraints: z.array(z.string()),
  interviewerGuidance: z.string(),
  expectedComplexity: z.object({
    time: z.string(),
    space: z.string(),
  }),
});

export type GeneratedQuestionResponse = z.infer<
  typeof GeneratedQuestionOutputSchema
> & {
  modelUsed?: string;
  isDegraded?: boolean;
};

export async function generateInterviewQuestion(
  rawInput: GenerateQuestionInput
): Promise<GeneratedQuestionResponse> {
  const input = GenerateQuestionInputSchema.parse(rawInput);

  try {
    const { userId } = await requireAiAuth();
    checkRateLimit(userId, "generate-question", 15, 60_000);

    const systemPrompt = `
You are Genesis, the Principal Challenge Studio Architect designing coding interview problems for Codeview.
- Problem statements must be unambiguous with 100% verified example inputs/outputs.
- Starter code MUST be syntactically valid Python, JavaScript, and Java.
- Calibrate strictly to requested difficulty ("Easy", "Medium", or "Hard").

${ANTI_INJECTION_DIRECTIVE}

Output STRICTLY valid JSON:
{
  "title": "Clear Problem Title",
  "description": "Problem statement in Markdown",
  "examples": [{ "input": "string", "output": "string", "explanation": "string" }],
  "starterCode": { "python": "string", "javascript": "string", "java": "string" },
  "constraints": ["string"],
  "interviewerGuidance": "Optimal approach & common pitfalls",
  "expectedComplexity": { "time": "string", "space": "string" }
}`;

    const prompt = `
DIFFICULTY: ${input.difficulty}
${wrapUntrusted("role_target", sanitizeInput(input.role || "Software Engineer", 120))}
${wrapUntrusted("topic", sanitizeInput(input.topic || "Data Structures & Algorithms", 160))}
${wrapUntrusted("language_focus", sanitizeInput(input.languageFocus || "Python & JavaScript", 80))}

Generate an original coding challenge in valid JSON.`;

    const { data, modelUsed } = await callAiStructured(
      {
        taskType: "CODING",
        systemPrompt,
        prompt,
        temperature: 0.35,
        maxTokens: 1300,
        timeoutMs: 13_000,
      },
      GeneratedQuestionOutputSchema
    );

    return {
      ...data,
      modelUsed,
      isDegraded: false,
    };
  } catch (error) {
    console.warn("Genesis question degraded fallback:", error);
    if (input.difficulty === "Easy") {
      return {
        title: "Valid Anagram String",
        description:
          "Given two strings `s` and `t`, return `true` if `t` is an anagram of `s`, and `false` otherwise.",
        examples: [
          {
            input: 's = "anagram", t = "nagaram"',
            output: "true",
            explanation: "Both strings contain identical character counts.",
          },
        ],
        starterCode: {
          python: "def is_anagram(s: str, t: str) -> bool:\n    pass",
          javascript: "function isAnagram(s, t) {\n  // Write your solution here\n}",
          java: "class Solution {\n    public boolean isAnagram(String s, String t) {\n        return false;\n    }\n}",
        },
        constraints: ["1 <= s.length, t.length <= 5 * 10^4"],
        interviewerGuidance: "Fixed-size 26-char frequency count in O(N) time and O(1) space.",
        expectedComplexity: { time: "O(N)", space: "O(1)" },
        modelUsed: "calibrated-baseline",
        isDegraded: true,
      };
    }

    if (input.difficulty === "Hard") {
      return {
        title: "Trapping Rain Water Capacity",
        description:
          "Given `n` non-negative integers representing an elevation map where the width of each bar is `1`, compute how much water it can trap after raining.",
        examples: [
          {
            input: "height = [0,1,0,2,1,0,1,3,2,1,2,1]",
            output: "6",
            explanation: "Traps 6 total units of water between the peaks.",
          },
        ],
        starterCode: {
          python: "def trap_rain_water(height: list[int]) -> int:\n    pass",
          javascript: "function trapRainWater(height) {\n  // Write your solution here\n}",
          java: "class Solution {\n    public int trapRainWater(int[] height) {\n        return 0;\n    }\n}",
        },
        constraints: ["1 <= height.length <= 2 * 10^4"],
        interviewerGuidance: "Two-pointer technique gives O(N) time and O(1) auxiliary space.",
        expectedComplexity: { time: "O(N)", space: "O(1)" },
        modelUsed: "calibrated-baseline",
        isDegraded: true,
      };
    }

    return {
      title: "Concurrent Task Interval Scheduler",
      description:
        "Given intervals `[start, end]`, return the maximum number of non-overlapping tasks a single worker thread can run.",
      examples: [
        {
          input: "tasks = [[1, 3], [2, 4], [3, 5]]",
          output: "2",
          explanation: "Task [1,3] and Task [3,5] do not overlap.",
        },
      ],
      starterCode: {
        python: "def max_scheduled_tasks(tasks: list[list[int]]) -> int:\n    pass",
        javascript: "function maxScheduledTasks(tasks) {\n  // Write your solution here\n}",
        java: "class Solution {\n    public int maxScheduledTasks(int[][] tasks) {\n        return 0;\n    }\n}",
      },
      constraints: ["1 <= tasks.length <= 10^5"],
      interviewerGuidance: "Sort by earliest finish time greedily in O(N log N) time.",
      expectedComplexity: { time: "O(N log N)", space: "O(1)" },
      modelUsed: "calibrated-baseline",
      isDegraded: true,
    };
  }
}
