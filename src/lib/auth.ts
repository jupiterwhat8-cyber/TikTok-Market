import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";

const cookieName = "market_session";
const secretValue = process.env.SESSION_SECRET;
if (!secretValue && process.env.NODE_ENV === "production") {
  throw new Error("SESSION_SECRET must be configured in production.");
}
const secret = new TextEncoder().encode(secretValue || "local-development-secret-change-before-deploy-please");

export async function createSession(userId: string) {
  const token = await new SignJWT({ userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
  const store = await cookies();
  store.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(cookieName);
}

export async function getUser(request?: NextRequest) {
  const token = request?.cookies.get(cookieName)?.value ?? (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (typeof payload.userId !== "string") return null;
    return db.user.findUnique({ where: { id: payload.userId } });
  } catch {
    return null;
  }
}

export async function requireUser(request?: NextRequest) {
  const user = await getUser(request);
  if (!user) throw new Error("UNAUTHORIZED");
  if (user.status === "BANNED" || user.status === "FROZEN") throw new Error("ACCOUNT_UNAVAILABLE");
  return user;
}

export async function requireAdmin(request?: NextRequest) {
  const user = await requireUser(request);
  if (user.role !== "SUPER_ADMIN") throw new Error("FORBIDDEN");
  return user;
}
