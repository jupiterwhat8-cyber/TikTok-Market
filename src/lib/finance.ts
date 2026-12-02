import { db } from "@/lib/db";

export async function settleDueOrders() {
  const due = await db.order.findMany({
    where: { status: "IN_PROGRESS", settlesAt: { lte: new Date() } },
    select: { id: true },
  });
  for (const order of due) await completeOrder(order.id);
}

export async function completeOrder(orderId: string) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId } });
    if (!order || order.status !== "IN_PROGRESS") return false;
    const profitCents = Math.round(order.baseCents * order.quantity * order.profitPercent / 100);
    const payoutCents = order.baseCents * order.quantity + profitCents;
    await tx.order.update({ where: { id: orderId }, data: { status: "COMPLETED", completedAt: new Date() } });
    await tx.user.update({
      where: { id: order.userId },
      data: { frozenCents: { decrement: order.baseCents * order.quantity }, availableCents: { increment: payoutCents } },
    });
    await tx.ledgerEntry.createMany({
      data: [
        { userId: order.userId, type: "ORDER_RELEASE", amountCents: order.baseCents * order.quantity, description: `Capital released for ${order.productId}` },
        { userId: order.userId, type: "PROFIT", amountCents: profitCents, description: "Order settlement profit" },
      ],
    });
    await tx.notification.create({
      data: { userId: order.userId, title: "Order settled", body: `Your order is complete. $${(payoutCents / 100).toFixed(2)} was returned to available balance.` },
    });
    return true;
  });
}

export async function calculateTier(baseCents: number) {
  const tier = await db.profitTier.findFirst({
    where: { minCents: { lte: baseCents }, maxCents: { gte: baseCents } },
    orderBy: { minCents: "asc" },
  });
  return tier ?? { percent: 0, durationSeconds: 172800 };
}
