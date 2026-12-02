import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { completeOrder, settleDueOrders } from "@/lib/finance";
import { jsonError } from "@/lib/http";

export async function GET(request: NextRequest) {
  try {
    await settleDueOrders();
    const user = await requireUser(request);
    const orders = await db.order.findMany({
      where: { userId: user.id },
      include: { product: { select: { name: true, imageUrl: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ orders });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not load orders.", 401);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireUser(request);
    if (user.status !== "APPROVED" && user.role !== "SUPER_ADMIN") return jsonError("Your account is awaiting approval.", 403);
    const { orderId, action } = await request.json() as { orderId?: string; action?: string };
    if (!orderId || action !== "confirm") return jsonError("Invalid order action.");
    const order = await db.order.findUnique({ where: { id: orderId } });
    if (!order || order.userId !== user.id) return jsonError("Order not found.", 404);
    if (order.status !== "INCOMING") return jsonError("This order is no longer incoming.", 409);
    const required = order.baseCents * order.quantity;
    await db.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: user.id, availableCents: { gte: required } },
        data: { availableCents: { decrement: required }, frozenCents: { increment: required } },
      });
      if (updated.count !== 1) throw new Error("Insufficient available balance to dispatch this order.");
      const now = new Date();
      await tx.order.update({
        where: { id: order.id },
        data: { status: "IN_PROGRESS", dispatchedAt: now, settlesAt: new Date(now.getTime() + order.durationSeconds * 1000) },
      });
      await tx.ledgerEntry.create({
        data: { userId: user.id, type: "ORDER_FREEZE", amountCents: required, description: `Capital reserved for ${order.productId}` },
      });
      await tx.notification.create({
        data: { userId: user.id, title: "Order dispatched", body: "Order capital has moved to your in-order balance." },
      });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Could not dispatch order.");
  }
}
