import { NextRequest, NextResponse } from "next/server";
import { stat } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";

const schema = z.object({
  shopName: z.string().trim().min(2).max(80),
  identifier: z.string().trim().min(5).max(160),
  password: z.string().min(8).max(128),
  location: z.string().trim().min(3).max(240),
  inviteCode: z.string().trim().max(40).optional().default(""),
  idFrontUrl: z.string().startsWith("/uploads/"),
  idBackUrl: z.string().startsWith("/uploads/"),
  agreed: z.literal(true),
});

async function uploadedFileExists(url: string) {
  if (!/^\/uploads\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(url)) return false;
  try {
    const info = await stat(path.join(process.cwd(), "public", url.slice(1)));
    return info.isFile();
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = schema.parse(await request.json());
    if (!(await uploadedFileExists(data.idFrontUrl)) || !(await uploadedFileExists(data.idBackUrl))) {
      return jsonError("Upload both identity card images before registering.");
    }
    const identifier = data.identifier.toLowerCase();
    const existing = await db.user.findUnique({ where: { identifier }, select: { id: true } });
    if (existing) return jsonError("An account already uses this phone number or email.", 409);

    const isEmail = identifier.includes("@");
    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await db.$transaction(async (tx) => tx.user.create({
      data: {
        shopName: data.shopName,
        identifier,
        email: isEmail ? identifier : null,
        phone: isEmail ? null : identifier,
        passwordHash,
        location: data.location,
        inviteCode: data.inviteCode || null,
        idFrontUrl: data.idFrontUrl,
        idBackUrl: data.idBackUrl,
        thread: {
          create: {
            messages: {
              create: {
                system: true,
                body: `Welcome to Tiktok Market, ${data.shopName}! Our support team is here to help.`,
                deliveredAt: new Date(),
              },
            },
          },
        },
      },
      select: { id: true, shopName: true, status: true },
    }));
    await createSession(user.id);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return jsonError(error.issues[0]?.message ?? "Invalid registration details.");
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) return jsonError("An account already uses this phone number or email.", 409);
    return jsonError(error instanceof Error ? error.message : "Registration failed.");
  }
}
