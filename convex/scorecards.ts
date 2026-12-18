import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const saveScorecard = mutation({
  args: {
    interviewId: v.id("interviews"),
    verdict: v.string(),
    overallScore: v.number(),
    payload: v.string(),
    modelUsed: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    const interview = await ctx.db.get(args.interviewId);
    if (!interview) throw new Error("Interview not found");

    if (
      user?.role !== "interviewer" &&
      !interview.interviewerIds.includes(identity.subject)
    ) {
      throw new Error("Only interviewers can save scorecards");
    }

    const existing = await ctx.db
      .query("scorecards")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.interviewId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        verdict: args.verdict,
        overallScore: args.overallScore,
        payload: args.payload,
        modelUsed: args.modelUsed,
        createdBy: identity.subject,
        createdAt: Date.now(),
      });
      return existing._id;
    }

    return await ctx.db.insert("scorecards", {
      interviewId: args.interviewId,
      createdBy: identity.subject,
      verdict: args.verdict,
      overallScore: args.overallScore,
      payload: args.payload,
      modelUsed: args.modelUsed,
      createdAt: Date.now(),
    });
  },
});

export const getScorecardByInterview = query({
  args: { interviewId: v.id("interviews") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("scorecards")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.interviewId))
      .first();
  },
});
