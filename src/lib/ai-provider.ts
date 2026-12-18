import { GoogleGenerativeAI, Content } from "@google/generative-ai";
import { z } from "zod";

/**
 * 100% Google Gemini AI Router.
 * Uses verified active Gemini 3 / Flash-Lite models mapped by task with env-var overrides.
 */
function parseModelList(envValue: string | undefined, defaults: string[]): string[] {
  if (!envValue) return defaults;
  const custom = envValue
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return custom.length > 0 ? custom : defaults;
}

export type TaskType = "CONVERSATION" | "CODING" | "EVALUATION";

export function getModelsForTask(taskType: TaskType): string[] {
  switch (taskType) {
    case "CONVERSATION":
      return parseModelList(process.env.GEMINI_MODEL_CONVERSATION, [
        "gemini-3.1-flash-lite",
        "gemini-flash-lite-latest",
        "gemini-3-flash-preview",
      ]);
    case "CODING":
      return parseModelList(process.env.GEMINI_MODEL_CODING, [
        "gemini-3-flash-preview",
        "gemini-3.1-flash-lite",
        "gemini-flash-lite-latest",
      ]);
    case "EVALUATION":
      return parseModelList(process.env.GEMINI_MODEL_EVALUATION, [
        "gemini-3-flash-preview",
        "gemini-3.1-flash-lite",
        "gemini-flash-lite-latest",
      ]);
  }
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiRequestOptions {
  taskType?: TaskType;
  prompt?: string;
  messages?: ChatMessage[];
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  totalBudgetMs?: number;
  jsonMode?: boolean;
}

export interface AiResponse {
  text: string;
  modelUsed: string;
  provider: "gemini";
}

let cachedGeminiClient: GoogleGenerativeAI | null | undefined;
let cachedGeminiKey: string | undefined;

function getGeminiClient(): GoogleGenerativeAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  if (cachedGeminiClient && cachedGeminiKey === apiKey) {
    return cachedGeminiClient;
  }
  cachedGeminiKey = apiKey;
  cachedGeminiClient = new GoogleGenerativeAI(apiKey);
  return cachedGeminiClient;
}

/**
 * Extracts a clean JSON object string from LLM output, stripping thinking tags,
 * prose prefixes, and outer markdown code fences without breaking nested backticks inside JSON strings.
 */
export function extractCleanJson(rawText: string): string {
  if (!rawText) return "{}";
  let text = rawText.trim();

  text = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  if (text.startsWith("```")) {
    text = text
      .replace(/^```(?:json)?\s*\n?/i, "")
      .replace(/\n?```\s*$/i, "")
      .trim();
  }

  const start = text.indexOf("{");
  if (start === -1) return text;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return text.slice(start, i + 1);
      }
    }
  }

  const lastBrace = text.lastIndexOf("}");
  if (lastBrace > start) {
    return text.slice(start, lastBrace + 1);
  }
  return text.slice(start);
}

/**
 * Converts OpenAI-style messages into valid alternating Gemini Content[]
 * (ensuring first role is "user" and consecutive same-role messages are merged).
 */
function buildGeminiContents(options: AiRequestOptions): Content[] {
  if (!options.messages || options.messages.length === 0) {
    return [{ role: "user", parts: [{ text: options.prompt || "" }] }];
  }

  const normalized: Content[] = [];
  for (const msg of options.messages) {
    if (msg.role === "system") continue;
    const text = (msg.content || "").trim();
    if (!text) continue;

    const geminiRole: "user" | "model" = msg.role === "assistant" ? "model" : "user";

    // Gemini requires the first turn to be from "user"
    if (normalized.length === 0 && geminiRole === "model") {
      normalized.push({ role: "user", parts: [{ text: "(Session initialized)" }] });
    }

    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === geminiRole) {
      prev.parts.push({ text });
    } else {
      normalized.push({ role: geminiRole, parts: [{ text }] });
    }
  }

  if (normalized.length === 0) {
    return [{ role: "user", parts: [{ text: options.prompt || "Hello" }] }];
  }
  return normalized;
}

/**
 * Executes an AI completion via Google Gemini models within a strict total wall-clock budget.
 */
