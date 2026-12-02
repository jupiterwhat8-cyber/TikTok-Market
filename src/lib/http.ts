import { NextResponse } from "next/server";

export function errorResponse(error: unknown) {
  if (!(error instanceof Error)) {
    console.error("Unexpected API error:", error);
    return NextResponse.json({ error: "Unexpected server error." }, { status: 500 });
  }

  if (error.message === "UNAUTHORIZED") return jsonError("Authentication required.", 401);
  if (error.message === "FORBIDDEN") return jsonError("Administrator access required.", 403);
  if (error.message === "ACCOUNT_UNAVAILABLE") return jsonError("This account is currently unavailable.", 403);

  const code = "code" in error && typeof error.code === "string" ? error.code : "";
  if (code === "P2002") return jsonError("A record with these details already exists.", 409);
  if (code === "P2025") return jsonError("The requested record was not found.", 404);
  if (code.startsWith("P") || error.name.startsWith("Prisma")) {
    console.error("Database API error:", code);
    return jsonError("A database error occurred.", 500);
  }

  return jsonError(error.message, 400);
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
