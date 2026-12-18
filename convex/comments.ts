import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Add a new comment (userId derived strictly from authenticated identity)
export const addComment = mutation({
  args: {
    interviewId: v.id("interviews"),
    content: v.string(),
    userId: v.optional(v.string()),
    rating: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const trimmed = args.content.trim();
    if (!trimmed) throw new Error("Comment cannot be empty");

    const interview = await ctx.db.get(args.interviewId);
    if (!interview) throw new Error("Interview not found");

    const commentId = await ctx.db.insert("comments", {
      interviewId: args.interviewId,
      content: trimmed,
      userId: identity.subject,
      rating: args.rating,
      createdAt: new Date().toISOString(),
    });

    return commentId;
  },
});

// Delete a comment (verified against authenticated identity)
export const deleteComment = mutation({
  args: {
    commentId: v.id("comments"),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const comment = await ctx.db.get(args.commentId);
    if (!comment) {
      throw new Error("Comment not found");
    }

    if (comment.userId !== identity.subject) {
      throw new Error("You can only delete your own comments");
    }

    await ctx.db.delete(args.commentId);
  },
});

// Get comments for an interview
export const getComments = query({
  args: {
    interviewId: v.id("interviews"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    return await ctx.db
      .query("comments")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.interviewId))
      .collect();
  },
});
