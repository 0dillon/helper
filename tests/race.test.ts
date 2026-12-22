import { execFile } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { expect, test } from "vitest";

test("separate processes funding at once never overfund a request", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "helper-race-"));
  process.env.HELPER_DB = path.join(dir, "race.db");
  const { db } = await import("../src/lib/db");
  const { newRequest, newUser } = await import("./helpers");
  const owner = await newUser("Owner", "requester");
  const sponsors = await Promise.all([newUser(), newUser(), newUser()]);
  const requestId = newRequest(owner); // room for 33 gifts of ₦300, while 120 are attempted

  const startAt = String(Date.now() + 4000);
  const runs = await Promise.all(
    sponsors.map((s) => promisify(execFile)(process.execPath, ["--import", "tsx", "tests/race.worker.ts", s.id, requestId, startAt], { env: { ...process.env } })),
  );
  const given = runs.map((run) => Number(run.stdout));
  const row = db().prepare("SELECT funded_kobo AS funded, (SELECT SUM(amount_kobo) FROM contributions) AS total FROM requests").get();
  expect(given.reduce((a, b) => a + b)).toBe(33);
  expect(row).toEqual({ funded: 990_000, total: 990_000 });
  db().close();
  fs.rmSync(dir, { recursive: true });
}, 30_000);
