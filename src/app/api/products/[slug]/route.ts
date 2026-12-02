import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { calculateTier } from "@/lib/finance";

type Context = { params: Promise<{ slug: string }> };

export async function GET(request: NextRequest, context: Context) {
  const { slug } = await context.params;
  const product = await db.product.findUnique({ where: { slug } });
  if (!product) return jsonError("Product not found.", 404);
  const user = await getUser(request);
  const [favorite, like] = user ? await Promise.all([
    db.favorite.findUnique({ where: { userId_productId: { userId: user.id, productId: product.id } } }),
    db.productLike.findUnique({ where: { userId_productId: { userId: user.id, productId: product.id } } }),
  ]) : [null, null];
  return NextResponse.json({ product: { ...product, isFavorited: Boolean(favorite), isLiked: Boolean(like) } });
}

export async function POST(request: NextRequest, context: Context) {
  const user = await getUser(request);
  if (!user) return jsonError("Sign in to use this action.", 401);
  if (user.status !== "APPROVED" && user.role !== "SUPER_ADMIN") return jsonError("Your account is awaiting approval.", 403);
  const { slug } = await context.params;
  const product = await db.product.findUnique({ where: { slug } });
  if (!product) return jsonError("Product not found.", 404);
  const body = await request.json() as { action?: string; quantity?: number; buyerName?: string; deliveryLocation?: string; variant?: string };
  if (body.action === "import") {
    const imported = await db.shopProduct.upsert({
      where: { userId_productId: { userId: user.id, productId: product.id } },
      create: { userId: user.id, productId: product.id, sellingCents: product.baseCents },
      update: {},
    });
    return NextResponse.json({ imported });
  }
  if (body.action === "favorite") {
    const key = { userId: user.id, productId: product.id };
    const exists = await db.favorite.findUnique({ where: { userId_productId: key } });
    if (exists) await db.favorite.delete({ where: { userId_productId: key } });
    else await db.favorite.create({ data: key });
    return NextResponse.json({ active: !exists });
  }
  if (body.action === "like") {
    const key = { userId: user.id, productId: product.id };
    const exists = await db.productLike.findUnique({ where: { userId_productId: key } });
    await db.$transaction(async (tx) => {
      if (exists) {
        await tx.productLike.delete({ where: { userId_productId: key } });
        await tx.product.update({ where: { id: product.id }, data: { likeCount: { decrement: 1 } } });
      } else {
        await tx.productLike.create({ data: key });
        await tx.product.update({ where: { id: product.id }, data: { likeCount: { increment: 1 } } });
      }
    });
    const updated = await db.product.findUniqueOrThrow({ where: { id: product.id }, select: { likeCount: true } });
    return NextResponse.json({ active: !exists, likeCount: updated.likeCount });
  }
  if (body.action === "buy") {
    const quantity = Number(body.quantity ?? 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) return jsonError("Quantity must be between 1 and 10,000.");
    if (!body.buyerName?.trim() || !body.deliveryLocation?.trim()) return jsonError("Buyer name and delivery location are required.");
    const imported = await db.shopProduct.findUnique({ where: { userId_productId: { userId: user.id, productId: product.id } } });
    if (!imported) return jsonError("Add this product to your shop before placing an order.");
    const tier = await calculateTier(product.baseCents * quantity);
    const order = await db.order.create({
      data: {
        userId: user.id,
        productId: product.id,
        quantity,
        baseCents: product.baseCents,
        variant: body.variant || null,
        buyerName: body.buyerName.trim(),
        deliveryLocation: body.deliveryLocation.trim(),
        profitPercent: tier.percent,
        durationSeconds: tier.durationSeconds,
      },
    });
    await db.notification.create({ data: { userId: user.id, title: "New incoming order", body: `${product.name} × ${quantity} is ready for dispatch.` } });
    return NextResponse.json({ order }, { status: 201 });
  }
  return jsonError("Unsupported product action.");
}
