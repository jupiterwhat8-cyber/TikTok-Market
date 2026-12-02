import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const thread = await db.chatThread.findUnique({ where: { userId: user.id }, select: { id: true, userId: true, createdAt: true, updatedAt: true } });
    const messages = thread ? await db.chatMessage.findMany({
      where: { threadId: thread.id },
      orderBy: { createdAt: "desc" },
      take: 300,
    }) : [];
    return NextResponse.json({ thread: thread ? { ...thread, messages: messages.reverse() } : null });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not load chat.", 401);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const { body, imageUrl } = await request.json() as { body?: string; imageUrl?: string };
    if (!body?.trim() && !imageUrl?.startsWith("/uploads/")) return jsonError("Write a message or attach an image.");
    if (body && body.length > 4000) return jsonError("Messages may not exceed 4,000 characters.");
    const thread = await db.chatThread.findUnique({ where: { userId: user.id } });
    if (!thread) return jsonError("Customer service thread is unavailable.", 404);
    const message = await db.chatMessage.create({
      data: { threadId: thread.id, senderId: user.id, senderRole: user.role, body: body?.trim() || null, imageUrl, deliveredAt: new Date() },
    });
    await db.chatThread.update({ where: { id: thread.id }, data: { updatedAt: new Date() } });
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not send message.", 401);
  }
}
