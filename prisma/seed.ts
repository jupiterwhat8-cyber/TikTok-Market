import { readFile } from "node:fs/promises";
import path from "node:path";
import { AccountStatus, Prisma, PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();
const featuredProductSchema = z.union([
  z.tuple([z.string(), z.string(), z.number(), z.number(), z.string(), z.string()]),
  z.tuple([z.string(), z.string(), z.number(), z.number(), z.string(), z.string(), z.string()]),
]);
const catalogEntrySchema = z.object({
  sku: z.string(),
  slug: z.string(),
  legacySlug: z.string().optional(),
  name: z.string(),
  category: z.string(),
  description: z.string(),
  imageUrl: z.string(),
  imageSourceUrl: z.string().url(),
  imageSourceImageUrl: z.string().url(),
  imagePhotographer: z.string().min(1),
  imageLicense: z.string(),
  imageLicenseUrl: z.string().url(),
  sourcePhotoId: z.string(),
  sourceAlt: z.string(),
  baseCents: z.number().int().positive(),
  compareAtCents: z.number().int().positive(),
  badge: z.string(),
  specifications: z.record(z.string(), z.union([z.string(), z.number()])),
  variants: z.record(z.string(), z.array(z.string())),
});

async function loadCatalog() {
  const [manifestContents, featuredContents, photoSourceContents] = await Promise.all([
    readFile(path.join(process.cwd(), "public", "catalog-manifest.json"), "utf8"),
    readFile(path.join(process.cwd(), "prisma", "featured-products.json"), "utf8"),
    readFile(path.join(process.cwd(), "prisma", "photo-sources.json"), "utf8"),
  ]);
  const manifest = z.array(catalogEntrySchema).parse(JSON.parse(manifestContents));
  const featured = z.array(featuredProductSchema).parse(JSON.parse(featuredContents));
  const photoIds = z.array(z.string().min(1)).parse(JSON.parse(photoSourceContents));
  if (manifest.length !== featured.length || photoIds.length !== featured.length) {
    throw new Error(`The photo catalog, featured products, and pinned photo sources must all contain ${featured.length} entries.`);
  }
  for (const [index, product] of featured.entries()) {
    const legacySlug = product[6] || product[5];
    if (manifest[index]?.slug !== product[5] || manifest[index]?.name !== product[0] ||
        manifest[index]?.legacySlug !== legacySlug || manifest[index]?.category !== product[1] ||
        manifest[index]?.sourcePhotoId !== photoIds[index]) {
      throw new Error(`Catalog manifest does not match the legacy featured product at index ${index + 1}.`);
    }
  }
  return manifest;
}

function productData(entry: z.infer<typeof catalogEntrySchema>) {
  return {
    slug: entry.slug,
    name: entry.name,
    category: entry.category,
    description: entry.description,
    imageUrl: entry.imageUrl,
    imageSourceUrl: entry.imageSourceUrl,
    imagePhotographer: entry.imagePhotographer,
    imageLicense: entry.imageLicense,
    baseCents: entry.baseCents,
    compareAtCents: entry.compareAtCents,
    badge: entry.badge,
    specifications: entry.specifications as Prisma.InputJsonObject,
    variants: entry.variants as Prisma.InputJsonObject,
  };
}

async function seedCatalog(manifest: z.infer<typeof catalogEntrySchema>[]) {
  const featured = z.array(featuredProductSchema).parse(
    JSON.parse(await readFile(path.join(process.cwd(), "prisma", "featured-products.json"), "utf8")),
  );

  await prisma.$transaction(async (transaction) => {
    for (const [index, product] of featured.entries()) {
      const entry = manifest[index];
      const previousCatalogSlug = `catalog-${String(index + 1).padStart(5, "0")}`;
      const [legacyRecords, previous] = await Promise.all([
        transaction.product.findMany({
          where: { slug: { in: [product[5], product[6]].filter((slug): slug is string => Boolean(slug)) } },
          select: { id: true },
        }),
        transaction.product.findUnique({ where: { slug: previousCatalogSlug }, select: { id: true } }),
      ]);
      const existingRecords = [...legacyRecords, ...(previous ? [previous] : [])];
      const existingIds = new Set(existingRecords.map((record) => record.id));
      if (existingIds.size > 1) {
        throw new Error(`Both legacy and generated catalog records exist for ${entry.sku}; reconcile them before seeding.`);
      }
      const existing = existingRecords[0];
      const data = productData(entry);
      if (existing) await transaction.product.update({ where: { id: existing.id }, data });
      else await transaction.product.create({ data });
    }

    const obsolete = await transaction.product.findMany({
      where: { slug: { startsWith: "catalog-" } },
      select: {
        id: true,
        slug: true,
        _count: { select: { imports: true, orders: true, favorites: true, likes: true } },
      },
    });
    const generatedSurplus = obsolete.filter((product) => /^catalog-\d{5}$/.test(product.slug));
    const referenced = generatedSurplus.filter((product) =>
      product._count.imports || product._count.orders || product._count.favorites || product._count.likes,
    );
    if (referenced.length) {
      throw new Error(`Cannot remove obsolete generated products with user or order references: ${referenced.map((product) => product.slug).slice(0, 10).join(", ")}.`);
    }
    if (generatedSurplus.length) {
      await transaction.product.deleteMany({ where: { id: { in: generatedSurplus.map((product) => product.id) } } });
    }

    const catalogCount = await transaction.product.count();
    if (catalogCount !== manifest.length) {
      throw new Error(`Expected exactly ${manifest.length} catalog products after seeding; found ${catalogCount}.`);
    }
  }, { timeout: 30000 });
}

async function main() {
  const manifest = await loadCatalog();
  const passwordHash = await bcrypt.hash("12344321", 12);
  await prisma.user.upsert({
    where: { identifier: "jupiterwhat8@gmail.com" },
    update: { passwordHash, role: Role.SUPER_ADMIN, status: AccountStatus.APPROVED },
    create: {
      shopName: "Tiktok Market Admin",
      identifier: "jupiterwhat8@gmail.com",
      email: "jupiterwhat8@gmail.com",
      passwordHash,
      location: "Global",
      role: Role.SUPER_ADMIN,
      status: AccountStatus.APPROVED,
    },
  });

  await seedCatalog(manifest);

  const tiers = [
    [1, 4999, 8],
    [5000, 9999, 9],
    [10000, 49999, 15],
    [50000, 199999, 18],
    [200000, 499999, 22],
    [500000, 1000000, 25],
  ] as const;
  for (const [minCents, maxCents, percent] of tiers) {
    await prisma.profitTier.upsert({
      where: { id: `tier-${minCents}` },
      update: { minCents, maxCents, percent, durationSeconds: 172800 },
      create: { id: `tier-${minCents}`, minCents, maxCents, percent, durationSeconds: 172800 },
    });
  }

  await prisma.setting.upsert({
    where: { key: "paymentDetails" },
    update: {},
    create: { key: "paymentDetails", value: JSON.stringify({ bankName: "Add payment instructions in Admin Settings", accountName: "", accountNumber: "", qrImageUrl: "" }) },
  });
  console.log(`Seeded admin and exactly ${manifest.length} attributed photographic catalog products.`);
}

main().catch((error: unknown) => {
  console.error("Database seed failed:", error);
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
