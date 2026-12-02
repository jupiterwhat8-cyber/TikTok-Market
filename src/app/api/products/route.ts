import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim();
  const category = request.nextUrl.searchParams.get("category");
  const [products, user] = await Promise.all([
    db.product.findMany({
    where: {
      ...(category && category !== "All" ? { category } : {}),
      ...(query ? { OR: [{ name: { contains: query } }, { category: { contains: query } }] } : {}),
    },
    orderBy: { createdAt: "asc" },
    }),
    getUser(request),
  ]);
  const favorites = user ? await db.favorite.findMany({ where: { userId: user.id }, select: { productId: true } }) : [];
  const favoriteIds = new Set(favorites.map((favorite) => favorite.productId));
  return NextResponse.json({ products: products.map((product) => ({ ...product, isFavorited: favoriteIds.has(product.id) })) });
}
