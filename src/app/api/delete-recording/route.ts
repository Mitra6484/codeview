import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { StreamClient } from "@stream-io/node-sdk";

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

export async function DELETE(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const recordingId = searchParams.get("recordingId");
    const callId = searchParams.get("callId");

    if (!recordingId || !callId) {
      return NextResponse.json(
        { error: "Missing recordingId or callId" },
        { status: 400 }
      );
    }

    if (!SAFE_ID_REGEX.test(recordingId) || !SAFE_ID_REGEX.test(callId)) {
      return NextResponse.json(
        { error: "Invalid recordingId or callId format" },
        { status: 400 }
      );
    }

    const apiKey = process.env.NEXT_PUBLIC_STREAM_API_KEY;
    const apiSecret =
      process.env.STREAM_SECRET_KEY || process.env.STREAM_API_SECRET;

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Stream server credentials are not configured" },
        { status: 500 }
      );
    }

    const streamClient = new StreamClient(apiKey, apiSecret);
    const serverToken = streamClient.generateUserToken({
      user_id: userId,
      role: "admin",
    });

    const response = await fetch(
      `https://video.stream-io-api.com/video/call/default/${encodeURIComponent(
        callId
      )}/recordings/${encodeURIComponent(recordingId)}?api_key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "DELETE",
        headers: {
          Authorization: serverToken,
          "Stream-Auth-Type": "jwt",
          "Content-Type": "application/json",
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      console.error("Stream delete recording error:", response.status, errorText);
      return NextResponse.json(
        { error: "Failed to delete recording from Stream" },
        { status: response.status >= 400 && response.status < 500 ? response.status : 502 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting recording:", error);
    return NextResponse.json(
      { error: "Failed to delete recording" },
      { status: 500 }
    );
  }
}
