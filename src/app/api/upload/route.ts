import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";

const contentTypes: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const purpose = form.get("purpose");
  if (!(await getUser(request)) && purpose !== "registration-kyc") return NextResponse.json({ error: "Sign in before uploading." }, { status: 401 });
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file." }, { status: 400 });
  const extension = contentTypes[file.type];
  if (!extension) return NextResponse.json({ error: "Only JPEG, PNG, and WebP images are supported." }, { status: 400 });
  if (file.size < 1 || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Images must be no larger than 5 MB." }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const isJpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const isWebp = bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if ((file.type === "image/png" && !isPng) || (file.type === "image/jpeg" && !isJpeg) || (file.type === "image/webp" && !isWebp)) {
    return NextResponse.json({ error: "The uploaded file content does not match its image type." }, { status: 400 });
  }
  const directory = path.join(process.cwd(), "public", "uploads");
  await mkdir(directory, { recursive: true });
  const name = `${randomUUID()}${extension}`;
  await writeFile(path.join(directory, name), bytes, { flag: "wx" });
  return NextResponse.json({ url: `/uploads/${name}` }, { status: 201 });
}
