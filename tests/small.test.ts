import sharp from "sharp";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, expect, test } from "vitest";
import { formatNaira, parseNaira } from "../src/lib/money";
import { validateRequest } from "../src/lib/requests";
import { decideSwipe } from "../src/lib/swipe";
import { readImage, saveImage } from "../src/lib/uploads";
import { requestInput } from "./helpers";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "helper-test-"));
process.env.HELPER_DATA_DIR = dir;
afterAll(() => fs.rmSync(dir, { recursive: true }));

test("naira formatting and reading", () => {
  expect(formatNaira(1_250_000)).toBe("₦12,500");
  expect(formatNaira(1_250_050)).toBe("₦12,500.50");
  expect(parseNaira("₦12,500")).toBe(1_250_000);
  expect(parseNaira("12500.5")).toBe(1_250_050);
  for (const bad of ["", "abc", "-5", "1.234", "1e5"]) expect(parseNaira(bad)).toBeNull();
});

test("request limits", () => {
  expect(validateRequest(requestInput).amount).toBe(1_000_000);
  expect(() => validateRequest({ ...requestInput, amount: "499" })).toThrow("between ₦500 and ₦5,000,000");
  expect(() => validateRequest({ ...requestInput, amount: "lots" })).toThrow("in naira");
  expect(() => validateRequest({ ...requestInput, category: "Yacht" })).toThrow("category");
});

test("swipe directions", () => {
  const still = { vx: 0, vy: 0 };
  expect(decideSwipe({ x: -150, y: 10, ...still })).toBe("skip");
  expect(decideSwipe({ x: 150, y: -40, ...still })).toBe("full");
  expect(decideSwipe({ x: 20, y: -150, ...still })).toBe("part");
  expect(decideSwipe({ x: 0, y: 200, ...still })).toBeNull();
  expect(decideSwipe({ x: 60, y: 0, ...still })).toBeNull();
  expect(decideSwipe({ x: 60, y: 0, vx: 900, vy: 0 })).toBe("full");
  expect(decideSwipe({ x: 40, y: 0, vx: 2000, vy: 0 })).toBeNull();
  expect(decideSwipe({ x: 150, y: 0, vx: -900, vy: 0 })).toBeNull();
  expect(decideSwipe({ x: 0, y: 60, vx: 0, vy: 900 })).toBeNull();
});

test("uploads are re-encoded without hidden data, and non-pictures are refused", async () => {
  const source = await sharp({ create: { width: 2000, height: 100, channels: 3, background: "red" } }).withExif({ IFD0: { Copyright: "secret" } }).jpeg().toBuffer();
  expect((await sharp(source).metadata()).exif).toBeDefined();
  const saved = await sharp(await readImage(await saveImage(source))).metadata();
  expect(saved).toMatchObject({ format: "webp", width: 1600 });
  expect(saved.exif).toBeUndefined();
  await expect(saveImage(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg' width='5' height='5'/>"))).rejects.toThrow("JPEG, PNG or WebP");
  await expect(saveImage(Buffer.from("hello"))).rejects.toThrow("JPEG, PNG or WebP");
});
