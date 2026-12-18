import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";

export const getAllInterviews = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    return await ctx.db.query("interviews").collect();
  },
});

export const getMyInterviews = query({
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const candidateInterviews = await ctx.db
      .query("interviews")
      .withIndex("by_candidate_id", (q) => q.eq("candidateId", identity.subject))
      .collect();

    const allInterviews = await ctx.db.query("interviews").collect();
    const seen = new Set(candidateInterviews.map((i) => i._id));

    const interviewerInterviews = allInterviews.filter(
      (interview) =>
        !seen.has(interview._id) &&
        interview.interviewerIds.includes(identity.subject)
    );

    return [...candidateInterviews, ...interviewerInterviews];
  },
});

export const getInterviewByStreamCallId = query({
  args: { streamCallId: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("interviews")
      .withIndex("by_stream_call_id", (q) => q.eq("streamCallId", args.streamCallId))
      .first();
  },
});

export const createInterview = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    startTime: v.number(),
    status: v.union(
      v.literal("scheduled"),
      v.literal("live"),
      v.literal("completed"),
      v.literal("succeeded"),
      v.literal("failed")
    ),
    streamCallId: v.string(),
    candidateId: v.string(),
    interviewerIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (user?.role !== "interviewer" && !args.interviewerIds.includes(identity.subject)) {
      throw new Error("Only interviewers can create interviews");
    }

    return await ctx.db.insert("interviews", {
      ...args,
    });
  },
});

async function createInterviewNotification(
  ctx: any,
  userId: string,
  title: string,
  message: string,
  type: "interview_scheduled" | "interview_result" | "interview_reminder" | "system",
  link?: string
) {
  await ctx.runMutation(internal.notifications.createNotification, {
    userId,
    title,
    message,
    type,
    link,
  });
}

export const scheduleInterview = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    startTime: v.number(),
    status: v.union(
      v.literal("scheduled"),
      v.literal("live"),
      v.literal("completed"),
      v.literal("succeeded"),
      v.literal("failed")
    ),
    streamCallId: v.string(),
    candidateId: v.string(),
    interviewerIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const caller = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();

    if (caller?.role !== "interviewer") {
      throw new Error("Only interviewers can schedule interviews");
    }

    const title = args.title.trim();
    if (!title) throw new Error("Interview title is required");

    const candidate = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.candidateId))
      .first();

    if (!candidate) throw new Error("Candidate not found");

    const interviewId = await ctx.db.insert("interviews", {
      ...args,
      title,
    });

    // Notify candidate (Clerk ID matches NotificationBell query)
    await createInterviewNotification(
      ctx,
      args.candidateId,
      "Interview Scheduled",
      `Your interview for ${title} has been scheduled for ${new Date(args.startTime).toLocaleString()}`,
      "interview_scheduled",
      `/interviews/${interviewId}`
    );

    // Notify interviewers (Clerk IDs)
    for (const interviewerId of args.interviewerIds) {
      await createInterviewNotification(
        ctx,
        interviewerId,
        "New Interview Assignment",
        `You have been assigned to interview ${candidate.name} for ${title}`,
        "interview_scheduled",
        `/dashboard`
      );
    }

    return interviewId;
  },
});

