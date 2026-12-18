import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { WebhookEvent } from "@clerk/nextjs/server";
import { Webhook } from "svix";
import { internal } from "./_generated/api";

const http = httpRouter();

http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new Error("Missing CLERK_WEBHOOK_SECRET environment variable");
    }

    const svix_id = request.headers.get("svix-id");
    const svix_signature = request.headers.get("svix-signature");
    const svix_timestamp = request.headers.get("svix-timestamp");

    if (!svix_id || !svix_signature || !svix_timestamp) {
      return new Response("No svix headers found", {
        status: 400,
      });
    }

    // Must verify exact raw request text for Svix HMAC signature validation
    const body = await request.text();
    const wh = new Webhook(webhookSecret);
    let evt: WebhookEvent;

    try {
      evt = wh.verify(body, {
        "svix-id": svix_id,
        "svix-timestamp": svix_timestamp,
        "svix-signature": svix_signature,
      }) as WebhookEvent;
    } catch (err) {
      console.error("Error verifying webhook:", err);
      return new Response("Invalid webhook signature", { status: 400 });
    }

    const eventType = evt.type;

    if (eventType === "user.created" || eventType === "user.updated") {
      const { id, email_addresses, first_name, last_name, image_url } = evt.data;
      const email = email_addresses?.[0]?.email_address || "";
      const name = `${first_name || ""} ${last_name || ""}`.trim() || email.split("@")[0] || "Engineer";

      try {
        await ctx.runMutation(internal.users.upsertUserFromWebhook, {
          clerkId: id,
          email,
          name,
          image: image_url,
        });
      } catch (error) {
        console.error("Error syncing webhook user:", error);
        return new Response("Error syncing user", { status: 500 });
      }
    } else if (eventType === "user.deleted") {
      const { id } = evt.data;
      if (id) {
        try {
          await ctx.runMutation(internal.users.deleteUserFromWebhook, {
            clerkId: id,
          });
        } catch (error) {
          console.error("Error deleting webhook user:", error);
          return new Response("Error deleting user", { status: 500 });
        }
      }
    }

    return new Response("Webhook processed successfully", { status: 200 });
  }),
});

export default http;
