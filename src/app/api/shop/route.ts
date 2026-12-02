import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const [account, imports] = await Promise.all([
      db.user.findUniqueOrThrow({ where: { id: user.id }, select: { id: true, shopName: true, identifier: true, location: true, status: true, avatarUrl: true, createdAt: true } }),
      db.shopProduct.findMany({ where: { userId: user.id }, include: { product: true }, orderBy: { createdAt: "desc" } }),
    ]);
    return NextResponse.json({ account, imports });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not load shop.", 401);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const { avatarUrl } = await request.json() as { avatarUrl?: string };
    if (!avatarUrl?.startsWith("/uploads/")) return jsonError("Choose a valid profile image.");
    const account = await db.user.update({ where: { id: user.id }, data: { avatarUrl }, select: { avatarUrl: true } });
    return NextResponse.json({ account });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not update profile.", 401);
  }
}
