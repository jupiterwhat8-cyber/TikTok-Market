import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { calculateTier, completeOrder } from "@/lib/finance";
import { toCents } from "@/lib/money";
import { jsonError } from "@/lib/http";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const section = request.nextUrl.searchParams.get("section") ?? "overview";
    if (section === "users") {
      const users = await db.user.findMany({
        where: { role: "USER" },
        select: { id: true, shopName: true, identifier: true, phone: true, email: true, location: true, inviteCode: true, idFrontUrl: true, idBackUrl: true, avatarUrl: true, status: true, availableCents: true, frozenCents: true, createdAt: true, _count: { select: { imports: true, orders: true } } },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ users });
    }
    if (section === "orders") {
      const orders = await db.order.findMany({ include: { user: { select: { shopName: true } }, product: { select: { name: true, imageUrl: true } } }, orderBy: { createdAt: "desc" } });
      return NextResponse.json({ orders });
    }
    if (section === "imports") {
      const userId = request.nextUrl.searchParams.get("userId");
      if (!userId) return jsonError("Select a seller first.");
      const imports = await db.shopProduct.findMany({ where: { userId }, include: { product: { select: { id: true, name: true, baseCents: true, variants: true } } }, orderBy: { createdAt: "desc" } });
      return NextResponse.json({ imports });
    }
    if (section === "finance") {
      const [deposits, withdrawals] = await Promise.all([
        db.deposit.findMany({ include: { user: { select: { shopName: true, identifier: true } } }, orderBy: { createdAt: "desc" } }),
        db.withdrawal.findMany({ include: { user: { select: { shopName: true, identifier: true } } }, orderBy: { createdAt: "desc" } }),
      ]);
      return NextResponse.json({ deposits, withdrawals });
    }
    if (section === "chat") {
      const threads = await db.chatThread.findMany({ include: { user: { select: { id: true, shopName: true, identifier: true, status: true } }, messages: { orderBy: { createdAt: "desc" }, take: 100 } }, orderBy: { updatedAt: "desc" } });
      return NextResponse.json({ threads: threads.map((thread) => ({ ...thread, messages: thread.messages.reverse() })) });
    }
    const [userCount, pendingCount, orderCount, tiers, settings] = await Promise.all([
      db.user.count({ where: { role: "USER" } }),
      db.user.count({ where: { role: "USER", status: "PENDING" } }),
      db.order.count(),
      db.profitTier.findMany({ orderBy: { minCents: "asc" } }),
      db.setting.findUnique({ where: { key: "paymentDetails" } }),
    ]);
    return NextResponse.json({ stats: { userCount, pendingCount, orderCount }, tiers, paymentDetails: settings ? JSON.parse(settings.value) : null });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Admin access required.", 401);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const body = await request.json() as Record<string, unknown>;
    const action = body.action;
    if (action === "user-status") {
      const status = body.status;
      if (!["APPROVED", "FROZEN", "BANNED", "PENDING"].includes(String(status))) return jsonError("Invalid account status.");
      const user = await db.user.update({ where: { id: String(body.userId) }, data: { status: status as "APPROVED" | "FROZEN" | "BANNED" | "PENDING" } });
      await db.notification.create({ data: { userId: user.id, title: status === "APPROVED" ? "Account approved" : "Account status updated", body: status === "APPROVED" ? "Your seller account is verified and ready to use." : `Your account status is now ${String(status).toLowerCase()}.` } });
      return NextResponse.json({ ok: true });
    }
    if (action === "dispatch") {
      const userId = String(body.userId ?? "");
      const productId = String(body.productId ?? "");
      const quantity = Number(body.quantity ?? 1);
      const requestedDuration = body.durationSeconds == null || body.durationSeconds === "" ? null : Number(body.durationSeconds);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) return jsonError("Quantity must be between 1 and 10,000.");
      if (requestedDuration !== null && (!Number.isInteger(requestedDuration) || requestedDuration < 60 || requestedDuration > 31536000)) return jsonError("Settlement duration must be from 1 minute to 1 year.");
      if (!String(body.buyerName ?? "").trim() || !String(body.deliveryLocation ?? "").trim()) return jsonError("Buyer name and delivery location are required.");
      const [user, imported] = await Promise.all([
        db.user.findUnique({ where: { id: userId }, select: { id: true, status: true } }),
        db.shopProduct.findFirst({ where: { userId, productId }, include: { product: true } }),
      ]);
      if (!user || user.status !== "APPROVED" || !imported) return jsonError("Select an approved seller and one of their imported products.");
      const baseCents = imported.product.baseCents;
      const tier = await calculateTier(baseCents * quantity);
      const durationSeconds = requestedDuration ?? tier.durationSeconds;
      const requestedPercent = body.profitPercent == null || body.profitPercent === "" ? tier.percent : Number(body.profitPercent);
      if (!Number.isFinite(requestedPercent) || requestedPercent < 0 || requestedPercent > 100) return jsonError("Profit percentage must be from 0 to 100.");
      const order = await db.order.create({
        data: {
          userId,
          productId,
          quantity,
          baseCents,
          variant: String(body.variant ?? ""),
          buyerName: String(body.buyerName).trim(),
          deliveryLocation: String(body.deliveryLocation).trim(),
          durationSeconds,
          profitPercent: requestedPercent,
        },
      });
      await db.notification.create({ data: { userId, title: "New incoming order", body: `${imported.product.name} × ${quantity} is ready for dispatch.` } });
      return NextResponse.json({ order }, { status: 201 });
    }
    if (action === "force-complete") {
      const completed = await completeOrder(String(body.orderId ?? ""));
      if (!completed) return jsonError("Order is not active or was already completed.", 409);
      return NextResponse.json({ ok: true });
    }
    if (action === "review-deposit" || action === "review-withdrawal") {
      const approved = body.decision === "approve";
      const id = String(body.id ?? "");
      const result = await db.$transaction(async (tx) => {
        if (action === "review-deposit") {
          const item = await tx.deposit.findUnique({ where: { id } });
          if (!item || item.status !== "PENDING") throw new Error("This deposit is no longer pending.");
          await tx.deposit.update({ where: { id }, data: { status: approved ? "APPROVED" : "REJECTED", reviewedAt: new Date() } });
          if (approved) {
            await tx.user.update({ where: { id: item.userId }, data: { availableCents: { increment: item.amountCents } } });
            await tx.ledgerEntry.create({ data: { userId: item.userId, type: "DEPOSIT", amountCents: item.amountCents, description: "Deposit approved" } });
          }
          return item.userId;
        }
        const item = await tx.withdrawal.findUnique({ where: { id } });
        if (!item || item.status !== "PENDING") throw new Error("This withdrawal is no longer pending.");
        await tx.withdrawal.update({ where: { id }, data: { status: approved ? "APPROVED" : "REJECTED", reviewedAt: new Date() } });
        if (!approved) {
          await tx.user.update({ where: { id: item.userId }, data: { availableCents: { increment: item.amountCents } } });
          await tx.ledgerEntry.create({ data: { userId: item.userId, type: "REFUND", amountCents: item.amountCents, description: "Rejected withdrawal refunded" } });
        }
        return item.userId;
      });
      await db.notification.create({ data: { userId: result, title: `${action === "review-deposit" ? "Deposit" : "Withdrawal"} ${approved ? "approved" : "rejected"}`, body: approved ? "Your request has been approved." : "Your request was rejected and applicable funds were returned." } });
      return NextResponse.json({ ok: true });
    }
    if (action === "save-settings") {
      const paymentDetails = {
        bankName: String(body.bankName ?? "").slice(0, 100),
        accountName: String(body.accountName ?? "").slice(0, 100),
        accountNumber: String(body.accountNumber ?? "").slice(0, 100),
        qrImageUrl: String(body.qrImageUrl ?? "").startsWith("/uploads/") ? String(body.qrImageUrl) : "",
      };
      await db.setting.upsert({ where: { key: "paymentDetails" }, update: { value: JSON.stringify(paymentDetails) }, create: { key: "paymentDetails", value: JSON.stringify(paymentDetails) } });
      return NextResponse.json({ ok: true });
    }
    if (action === "save-tiers") {
      if (!Array.isArray(body.tiers) || body.tiers.length !== 6) return jsonError("Provide all six profit tiers.");
      const tiers = body.tiers as { id: string; minCents: number; maxCents: number; percent: number; durationSeconds: number }[];
      const sorted = [...tiers].sort((a, b) => a.minCents - b.minCents);
      if (sorted[0]?.minCents !== 1 || sorted[sorted.length - 1]?.maxCents !== 1000000) return jsonError("Profit tiers must cover $0.01 through $10,000.00.");
      for (let i = 0; i < sorted.length; i++) {
        const tier = sorted[i];
        if (!Number.isInteger(tier.minCents) || !Number.isInteger(tier.maxCents) || tier.minCents < 1 || tier.maxCents < tier.minCents || tier.percent < 0 || tier.percent > 100 || !Number.isInteger(tier.durationSeconds) || tier.durationSeconds < 60) return jsonError("Profit tier values are invalid.");
        if (i > 0 && sorted[i - 1].maxCents + 1 !== tier.minCents) return jsonError("Profit tiers must be contiguous without gaps or overlaps.");
      }
      await db.$transaction(sorted.map((tier) => db.profitTier.update({ where: { id: tier.id }, data: { minCents: tier.minCents, maxCents: tier.maxCents, percent: tier.percent, durationSeconds: tier.durationSeconds } })));
      return NextResponse.json({ ok: true });
    }
    if (action === "admin-message") {
      const threadId = String(body.threadId ?? "");
      const text = typeof body.body === "string" ? body.body.trim() : "";
      const imageUrl = typeof body.imageUrl === "string" && body.imageUrl.startsWith("/uploads/") ? body.imageUrl : null;
      if (!text && !imageUrl) return jsonError("Write a message or attach an image.");
      if (text.length > 4000) return jsonError("Messages may not exceed 4,000 characters.");
      const message = await db.chatMessage.create({ data: { threadId, senderRole: "SUPER_ADMIN", body: text || null, imageUrl, deliveredAt: new Date() } });
      await db.chatThread.update({ where: { id: threadId }, data: { updatedAt: new Date() } });
      return NextResponse.json({ message }, { status: 201 });
    }
    return jsonError("Unsupported admin action.");
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Admin action failed.");
  }
}
