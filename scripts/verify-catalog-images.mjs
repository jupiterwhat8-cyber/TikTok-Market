import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const directory = path.join(root, "public", "catalog");
const files = await readdir(directory);
const manifest = JSON.parse(await readFile(path.join(root, "public", "catalog-manifest.json"), "utf8"));
const featured = JSON.parse(await readFile(path.join(root, "prisma", "featured-products.json"), "utf8"));
const photoIds = JSON.parse(await readFile(path.join(root, "prisma", "photo-sources.json"), "utf8"));
const prohibitedTerms = /\b(apple|nike|samsung|sony|canon|kodak|dior|chanel|gucci|adidas|rolex|tissot|mvmnt|mvmth|prada|dyson|macbook|iphone|airpods|dji|gopro|fossil|xiaomi|lakme|skin1004|sonicare|philips|delonghi|perfora|vitamix|lefant|the ordinary|leica|pentax|olympus|panasonic|sjcam|osmo)\b/i;
const expectedCount = featured.length;
const expectedNames = new Set(Array.from({ length: expectedCount }, (_, index) => `photo-${String(index + 1).padStart(5, "0")}.jpg`));
const digests = new Set();
const imageUrls = new Set();
const sourceImageUrls = new Set();
const sourceUrls = new Set();
const sourceIds = new Set();
const categoryCounts = new Map();
const problems = [];

if (!Array.isArray(manifest) || manifest.length !== expectedCount) {
  problems.push(`Expected ${expectedCount} catalog records; found ${Array.isArray(manifest) ? manifest.length : "an invalid manifest"}.`);
}
if (!Array.isArray(photoIds) || photoIds.length !== expectedCount) {
  problems.push(`Expected ${expectedCount} pinned photo sources; found ${Array.isArray(photoIds) ? photoIds.length : "an invalid source list"}.`);
}
if (files.length !== expectedCount) problems.push(`Expected exactly ${expectedCount} image files; found ${files.length}.`);

for (const file of files) {
  if (!expectedNames.has(file)) {
    problems.push(`Unexpected or non-photographic file in the catalog: ${file}`);
    continue;
  }
  const index = Number(file.slice(6, 11)) - 1;
  const entry = manifest[index];
  const featuredProduct = featured[index];
  const image = await readFile(path.join(directory, file));
  const digest = createHash("sha256").update(image).digest("hex");
  if (digests.has(digest)) problems.push(`Duplicate SHA-256 image content found in ${file}.`);
  digests.add(digest);
  if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) {
    problems.push(`Image is not a valid JPEG photograph: ${file}`);
  }
  if (!entry || !featuredProduct || entry.imageUrl !== `/catalog/${file}` || entry.slug !== featuredProduct[5] ||
      entry.legacySlug !== (featuredProduct[6] || featuredProduct[5]) ||
      entry.name !== featuredProduct[0] || entry.category !== featuredProduct[1] ||
      entry.baseCents !== featuredProduct[2] || entry.compareAtCents !== featuredProduct[3] ||
      entry.sourcePhotoId !== photoIds[index]) {
    problems.push(`Catalog record does not match the product and pinned source for ${file}.`);
    continue;
  }
  if (!entry.imageSourceUrl?.startsWith("https://unsplash.com/photos/") ||
      !entry.imageSourceImageUrl?.startsWith("https://images.unsplash.com/") || !entry.imagePhotographer ||
      entry.imageLicense !== "Unsplash License" || entry.imageLicenseUrl !== "https://unsplash.com/license" ||
      !entry.sourceAlt || /3d render|illustration|vector/i.test(entry.sourceAlt) || prohibitedTerms.test(entry.sourceAlt)) {
    problems.push(`Attribution, license, or photo metadata is invalid for ${file}.`);
  }
  if (imageUrls.has(entry.imageSourceUrl) || sourceImageUrls.has(entry.imageSourceImageUrl) ||
      sourceUrls.has(entry.imageUrl) || sourceIds.has(entry.sourcePhotoId)) {
    problems.push(`Duplicate image URL or photo source ID found for ${file}.`);
  }
  imageUrls.add(entry.imageSourceUrl);
  sourceImageUrls.add(entry.imageSourceImageUrl);
  sourceUrls.add(entry.imageUrl);
  sourceIds.add(entry.sourcePhotoId);
  categoryCounts.set(entry.category, (categoryCounts.get(entry.category) ?? 0) + 1);
}

if (digests.size !== expectedCount) problems.push(`Expected ${expectedCount} unique SHA-256 hashes; found ${digests.size}.`);
if (problems.length) {
  console.error(JSON.stringify({ verifiedFiles: digests.size, expectedCount, problems: problems.slice(0, 30) }, null, 2));
  process.exitCode = 1;
} else {
  console.log(`Verified ${digests.size} real JPEG product photographs; 0 duplicate files or SHA-256 hashes.`);
  console.log(`Verified ${sourceIds.size} unique Unsplash source IDs, image URLs, and photo credits.`);
  console.log(`Category distribution: ${JSON.stringify(Object.fromEntries(categoryCounts))}`);
}
