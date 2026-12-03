import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const catalogDirectory = path.join(root, "public", "catalog");
const featuredProducts = JSON.parse(await readFile(path.join(root, "prisma", "featured-products.json"), "utf8"));
const photoIds = JSON.parse(await readFile(path.join(root, "prisma", "photo-sources.json"), "utf8"));
const prohibitedTerms = /\b(apple|nike|samsung|sony|canon|kodak|dior|chanel|gucci|adidas|rolex|tissot|mvmnt|mvmth|prada|dyson|macbook|iphone|airpods|dji|gopro|fossil|xiaomi|lakme|skin1004|sonicare|philips|delonghi|perfora|vitamix|lefant|the ordinary|leica|pentax|olympus|panasonic|sjcam|osmo)\b/i;
const licenseUrl = "https://unsplash.com/license";

if (!Array.isArray(featuredProducts) || !Array.isArray(photoIds) || featuredProducts.length !== photoIds.length) {
  throw new Error("The featured product list and pinned photo source list must have the same number of entries.");
}
if (new Set(photoIds).size !== photoIds.length || photoIds.some((id) => typeof id !== "string" || !id)) {
  throw new Error("Photo source IDs must be non-empty and unique.");
}

await mkdir(catalogDirectory, { recursive: true });
const existingFiles = await readdir(catalogDirectory);
const expectedPhotoNames = new Set(featuredProducts.map((_, index) => `photo-${String(index + 1).padStart(5, "0")}.jpg`));
const unexpectedFiles = existingFiles.filter((file) => !expectedPhotoNames.has(file));
if (unexpectedFiles.length) {
  throw new Error(`Remove only the superseded generated catalog files before downloading photographs: ${unexpectedFiles.slice(0, 10).join(", ")}`);
}

async function fetchPhoto(photoId) {
  const response = await fetch(`https://unsplash.com/napi/photos/${encodeURIComponent(photoId)}`, {
    headers: { "User-Agent": "TiktokMarketCatalog/1.0" },
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Unsplash metadata request failed for ${photoId}: HTTP ${response.status}.`);
  const photo = await response.json();
  const alt = photo.alt_description || photo.description || "";
  if (photo.id !== photoId || photo.premium !== false || photo.asset_type !== "photo") {
    throw new Error(`Source ${photoId} is not a free, non-premium photograph.`);
  }
  if (!photo.user?.name || !photo.links?.html || !photo.urls?.regular || prohibitedTerms.test(`${alt} ${photo.description || ""} ${photo.slug || ""}`)) {
    throw new Error(`Source ${photoId} is missing attribution or appears to contain a branded product.`);
  }
  const sourceUrl = new URL(photo.urls.regular);
  if (sourceUrl.protocol !== "https:" || sourceUrl.hostname !== "images.unsplash.com" || sourceUrl.searchParams.get("fm") !== "jpg") {
    throw new Error(`Source ${photoId} does not provide an HTTPS JPEG image.`);
  }

  const imageResponse = await fetch(sourceUrl, { signal: AbortSignal.timeout(60000) });
  if (!imageResponse.ok) throw new Error(`Photo download failed for ${photoId}: HTTP ${imageResponse.status}.`);
  const contentType = imageResponse.headers.get("content-type")?.split(";")[0];
  if (contentType !== "image/jpeg") throw new Error(`Source ${photoId} returned ${contentType || "an unknown content type"}, not JPEG.`);
  const image = Buffer.from(await imageResponse.arrayBuffer());
  if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) {
    throw new Error(`Downloaded asset for ${photoId} is not a valid JPEG photograph.`);
  }
  return {
    photoId,
    alt,
    sourceUrl: photo.links.html,
    imageUrl: sourceUrl.toString(),
    photographer: photo.user.name,
    image,
    hash: createHash("sha256").update(image).digest("hex"),
  };
}

const photos = [];
for (let index = 0; index < photoIds.length; index += 1) {
  photos.push(await fetchPhoto(photoIds[index]));
  console.log(`Downloaded photo ${index + 1}/${photoIds.length}: ${photoIds[index]}`);
}

if (new Set(photos.map((photo) => photo.photoId)).size !== photos.length) {
  throw new Error("The catalog contains duplicate Unsplash photo IDs.");
}
if (new Set(photos.map((photo) => photo.imageUrl)).size !== photos.length) {
  throw new Error("The catalog contains duplicate source image URLs.");
}
if (new Set(photos.map((photo) => photo.hash)).size !== photos.length) {
  throw new Error("The downloaded catalog contains byte-identical image files.");
}

const manifest = featuredProducts.map((product, index) => {
  const [name, category, baseCents, compareAtCents, badge, slug, legacySlug] = product;
  const photo = photos[index];
  const sku = `TM-${String(index + 1).padStart(5, "0")}`;
  const color = "Standard";
  return {
    sku,
    slug,
    legacySlug: legacySlug || slug,
    name,
    category,
    description: `${name} is a warehouse-selected ${category.toLowerCase()} item. Product photography is provided for visual reference.`,
    imageUrl: `/catalog/photo-${String(index + 1).padStart(5, "0")}.jpg`,
    imageSourceUrl: photo.sourceUrl,
    imageSourceImageUrl: photo.imageUrl,
    imagePhotographer: photo.photographer,
    imageLicense: "Unsplash License",
    imageLicenseUrl: licenseUrl,
    sourcePhotoId: photo.photoId,
    sourceAlt: photo.alt,
    baseCents,
    compareAtCents,
    badge,
    specifications: { "Catalog SKU": sku, Category: category },
    variants: { Color: [color], Size: ["Standard"] },
  };
});

for (let index = 0; index < photos.length; index += 1) {
  const fileName = `photo-${String(index + 1).padStart(5, "0")}.jpg`;
  await writeFile(path.join(catalogDirectory, fileName), photos[index].image);
}
await writeFile(path.join(root, "public", "catalog-manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
const previewIndexes = [0, 1, 8, 13, 17, 22, 3, 9];
const previewProducts = previewIndexes.map((index) => ({
  name: manifest[index].name,
  category: manifest[index].category,
  baseCents: manifest[index].baseCents,
  image: path.basename(manifest[index].imageUrl),
  badge: manifest[index].badge,
  photographer: manifest[index].imagePhotographer,
  sourceUrl: manifest[index].imageSourceUrl,
}));
await writeFile(
  path.join(root, "static-site", "app", "catalog-preview.json"),
  `${JSON.stringify(previewProducts, null, 2)}\n`,
  "utf8",
);
console.log(`Downloaded ${photos.length} distinct, attributed product photographs.`);
