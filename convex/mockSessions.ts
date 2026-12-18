import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const saveMockSession = mutation({
  args: {
    personaId: v.string(),
    questionTitle: v.string(),
    language: v.string(),
    overallScore: v.number(),
    recommendation: v.string(),
    payload: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    return await ctx.db.insert("mockSessions", {
      userId: identity.subject,
      personaId: args.personaId,
      questionTitle: args.questionTitle,
      language: args.language,
      overallScore: args.overallScore,
      recommendation: args.recommendation,
      payload: args.payload,
      createdAt: Date.now(),
    });
  },
});

export const getMyMockSessions = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    return await ctx.db
      .query("mockSessions")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .take(20);
  },
});
