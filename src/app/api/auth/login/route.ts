import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";

const schema = z.object({
  identifier: z.string().trim().min(3).max(160),
  password: z.string().min(1).max(128),
});

export async function POST(request: NextRequest) {
  try {
    const { identifier, password } = schema.parse(await request.json());
    const user = await db.user.findUnique({ where: { identifier: identifier.toLowerCase() } });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return jsonError("Phone/email or password is incorrect.", 401);
    }
    if (user.status === "BANNED" || user.status === "FROZEN") {
      return jsonError("This account is currently unavailable. Contact customer service.", 403);
    }
    await createSession(user.id);
    return NextResponse.json({
      user: { id: user.id, shopName: user.shopName, role: user.role, status: user.status },
    });
  } catch (error) {
    if (error instanceof z.ZodError) return jsonError(error.issues[0]?.message ?? "Invalid login details.");
    return jsonError(error instanceof Error ? error.message : "Login failed.");
  }
}
