import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";

// Get notifications for the authenticated user
export const getNotifications = query({
  args: {
    userId: v.optional(v.string()),
  },
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const now = Date.now();
    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .take(100);

    return notifications.filter((n) => !n.expiresAt || n.expiresAt > now);
  },
});

// Get unread notifications count for the authenticated user
export const getUnreadCount = query({
  args: {
    userId: v.optional(v.string()),
  },
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user_read", (q) =>
        q.eq("userId", identity.subject).eq("read", false)
      )
      .collect();

    return notifications.length;
  },
});

// Internal notification creation (never exposed directly to untrusted clients)
export const createNotification = internalMutation({
  args: {
    userId: v.string(),
    title: v.string(),
    message: v.string(),
    type: v.union(
      v.literal("interview_scheduled"),
      v.literal("interview_result"),
      v.literal("interview_reminder"),
      v.literal("system")
    ),
    link: v.optional(v.string()),
    expiresAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("notifications", {
      userId: args.userId,
      title: args.title,
      message: args.message,
      type: args.type,
      read: false,
      link: args.link,
      createdAt: Date.now(),
      expiresAt: args.expiresAt,
    });
  },
});

// Mark notification as read (ownership enforced)
export const markAsRead = mutation({
  args: {
    notificationId: v.id("notifications"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const notification = await ctx.db.get(args.notificationId);
    if (!notification) return;
    if (notification.userId !== identity.subject) {
      throw new Error("Forbidden");
    }

    await ctx.db.patch(args.notificationId, { read: true });
  },
});

// Mark all notifications as read for the authenticated user
export const markAllAsRead = mutation({
  args: {
    userId: v.optional(v.string()),
  },
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user_read", (q) =>
        q.eq("userId", identity.subject).eq("read", false)
      )
      .collect();

    for (const notification of notifications) {
      await ctx.db.patch(notification._id, { read: true });
    }
  },
});

// Delete a notification (ownership enforced)
export const deleteNotification = mutation({
  args: {
    notificationId: v.id("notifications"),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const notification = await ctx.db.get(args.notificationId);
    if (!notification) return;
    if (notification.userId !== identity.subject) {
      throw new Error("Forbidden");
    }

    await ctx.db.delete(args.notificationId);
  },
});

// Delete all notifications for the authenticated user
export const deleteAllNotifications = mutation({
  args: {
    userId: v.optional(v.string()),
  },
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthorized");

    const notifications = await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .collect();

    for (const notification of notifications) {
      await ctx.db.delete(notification._id);
    }
  },
});
