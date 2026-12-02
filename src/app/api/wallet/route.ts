import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { toCents } from "@/lib/money";
import { jsonError } from "@/lib/http";

export async function GET(request: NextRequest) {
  try {
    const user = await requireUser(request);
    const [account, ledger, deposits, withdrawals, settings] = await Promise.all([
      db.user.findUniqueOrThrow({ where: { id: user.id }, select: { availableCents: true, frozenCents: true, status: true, avatarUrl: true, shopName: true, payoutAccount: true } }),
      db.ledgerEntry.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 }),
      db.deposit.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
      db.withdrawal.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
      db.setting.findUnique({ where: { key: "paymentDetails" } }),
    ]);
    return NextResponse.json({ account, ledger, deposits, withdrawals, paymentDetails: settings ? JSON.parse(settings.value) : null });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not load wallet.", 401);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    if (user.status !== "APPROVED" && user.role !== "SUPER_ADMIN") return jsonError("Your account is awaiting approval.", 403);
    const body = await request.json() as { action?: string; amount?: number; receiptUrl?: string; payoutAccount?: string; pin?: string };
    if (body.action === "deposit") {
      const amountCents = toCents(body.amount);
      if (!body.receiptUrl?.startsWith("/uploads/")) return jsonError("Upload your payment receipt before submitting.");
      const deposit = await db.deposit.create({ data: { userId: user.id, amountCents, receiptUrl: body.receiptUrl } });
      return NextResponse.json({ deposit }, { status: 201 });
    }
    if (body.action === "withdraw") {
      const amountCents = toCents(body.amount);
      const payoutAccount = body.payoutAccount?.trim() || user.payoutAccount;
      if (!payoutAccount) return jsonError("Save your payout account details before requesting a withdrawal.");
      if (!body.pin || !/^\d{6}$/.test(body.pin)) return jsonError("Withdrawal PIN must contain 6 digits.");
      if (!user.withdrawalPinHash || !(await bcrypt.compare(body.pin, user.withdrawalPinHash))) return jsonError("Withdrawal PIN is incorrect.");
      const withdrawal = await db.$transaction(async (tx) => {
        const reserved = await tx.user.updateMany({
          where: { id: user.id, availableCents: { gte: amountCents } },
          data: { availableCents: { decrement: amountCents } },
        });
        if (reserved.count !== 1) throw new Error("Insufficient available balance.");
        if (payoutAccount !== user.payoutAccount) await tx.user.update({ where: { id: user.id }, data: { payoutAccount } });
        const created = await tx.withdrawal.create({ data: { userId: user.id, amountCents, payoutAccount } });
        await tx.ledgerEntry.create({ data: { userId: user.id, type: "WITHDRAW", amountCents: -amountCents, description: "Withdrawal request reserved for review" } });
        return created;
      });
      return NextResponse.json({ withdrawal }, { status: 201 });
    }
    if (body.action === "set-pin") {
      if (!body.pin || !/^\d{6}$/.test(body.pin)) return jsonError("PIN must contain 6 digits.");
      await db.user.update({ where: { id: user.id }, data: { withdrawalPinHash: await bcrypt.hash(body.pin, 12) } });
      return NextResponse.json({ ok: true });
    }
    if (body.action === "set-payout") {
      const payoutAccount = body.payoutAccount?.trim();
      if (!payoutAccount || payoutAccount.length < 4 || payoutAccount.length > 300) return jsonError("Enter payout details between 4 and 300 characters.");
      await db.user.update({ where: { id: user.id }, data: { payoutAccount } });
      return NextResponse.json({ ok: true });
    }
    return jsonError("Unsupported wallet action.");
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Wallet action failed.");
  }
}
