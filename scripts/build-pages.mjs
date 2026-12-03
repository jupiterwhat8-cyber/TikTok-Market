import { cp, copyFile, mkdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path, { resolve } from "node:path";

const nextCli = resolve("node_modules/next/dist/bin/next");
const verification = spawnSync(process.execPath, [resolve("scripts/verify-catalog-images.mjs")], {
  stdio: "inherit",
});
if (verification.error) throw verification.error;
if (verification.status !== 0) process.exit(verification.status ?? 1);

const result = spawnSync(process.execPath, [nextCli, "build", "static-site"], {
  stdio: "inherit",
});

if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

const outputDirectory = resolve("static-site/out");
const exportedCatalog = path.join(outputDirectory, "catalog");
await mkdir(outputDirectory, { recursive: true });
await cp(resolve("public/catalog"), exportedCatalog, { recursive: true });
await copyFile(resolve("public/catalog-manifest.json"), path.join(outputDirectory, "catalog-manifest.json"));
console.log("Copied the verified, attributed product photography catalog into the Pages export.");
