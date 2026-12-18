import OpenAI from "openai";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

/**
 * Option B: 100% OpenRouter Free stack, pinned to verified active free models per task
 * with env-var overrides so slugs can be rotated without redeploying.
 */
function parseModelList(envValue: string | undefined, defaults: string[]): string[] {
  if (!envValue) return defaults;
  const custom = envValue
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  return custom.length > 0 ? custom : defaults;
}

export function getModelsForTask(taskType: TaskType): string[] {
  switch (taskType) {
    case "CONVERSATION":
      return parseModelList(process.env.OPENROUTER_MODEL_CONVERSATION, [
        "nvidia/nemotron-3.5-lightning:free",
        "google/gemma-4-26b-a4b-it:free",
        "z-ai/glm-5.3:free",
        "openrouter/free",
      ]);
    case "CODING":
      return parseModelList(process.env.OPENROUTER_MODEL_CODING, [
        "z-ai/glm-5.3:free",
        "google/gemma-4-31b-it:free",
        "nvidia/nemotron-3.5-lightning:free",
        "openrouter/free",
      ]);
    case "EVALUATION":
      return parseModelList(process.env.OPENROUTER_MODEL_EVALUATION, [
        "google/gemma-4-31b-it:free",
        "z-ai/glm-5.3:free",
        "nvidia/nemotron-3.5-ultra-550b-a55b:free",
        "openrouter/free",
      ]);
  }
}

export type TaskType = "CONVERSATION" | "CODING" | "EVALUATION";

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
  provider: "openrouter" | "gemini";
}

let cachedOpenRouterClient: OpenAI | null | undefined;
let cachedOpenRouterKey: string | undefined;

function getOpenRouterClient(): OpenAI | null {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return null;
  if (cachedOpenRouterClient && cachedOpenRouterKey === apiKey) {
    return cachedOpenRouterClient;
  }
  cachedOpenRouterKey = apiKey;
  cachedOpenRouterClient = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey,
    defaultHeaders: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      "X-Title": "Codeview AI Platform",
    },
  });
  return cachedOpenRouterClient;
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

  // Strip reasoning <think>...</think> blocks
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  // Strip outer ```json ... ``` fence only when the whole response is wrapped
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

function isUpstreamProviderError(output: string): boolean {
  if (
    output.includes('"provider_unavailable"') ||
    output.includes("ResourceExhausted") ||
    output.includes("Rate limit exceeded")
  ) {
    return true;
  }
  if (output.length < 400 && output.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(output);
      if (parsed && typeof parsed.error === "object" && parsed.error?.message) {
        return true;
      }
    } catch {
      // Not an error envelope
    }
  }
  return false;
}

/**
 * Executes an AI completion via OpenRouter free models within a strict total wall-clock budget
 * so Server Actions return cleanly before serverless execution limits.
 */
export async function callAi(options: AiRequestOptions): Promise<AiResponse> {
  const taskType = options.taskType || "CONVERSATION";
  const candidateModels = getModelsForTask(taskType).slice(0, 4);
  const perModelTimeoutMs = options.timeoutMs ?? 4_500;
  const totalBudgetMs = options.totalBudgetMs ?? 8_000;
  const deadline = Date.now() + totalBudgetMs;
  const openRouter = getOpenRouterClient();

  const builtMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];
  if (options.systemPrompt) {
    builtMessages.push({ role: "system", content: options.systemPrompt });
  }
  if (options.messages && options.messages.length > 0) {
    for (const m of options.messages) {
      builtMessages.push({ role: m.role, content: m.content });
    }
  } else if (options.prompt) {
    builtMessages.push({ role: "user", content: options.prompt });
  }

  if (openRouter) {
    for (const model of candidateModels) {
      const remainingMs = deadline - Date.now();
      if (remainingMs < 900) break;

      const attemptTimeout = Math.min(perModelTimeoutMs, remainingMs);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), attemptTimeout);

      try {
        // Avoid passing strict response_format to models/routers that reject json_object on free tier
        const supportsJsonObject =
          options.jsonMode &&
          !model.includes("gemma") &&
          !model.includes("openrouter/free") &&
          !model.includes("deepseek-r1");

        const completion = await openRouter.chat.completions.create(
          {
            model,
            messages: builtMessages,
            temperature: options.temperature ?? 0.5,
            max_tokens: options.maxTokens ?? 1400,
            response_format: supportsJsonObject
              ? { type: "json_object" }
              : undefined,
          },
          { signal: controller.signal }
        );

        const output = completion.choices[0]?.message?.content;
        if (output && output.trim().length > 0) {
          if (isUpstreamProviderError(output)) {
            console.warn(`OpenRouter model ${model} returned provider error payload, trying next...`);
            continue;
          }
          return {
            text: output,
            modelUsed: model,
            provider: "openrouter",
          };
        }
      } catch (err: any) {
        console.warn(`OpenRouter model ${model} failed:`, err?.message || err);
      } finally {
        clearTimeout(timer);
      }
    }
  }

  // Optional secondary backup only if GEMINI_API_KEY is configured and budget remains
  const gemini = getGeminiClient();
  if (gemini && deadline - Date.now() >= 1_200) {
    const candidateGeminiModels = ["gemini-2.5-flash", "gemini-2.0-flash"];
    const promptText =
      options.prompt ||
      builtMessages
        .filter((m) => m.role !== "system")
        .map((m) => `${m.role}: ${typeof m.content === "string" ? m.content : ""}`)
        .join("\n\n");

    for (const gModel of candidateGeminiModels) {
      if (deadline - Date.now() < 1_000) break;
      try {
        const model = gemini.getGenerativeModel({
          model: gModel,
          generationConfig: options.jsonMode
            ? {
                responseMimeType: "application/json",
                temperature: options.temperature ?? 0.5,
                maxOutputTokens: options.maxTokens ?? 1400,
              }
            : {
                temperature: options.temperature ?? 0.5,
                maxOutputTokens: options.maxTokens ?? 1400,
              },
          systemInstruction: options.systemPrompt,
        });

        const res = await model.generateContent(promptText);
        const text = res.response.text();
        if (text && text.trim().length > 0) {
          return {
            text,
            modelUsed: gModel,
            provider: "gemini",
          };
        }
      } catch (geminiErr: any) {
        console.warn(`Gemini fallback ${gModel} failed:`, geminiErr?.message || geminiErr);
      }
    }
  }

  throw new Error(
    "No AI provider responded within timeout. Verify OPENROUTER_API_KEY or retry shortly."
  );
}

/**
 * Executes an AI request and validates the JSON response against a Zod schema,
 * performing one corrective retry only if sufficient wall-clock budget (>= 2.5s) remains.
 */
export async function callAiStructured<T>(
  options: AiRequestOptions,
  schema: z.ZodType<T>
): Promise<{ data: T; modelUsed: string; provider: "openrouter" | "gemini" }> {
  const totalBudgetMs = options.totalBudgetMs ?? 8_000;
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
      timeoutMs: Math.min(options.timeoutMs ?? 4_500, remainingBudget),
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
