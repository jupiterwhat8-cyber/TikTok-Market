import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("q")?.trim().slice(0, 100);
  const category = searchParams.get("category");
  const page = Number(searchParams.get("page") ?? 1);
  if (!Number.isInteger(page) || page < 1 || page > 10000) {
    return NextResponse.json({ error: "Page must be a whole number between 1 and 10,000." }, { status: 400 });
  }
  const pageSize = 24;
  const where = {
    ...(category && category !== "All" ? { category } : {}),
    ...(query ? { OR: [{ name: { contains: query } }, { category: { contains: query } }] } : {}),
  };
  const [products, user] = await Promise.all([
    db.product.findMany({ where, orderBy: [{ createdAt: "asc" }, { slug: "asc" }], skip: (page - 1) * pageSize, take: pageSize }),
    getUser(request),
  ]);
  const [total, favorites] = await Promise.all([
    db.product.count({ where }),
    user ? db.favorite.findMany({ where: { userId: user.id, productId: { in: products.map((product) => product.id) } }, select: { productId: true } }) : [],
  ]);
  const favoriteIds = new Set(favorites.map((favorite) => favorite.productId));
  return NextResponse.json({
    products: products.map((product) => ({ ...product, isFavorited: favoriteIds.has(product.id) })),
    pagination: { page, pageSize, total, hasMore: page * pageSize < total },
  });
}
