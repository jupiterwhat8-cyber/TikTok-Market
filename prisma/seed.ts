import { PrismaClient, Role, AccountStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const products = [
  ["Nova X Pro Smartphone", "Electronics", 89900, 109900, "Bestseller", "smartphone"],
  ["Aero ANC Wireless Headphones", "Electronics", 12900, 19900, "Top rated", "headphones"],
  ["4K Ultra HD Smart TV 55-inch", "Electronics", 54900, 69900, "Deal", "smart-tv"],
  ["ProBook 14 Laptop", "Electronics", 129900, 149900, "Premium", "laptop"],
  ["Mini Portable Bluetooth Speaker", "Electronics", 3900, 5900, "Popular", "speaker"],
  ["8-in-1 USB-C Hub", "Electronics", 2900, 4900, "Deal", "usb-hub"],
  ["Mirrorless Creator Camera", "Electronics", 849900, 899900, "Premium", "camera"],
  ["Wireless Charging Pad", "Electronics", 1500, 2500, "Value pick", "charger"],
  ["Smart Fitness Watch", "Watches", 8900, 12900, "Bestseller", "watch"],
  ["Classic Chronograph Watch", "Watches", 18900, 24900, "New", "chronograph"],
  ["Minimalist Mesh Watch", "Watches", 6900, 9900, "Popular", "mesh-watch"],
  ["Kids GPS Smart Watch", "Watches", 7900, 10900, "Top rated", "kids-watch"],
  ["Leather Weekender Duffel", "Bags", 15900, 22900, "Premium", "duffel"],
  ["Everyday Canvas Backpack", "Bags", 4900, 7900, "Bestseller", "backpack"],
  ["Crossbody Travel Sling", "Bags", 2900, 4500, "Deal", "sling"],
  ["Structured Tote Bag", "Bags", 5900, 8900, "New", "tote"],
  ["Carry-on Spinner Suitcase", "Bags", 19900, 25900, "Top rated", "suitcase"],
  ["Hydrating Skin Care Set", "Beauty", 3900, 5900, "Popular", "skincare"],
  ["Vitamin C Brightening Serum", "Beauty", 1800, 2900, "Bestseller", "serum"],
  ["Professional Hair Dryer", "Beauty", 7900, 10900, "Deal", "hair-dryer"],
  ["Silk Finish Makeup Kit", "Beauty", 4900, 6900, "New", "makeup"],
  ["Daily Mineral Sunscreen SPF50", "Beauty", 1500, 2200, "Top rated", "sunscreen"],
  ["Ceramic Air Fryer 6L", "Home Appliances", 12900, 16900, "Bestseller", "air-fryer"],
  ["Robot Vacuum with Mapping", "Home Appliances", 39900, 49900, "Premium", "robot-vacuum"],
  ["Espresso Coffee Machine", "Home Appliances", 24900, 32900, "Popular", "espresso"],
  ["Quiet Air Purifier", "Home Appliances", 18900, 24900, "Top rated", "air-purifier"],
  ["Compact Countertop Blender", "Home Appliances", 5900, 8500, "Deal", "blender"],
  ["Smart LED Desk Lamp", "Home Appliances", 2900, 4200, "Value pick", "desk-lamp"],
  ["Portable Power Station 2kWh", "Electronics", 850000, 899900, "Premium", "power-station"],
  ["4K Action Camera Kit", "Electronics", 29900, 37900, "Deal", "action-camera"],
  ["Premium Noise-isolating Earbuds", "Electronics", 8900, 12900, "Bestseller", "earbuds"],
  ["Stainless Steel Cookware Set", "Home Appliances", 14900, 19900, "Popular", "cookware"],
  ["Travel Organizer Packing Cubes", "Bags", 2200, 3400, "Value pick", "packing-cubes"],
  ["Rechargeable Sonic Toothbrush", "Beauty", 3900, 5500, "Top rated", "toothbrush"],
  ["Automatic Pet Feeder", "Home Appliances", 7900, 10900, "New", "pet-feeder"],
  ["Luxury Automatic Watch", "Watches", 799900, 850000, "Premium", "luxury-watch"],
] as const;

async function main() {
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

  for (const [index, [name, category, baseCents, compareAtCents, badge, image]] of products.entries()) {
    await prisma.product.upsert({
      where: { slug: image },
      update: {},
      create: {
        slug: image,
        name,
        category,
        baseCents,
        compareAtCents,
        badge,
        description: `${name} combines thoughtful design with reliable everyday performance. Carefully selected for quality, value, and easy resale.`,
        imageUrl: `https://images.unsplash.com/photo-${[
          "1511707171634-5f897ff02aa9",
          "1505740420928-5e560c06d30e",
          "1593359677879-a4bb92f829d1",
          "1496181133206-80ce9b88a853",
          "1608043152269-423dbba4e7e1",
          "1625948515291-69613efd103f",
          "1516035069371-29a1b244cc32",
          "1583394838336-acd977736f90",
        ][index % 8]}?auto=format&fit=crop&w=900&q=85`,
        specifications: { Material: "Premium quality", Warranty: "12 months", "Ships from": "Verified warehouse" },
        variants: { Color: ["Black", "White", "Blue"], Size: ["Standard"] },
      },
    });
  }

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
  console.log(`Seeded admin and ${products.length} catalog products.`);
}

main().finally(() => prisma.$disconnect());
