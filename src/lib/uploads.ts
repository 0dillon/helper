import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { MAX_UPLOAD_BYTES } from "./constants";
import { dataDir } from "./db";
import { AppError } from "./errors";

const uploadPath = (name: string) => path.join(dataDir(), "uploads", path.basename(name));

/** Re-encodes the picture, which proves it is one and drops hidden data such as location. */
export async function saveImage(bytes: Buffer): Promise<string> {
  if (bytes.length > MAX_UPLOAD_BYTES) throw new AppError("Each picture must be 5 MB or smaller.");
  const problem = new AppError("Use a JPEG, PNG or WebP picture.");
  let output: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!format || !["jpeg", "png", "webp"].includes(format)) throw problem;
    output = await image.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch {
    throw problem;
  }
  const name = `${randomUUID()}.webp`;
  await fs.mkdir(path.join(dataDir(), "uploads"), { recursive: true });
  await fs.writeFile(uploadPath(name), output);
  return name;
}

export const readImage = (name: string) => fs.readFile(uploadPath(name));
export const deleteImage = (name: string) => fs.rm(uploadPath(name), { force: true });