export const updateInterviewStatus = mutation({
  args: {
    id: v.id("interviews"),
    status: v.union(
      v.literal("scheduled"),
      v.literal("live"),
      v.literal("completed"),
      v.literal("succeeded"),
      v.literal("failed")
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const interview = await ctx.db.get(args.id);
    if (!interview) {
      throw new Error("Interview not found");
    }

    const isInterviewer = interview.interviewerIds.includes(identity.subject);
    if (!isInterviewer) {
      throw new Error("Only interviewers can update interview status");
    }

    // Preserve existing endTime when moving completed -> succeeded/failed
    const nextEndTime =
      args.status === "completed"
        ? Date.now()
        : args.status === "succeeded" || args.status === "failed"
        ? interview.endTime ?? Date.now()
        : interview.endTime;

    await ctx.db.patch(args.id, {
      status: args.status,
      endTime: nextEndTime,
    });

    if (args.status === "succeeded" || args.status === "failed") {
      const candidate = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", interview.candidateId))
        .first();

      const votes = await ctx.db
        .query("votes")
        .withIndex("by_interview", (q) => q.eq("interviewId", args.id))
        .collect();

      const passCount = votes.filter((vote) => vote.vote === "pass").length;
      const totalVotes = votes.length;
      const passPercentage = totalVotes > 0 ? (passCount / totalVotes) * 100 : 0;

      // Always write Clerk ID (interview.candidateId) so NotificationBell queries match
      await createInterviewNotification(
        ctx,
        interview.candidateId,
        args.status === "succeeded" ? "Congratulations! You Passed" : "Interview Result",
        args.status === "succeeded"
          ? `Great news! You passed your interview for ${interview.title}. (${passCount}/${totalVotes} pass votes, ${passPercentage.toFixed(0)}%)`
          : `Your interview for ${interview.title} has been marked as failed. (${passCount}/${totalVotes} pass votes, ${passPercentage.toFixed(0)}%)`,
        "interview_result",
        `/interviews/${args.id}`
      );

      for (const interviewerId of interview.interviewerIds) {
        if (interviewerId !== identity.subject) {
          await createInterviewNotification(
            ctx,
            interviewerId,
            args.status === "succeeded" ? "Candidate Passed Interview" : "Candidate Failed Interview",
            `${candidate?.name || "The candidate"} has ${args.status === "succeeded" ? "passed" : "failed"} ${interview.title}. Final vote: ${passCount} pass, ${totalVotes - passCount} fail.`,
            "interview_result",
            `/dashboard`
          );
        }
      }
    }

    return await ctx.db.get(args.id);
  },
});

export const deleteInterview = mutation({
  args: {
    id: v.id("interviews"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const interview = await ctx.db.get(args.id);
    if (!interview) throw new Error("Interview not found");

    const isInterviewer = interview.interviewerIds.includes(identity.subject);
    if (!isInterviewer) {
      throw new Error("Only interviewers can delete interviews");
    }

    const votes = await ctx.db
      .query("votes")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.id))
      .collect();
    for (const vote of votes) {
      await ctx.db.delete(vote._id);
    }

    const comments = await ctx.db
      .query("comments")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.id))
      .collect();
    for (const comment of comments) {
      await ctx.db.delete(comment._id);
    }

    const scorecards = await ctx.db
      .query("scorecards")
      .withIndex("by_interview", (q) => q.eq("interviewId", args.id))
      .collect();
    for (const sc of scorecards) {
      await ctx.db.delete(sc._id);
    }

    // Clean up orphaned candidate notifications pointing to this deleted interview
    const candidateNotifications = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", interview.candidateId))
      .collect();
    const targetLink = `/interviews/${args.id}`;
    for (const n of candidateNotifications) {
      if (n.link === targetLink) {
        await ctx.db.delete(n._id);
      }
    }

    await ctx.db.delete(args.id);
  },
});

export const updateInterview = mutation({
  args: {
    id: v.id("interviews"),
    title: v.string(),
    description: v.optional(v.string()),
    startTime: v.number(),
    candidateId: v.string(),
    interviewerIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const interview = await ctx.db.get(args.id);
    if (!interview) {
      throw new Error("Interview not found. It may have been deleted.");
    }

    const isInterviewer = interview.interviewerIds.includes(identity.subject);
    if (!isInterviewer) {
      throw new Error("Only interviewers can edit interviews");
    }
    if (interview.status !== "scheduled") {
      throw new Error("Only scheduled interviews can be edited");
    }

    const title = args.title.trim();
    if (!title) throw new Error("Interview title is required");

    const candidate = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.candidateId))
      .first();
    if (!candidate) throw new Error("Selected candidate not found");

    return await ctx.db.patch(args.id, {
      title,
      description: args.description,
      startTime: args.startTime,
      candidateId: args.candidateId,
      interviewerIds: args.interviewerIds,
    });
  },
});

export const sendInterviewReminder = mutation({
  args: {
    interviewId: v.id("interviews"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const interview = await ctx.db.get(args.interviewId);
    if (!interview) {
      throw new Error("Interview not found");
    }

    if (!interview.interviewerIds.includes(identity.subject)) {
      throw new Error("Only interviewers can dispatch reminders");
    }

    const candidate = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", interview.candidateId))
      .first();

    const startTime = new Date(interview.startTime);
    const timeUntilInterview = startTime.getTime() - Date.now();

    if (timeUntilInterview > 0 && timeUntilInterview <= 24 * 60 * 60 * 1000) {
      await createInterviewNotification(
        ctx,
        interview.candidateId,
        "Interview Reminder",
        `Your interview for ${interview.title} is scheduled for ${startTime.toLocaleString()}`,
        "interview_reminder",
        `/interviews/${args.interviewId}`
      );

      for (const interviewerId of interview.interviewerIds) {
        await createInterviewNotification(
          ctx,
          interviewerId,
          "Interview Reminder",
          `You have an interview with ${candidate?.name || "the candidate"} for ${interview.title} at ${startTime.toLocaleString()}`,
          "interview_reminder",
          `/dashboard`
        );
      }
    }
  },
});

export const getInterview = query({
  args: { id: v.id("interviews") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db.get(args.id);
  },
});
