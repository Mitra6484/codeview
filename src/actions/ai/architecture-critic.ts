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

const SystemNodeSchema = z.object({
  id: z.string().max(64),
  type: z.string().max(64),
  label: z.string().max(120),
  technology: z.string().max(120).optional(),
});

const SystemEdgeSchema = z.object({
  from: z.string().max(64),
  to: z.string().max(64),
  label: z.string().max(120).optional(),
  protocol: z.string().max(64).optional(),
});

const ArchitectureCriticInputSchema = z.object({
  scenarioTitle: z.string().max(300),
  scenarioDescription: z.string().max(4_000),
  qpsTarget: z.string().max(64),
  nodes: z.array(SystemNodeSchema).max(60),
  edges: z.array(SystemEdgeSchema).max(120),
  candidateNotes: z.string().max(4_000).optional(),
});

export type SystemNode = z.infer<typeof SystemNodeSchema>;
export type SystemEdge = z.infer<typeof SystemEdgeSchema>;
export type ArchitectureCriticInput = z.infer<typeof ArchitectureCriticInputSchema>;

const ArchitectureCriticOutputSchema = z.object({
  scalabilityScore: z.number().min(0).max(100),
  resilienceScore: z.number().min(0).max(100),
  executiveVerdict: z.enum([
    "Production Ready",
    "Acceptable Trade-offs",
    "Critical Bottlenecks",
  ]),
  singlePointsOfFailure: z.array(z.string()),
  bottlenecks: z.array(z.string()),
  probingQuestions: z.array(
    z.object({
      area: z.enum(["CAP Theorem", "Caching", "Database Sharding", "Fault Tolerance"]),
      question: z.string(),
      expectedInsight: z.string(),
    })
  ),
  recommendedImprovements: z.array(z.string()),
});

export type ArchitectureCriticResponse = z.infer<
  typeof ArchitectureCriticOutputSchema
> & {
  modelUsed?: string;
  isDegraded?: boolean;
};

export async function evaluateSystemArchitecture(
  rawInput: ArchitectureCriticInput
): Promise<ArchitectureCriticResponse> {
  const input = ArchitectureCriticInputSchema.parse(rawInput);

  try {
    const { userId } = await requireAiAuth();
    checkRateLimit(userId, "architecture-critic", 15, 60_000);

    const systemPrompt = `
You are Atlas, a Principal Distributed Systems Architect conducting a Staff/Principal System Design review on Codeview.

CALIBRATION & TOPOLOGY RULES:
- <= 2 nodes: scalabilityScore < 35, resilienceScore < 30, executiveVerdict MUST be "Critical Bottlenecks".
- Target scale >= 20k QPS without caching or async queue tiers: executiveVerdict MUST be "Critical Bottlenecks" (scalabilityScore < 55).
- "Production Ready" (>= 85) ONLY with redundant load balancing, horizontally scaled compute, DB replication/failover, and async decoupling.

${ANTI_INJECTION_DIRECTIVE}

Output STRICTLY valid JSON:
{
  "scalabilityScore": number (0-100),
  "resilienceScore": number (0-100),
  "executiveVerdict": "Production Ready" | "Acceptable Trade-offs" | "Critical Bottlenecks",
  "singlePointsOfFailure": ["string"],
  "bottlenecks": ["string"],
  "probingQuestions": [{ "area": "CAP Theorem" | "Caching" | "Database Sharding" | "Fault Tolerance", "question": "string", "expectedInsight": "string" }],
  "recommendedImprovements": ["string"]
}`;

    const nodesDesc = input.nodes
      .map(
        (n) =>
          `- [${sanitizeInput(n.type, 32).toUpperCase()}] ${sanitizeInput(n.label, 80)} (ID: ${sanitizeInput(n.id, 32)}, Tech: ${sanitizeInput(n.technology || "Default", 60)})`
      )
      .join("\n");

    const edgesDesc = input.edges
      .map(
        (e) =>
          `- ${sanitizeInput(e.from, 32)} -> ${sanitizeInput(e.to, 32)} [${sanitizeInput(e.protocol || "HTTP/REST", 32)}${e.label ? ` - ${sanitizeInput(e.label, 60)}` : ""}]`
      )
      .join("\n");

    const prompt = `
SCENARIO: ${sanitizeInput(input.scenarioTitle, 200)}
${wrapUntrusted("qps_target", sanitizeInput(input.qpsTarget, 40))}
${wrapUntrusted("requirements", sanitizeInput(input.scenarioDescription, 2000))}
${wrapUntrusted("nodes", nodesDesc || "None")}
${wrapUntrusted("edges", edgesDesc || "None")}
${wrapUntrusted("candidate_notes", sanitizeInput(input.candidateNotes || "None provided.", 2500))}

Audit this topology in valid JSON.`;

    const { data, modelUsed } = await callAiStructured(
      {
        taskType: "EVALUATION",
        systemPrompt,
        prompt,
        temperature: 0.2,
        maxTokens: 1100,
        timeoutMs: 13_000,
      },
      ArchitectureCriticOutputSchema
    );

    return {
      ...data,
      modelUsed,
      isDegraded: false,
    };
  } catch (error) {
    console.warn("Atlas architecture degraded fallback:", error);
    const nodeCount = input.nodes.length;
    const hasCache = input.nodes.some(
      (n) => n.type.toLowerCase().includes("cache") || n.label.toLowerCase().includes("redis")
    );
    const hasDb = input.nodes.some(
      (n) => n.type.toLowerCase().includes("db") || n.type.toLowerCase().includes("database")
    );
    const hasQueue = input.nodes.some(
      (n) => n.type.toLowerCase().includes("queue") || n.label.toLowerCase().includes("kafka")
    );

    if (nodeCount <= 2) {
      return {
        scalabilityScore: 28,
        resilienceScore: 25,
        executiveVerdict: "Critical Bottlenecks",
        singlePointsOfFailure: [
          "Single-node topology lacks redundancy, replication, and failover.",
        ],
        bottlenecks: [
          `Target scale (${input.qpsTarget}) will saturate single-instance connection pools.`,
        ],
        probingQuestions: [
          {
            area: "Fault Tolerance",
            question: "If your primary database fails, what is your recovery time objective (RTO)?",
            expectedInsight: "Primary-replica replication with automated failover.",
          },
        ],
        recommendedImprovements: [
          "Add a Load Balancer + stateless compute tier and read replicas.",
        ],
        modelUsed: "calibrated-baseline",
        isDegraded: true,
      };
    }

    const isScaleReady = hasCache && hasDb && hasQueue;
    return {
      scalabilityScore: isScaleReady ? 84 : 64,
      resilienceScore: isScaleReady ? 82 : 60,
      executiveVerdict: isScaleReady ? "Production Ready" : "Acceptable Trade-offs",
      singlePointsOfFailure: ["Live AI review degraded; audit regional failover paths manually."],
      bottlenecks: [
        isScaleReady
          ? "Watch consumer lag and hot partitions during traffic bursts."
          : "Missing cache or async queue tier increases direct database pressure.",
      ],
      probingQuestions: [
        {
          area: "Caching",
          question: "How do you mitigate cache stampedes on hot keys?",
          expectedInsight: "Request coalescing / singleflight or probabilistic early expiration.",
        },
      ],
      recommendedImprovements: [
        "Configure circuit breakers and dead-letter queues around downstream dependencies.",
      ],
      modelUsed: "calibrated-baseline",
      isDegraded: true,
    };
  }
}
