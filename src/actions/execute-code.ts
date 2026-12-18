"use server";

import { z } from "zod";
import { checkRateLimit, requireAiAuth } from "@/lib/ai-guard";

const PISTON_API_URL = "https://emkc.org/api/v2/piston/execute";

const LANGUAGE_MAP: Record<string, { language: string; version: string }> = {
  javascript: { language: "javascript", version: "18.15.0" },
  python: { language: "python", version: "3.10.0" },
  java: { language: "java", version: "15.0.2" },
};

const ExecuteCodeSchema = z.object({
  language: z.enum(["javascript", "python", "java"]),
  code: z.string().max(20_000, "Code exceeds maximum size limit (20k chars)"),
  input: z.string().max(5_000, "Input exceeds maximum size limit").optional(),
});

export type ExecuteCodeResult = {
  success: boolean;
  output: string;
  error?: string;
  executionTime?: number;
};

export async function executeCode(
  data: z.infer<typeof ExecuteCodeSchema>
): Promise<ExecuteCodeResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const { userId } = await requireAiAuth();
    checkRateLimit(userId, "execute-code", 25, 60_000);

    const { language, code, input } = ExecuteCodeSchema.parse(data);

    if (!LANGUAGE_MAP[language]) {
      return {
        success: false,
        output: "",
        error: `Language ${language} is not supported`,
      };
    }

    const { language: pistonLang, version } = LANGUAGE_MAP[language];

    const response = await fetch(PISTON_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        language: pistonLang,
        version: version,
        files: [
          {
            name: getFileName(language),
            content: code,
          },
        ],
        stdin: input || "",
      }),
    });

    if (!response.ok) {
      throw new Error(`Sandbox returned status ${response.status}`);
    }

    const result = await response.json();

    if (result.run && result.run.output !== undefined) {
      const executionTime = result.run.time || 0;
      const output = result.run.stdout || "";
      const error = result.run.stderr || "";

      return {
        success: error.length === 0,
        output,
        error: error.length > 0 ? error : undefined,
        executionTime,
      };
    }

    return {
      success: false,
      output: "",
      error: "Execution failed with no output",
    };
  } catch (error) {
    console.error("Code execution error:", error);
    const message =
      error instanceof Error && error.name === "AbortError"
        ? "Code execution timed out (10s limit)"
        : error instanceof Error
        ? error.message
        : "Unknown error occurred";
    return {
      success: false,
      output: "",
      error: message,
    };
  } finally {
    clearTimeout(timeout);
  }
}

function getFileName(language: string): string {
  switch (language) {
    case "javascript":
      return "main.js";
    case "python":
      return "main.py";
    case "java":
      return "Main.java";
    default:
      return "code.txt";
  }
}
