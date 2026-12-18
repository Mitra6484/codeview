import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const getVotes = query({
  args: {
    interviewId: v.id("interviews"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return {
        votes: [],
        totalVotes: 0,
        passCount: 0,
        passPercentage: 0,
        hasPassed: false,
      };
    }

    const votes = await ctx.db
      .query("votes")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.interviewId))
      .collect();

    const interview = await ctx.db.get(args.interviewId);
    if (!interview) throw new Error("Interview not found");

    const totalVotes = votes.length;
    const passCount = votes.filter((vote) => vote.vote === "pass").length;
    const passPercentage = totalVotes > 0 ? (passCount / totalVotes) * 100 : 0;

    const hasPassed =
      interview.interviewerIds.length <= 2
        ? passCount > 0
        : passPercentage > 50;

    return {
      votes,
      totalVotes,
      passCount,
      passPercentage,
      hasPassed,
    };
  },
});

export const addVote = mutation({
  args: {
    interviewId: v.id("interviews"),
    userId: v.optional(v.string()),
    vote: v.union(v.literal("pass"), v.literal("fail")),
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
      throw new Error("Only interviewers can vote on interviews");
    }

    if (interview.status === "scheduled" || interview.status === "live") {
      throw new Error("Cannot finalize vote while interview is scheduled or live");
    }

    const existingVote = await ctx.db
      .query("votes")
      .withIndex("by_interview_user", (q) =>
        q.eq("interviewId", args.interviewId).eq("userId", identity.subject)
      )
      .first();

    if (existingVote) {
      throw new Error("You have already voted on this interview");
    }

    const voteId = await ctx.db.insert("votes", {
      interviewId: args.interviewId,
      userId: identity.subject,
      vote: args.vote,
      createdAt: new Date().toISOString(),
    });

    const votes = await ctx.db
      .query("votes")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.interviewId))
      .collect();

    const totalVotes = votes.length;
    const passCount = votes.filter((vote) => vote.vote === "pass").length;
    const passPercentage = (passCount / totalVotes) * 100;

    const hasPassed =
      interview.interviewerIds.length <= 2
        ? passCount > 0
        : passPercentage > 50;

    const newStatus = hasPassed ? "succeeded" : "failed";

    await ctx.db.patch(args.interviewId, {
      status: newStatus,
      endTime: interview.endTime ?? Date.now(),
    });

    return voteId;
  },
});