export async function callAi(options: AiRequestOptions): Promise<AiResponse> {
  const gemini = getGeminiClient();
  if (!gemini) {
    throw new Error("GEMINI_API_KEY is not configured in the environment.");
  }

  const taskType = options.taskType || "CONVERSATION";
  const candidateModels = getModelsForTask(taskType).slice(0, 3);
  const perModelTimeoutMs = options.timeoutMs ?? 5_500;
  const totalBudgetMs = options.totalBudgetMs ?? 8_500;
  const deadline = Date.now() + totalBudgetMs;
  const contents = buildGeminiContents(options);

  // Thinking-capable Gemini 3 models need >=900 output tokens so reasoning never truncates JSON
  const maxOutputTokens = Math.max(options.maxTokens ?? 1400, 900);

  for (const gModel of candidateModels) {
    const remainingMs = deadline - Date.now();
    if (remainingMs < 900) break;

    const attemptTimeout = Math.min(perModelTimeoutMs, remainingMs);
    const controller = new AbortController();
    let timer: NodeJS.Timeout | null = null;

    try {
      const model = gemini.getGenerativeModel({
        model: gModel,
        generationConfig: options.jsonMode
          ? {
              responseMimeType: "application/json",
              temperature: options.temperature ?? 0.5,
              maxOutputTokens,
            }
          : {
              temperature: options.temperature ?? 0.5,
              maxOutputTokens,
            },
        systemInstruction: options.systemPrompt,
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error(`Gemini model ${gModel} timed out after ${attemptTimeout}ms`));
        }, attemptTimeout);
      });

      const res = await Promise.race([
        model.generateContent(
          { contents },
          { timeout: attemptTimeout, signal: controller.signal }
        ),
        timeoutPromise,
      ]);

      const text = res.response.text();
      if (text && text.trim().length > 0) {
        return {
          text,
          modelUsed: gModel,
          provider: "gemini",
        };
      }
    } catch (geminiErr: any) {
      console.warn(`Gemini model ${gModel} failed:`, geminiErr?.message || geminiErr);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  throw new Error(
    "No Gemini model responded within timeout. Please verify GEMINI_API_KEY and quota."
  );
}

/**
 * Executes a Gemini completion and validates the JSON response against a Zod schema,
 * performing one corrective retry only if sufficient wall-clock budget (>= 2.5s) remains.
 */
export async function callAiStructured<T>(
  options: AiRequestOptions,
  schema: z.ZodType<T>
): Promise<{ data: T; modelUsed: string; provider: "gemini" }> {
  const totalBudgetMs = options.totalBudgetMs ?? 8_500;
  const deadline = Date.now() + totalBudgetMs;

  const firstRes = await callAi({
    ...options,
    jsonMode: true,
    totalBudgetMs,
  });
  const firstClean = extractCleanJson(firstRes.text);

  try {
    const parsed = JSON.parse(firstClean);
    const validated = schema.parse(parsed);
    return {
      data: validated,
      modelUsed: firstRes.modelUsed,
      provider: firstRes.provider,
    };
  } catch (firstErr: any) {
    const remainingBudget = deadline - Date.now();
    if (remainingBudget < 2_500) {
      throw firstErr;
    }

    const repairPrompt = `Your previous output could not be parsed against the required JSON schema (${firstErr?.message || "invalid JSON"}).
Return ONLY valid JSON matching the exact schema requested, with no markdown prose or commentary.`;

    const retryMessages: ChatMessage[] = options.messages
      ? [
          ...options.messages,
          { role: "assistant", content: firstRes.text.slice(0, 800) },
          { role: "user", content: repairPrompt },
        ]
      : [
          { role: "user", content: options.prompt || "" },
          { role: "assistant", content: firstRes.text.slice(0, 800) },
          { role: "user", content: repairPrompt },
        ];

    const secondRes = await callAi({
      ...options,
      messages: retryMessages,
      temperature: 0.1,
      timeoutMs: Math.min(options.timeoutMs ?? 5_500, remainingBudget),
      totalBudgetMs: remainingBudget,
      jsonMode: true,
    });

    const secondClean = extractCleanJson(secondRes.text);
    const parsedSecond = JSON.parse(secondClean);
    const validatedSecond = schema.parse(parsedSecond);
    return {
      data: validatedSecond,
      modelUsed: secondRes.modelUsed,
      provider: secondRes.provider,
    };
  }
}
