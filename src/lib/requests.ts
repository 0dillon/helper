import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { User } from "./accounts";
import { CATEGORIES, MAX_REQUEST_KOBO, MIN_REQUEST_KOBO } from "./constants";
import { db } from "./db";
import { AppError } from "./errors";
import { formatNaira, parseNaira } from "./money";

export type RequestStatus = "active" | "funded" | "closed";
export type Moderation = "ok" | "hidden" | "removed";
export type RequestItem = {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  category: string;
  reason: string;
  amountKobo: number;
  fundedKobo: number;
  hasPhoto: boolean;
  status: RequestStatus;
  moderation: Moderation;
  createdAt: number;
};

type Row = {
  id: string; owner_id: string; owner_name: string; title: string; category: string; reason: string;
  amount_kobo: number; funded_kobo: number; photo: string | null; bill: string;
  status: RequestStatus; moderation: Moderation; created_at: number;
};

const SELECT = "SELECT r.*, u.name AS owner_name FROM requests r JOIN users u ON u.id = r.owner_id";
const NOT_BLOCKED = `NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = @me AND b.blocked_id = r.owner_id) OR (b.blocker_id = r.owner_id AND b.blocked_id = @me))`;

const toItem = (row: Row): RequestItem => ({
  id: row.id, ownerId: row.owner_id, ownerName: row.owner_name, title: row.title, category: row.category, reason: row.reason,
  amountKobo: row.amount_kobo, fundedKobo: row.funded_kobo, hasPhoto: row.photo !== null,
  status: row.status, moderation: row.moderation, createdAt: row.created_at,
});

const reason = z.string().trim().min(20, "Say a little more about why you need help (at least 20 letters).").max(600, "Keep your reason under 600 letters.");
const amount = z.string().transform((value, context) => {
  const kobo = parseNaira(value);
  if (kobo === null) context.addIssue({ code: "custom", message: "Enter the amount in naira, like 25,000." });
  else if (kobo < MIN_REQUEST_KOBO || kobo > MAX_REQUEST_KOBO)
    context.addIssue({ code: "custom", message: `Ask for between ${formatNaira(MIN_REQUEST_KOBO)} and ${formatNaira(MAX_REQUEST_KOBO)}.` });
  return kobo ?? 0;
});
const fields = z.object({
  title: z.string().trim().min(4, "Give it a title of at least 4 letters.").max(60, "Keep the title under 60 letters."),
  category: z.enum(CATEGORIES, "Choose a category."),
  amount,
  reason,
});

export type RequestInput = { title: string; category: string; amount: string; reason: string };

export function validateRequest(input: RequestInput) {
  const result = fields.safeParse(input);
  if (!result.success) throw new AppError(result.error.issues[0].message);
  return result.data;
}

export function createRequest(user: User, input: RequestInput, images: { bill: string; photo: string | null }) {
  const data = validateRequest(input);
  const id = randomUUID();
  db()
    .prepare("INSERT INTO requests (id, owner_id, title, category, reason, amount_kobo, photo, bill, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .run(id, user.id, data.title, data.category, data.reason, data.amount, images.photo, images.bill, Date.now());
  return id;
}

/** Once someone has given money, only the reason can change, so a request can't become something else. */
export function updateRequest(user: User, id: string, input: Partial<RequestInput>) {
  db().transaction(() => {
    const row = ownedRow(user, id);
    if (row.status !== "active" || row.moderation === "removed") throw new AppError("This request can no longer be edited.");
    if (row.funded_kobo > 0) {
      const parsed = reason.safeParse(input.reason);
      if (!parsed.success) throw new AppError(parsed.error.issues[0].message);
      db().prepare("UPDATE requests SET reason = ? WHERE id = ?").run(parsed.data, id);
      return;
    }
    const data = validateRequest({ title: input.title ?? "", category: input.category ?? "", amount: input.amount ?? "", reason: input.reason ?? "" });
    db().prepare("UPDATE requests SET title = ?, category = ?, reason = ?, amount_kobo = ? WHERE id = ?").run(data.title, data.category, data.reason, data.amount, id);
  }).immediate();
}

export function closeRequest(user: User, id: string) {
  ownedRow(user, id);
  db().prepare("UPDATE requests SET status = 'closed' WHERE id = ? AND status = 'active'").run(id);
}

function ownedRow(user: User, id: string) {
  const row = db().prepare(`${SELECT} WHERE r.id = ? AND r.owner_id = ?`).get(id, user.id) as Row | undefined;
  if (!row) throw new AppError("We couldn't find that request.");
  return row;
}

function visibleRow(user: User, id: string) {
  const row = db().prepare(`${SELECT} WHERE r.id = ?`).get(id) as Row | undefined;
  if (!row) return null;
  if (row.owner_id === user.id || user.isAdmin) return row;
  if (db().prepare("SELECT 1 FROM contributions WHERE request_id = ? AND sponsor_id = ?").get(id, user.id)) return row;
  if (row.moderation !== "ok") return null;
  return isBlockedBetween(user.id, row.owner_id) ? null : row;
}

/** Null when it doesn't exist or this person isn't allowed to see it. */
export function getVisibleRequest(user: User, id: string) {
  const row = visibleRow(user, id);
  return row && toItem(row);
}

export function getVisibleImage(user: User, id: string, kind: "photo" | "bill") {
  return visibleRow(user, id)?.[kind] ?? null;
}

export function isBlockedBetween(a: string, b: string) {
  return !!db().prepare("SELECT 1 FROM blocks WHERE (blocker_id = @a AND blocked_id = @b) OR (blocker_id = @b AND blocked_id = @a)").get({ a, b });
}

export function listOwnRequests(user: User) {
  return (db().prepare(`${SELECT} WHERE r.owner_id = ? ORDER BY r.created_at DESC`).all(user.id) as Row[]).map(toItem);
}

export function listDeck(user: User, limit = 20) {
  const rows = db()
    .prepare(
      `${SELECT} WHERE r.status = 'active' AND r.moderation = 'ok' AND r.owner_id <> @me AND ${NOT_BLOCKED}
       AND NOT EXISTS (SELECT 1 FROM swipes s WHERE s.request_id = r.id AND s.user_id = @me)
       AND NOT EXISTS (SELECT 1 FROM contributions c WHERE c.request_id = r.id AND c.sponsor_id = @me)
       AND NOT EXISTS (SELECT 1 FROM reports p WHERE p.request_id = r.id AND p.reporter_id = @me)
       ORDER BY r.created_at ASC LIMIT @limit`,
    )
    .all({ me: user.id, limit }) as Row[];
  return rows.map(toItem);
}

export function skipRequest(user: User, id: string) {
  if (!visibleRow(user, id)) throw new AppError("We couldn't find that request.");
  db().prepare("INSERT OR IGNORE INTO swipes (user_id, request_id, created_at) VALUES (?, ?, ?)").run(user.id, id, Date.now());
}

export function undoSkip(user: User, id: string) {
  db().prepare("DELETE FROM swipes WHERE user_id = ? AND request_id = ?").run(user.id, id);
}

export function countSkipped(user: User) {
  return (db().prepare("SELECT COUNT(*) AS n FROM swipes s JOIN requests r ON r.id = s.request_id WHERE s.user_id = ? AND r.status = 'active' AND r.moderation = 'ok'").get(user.id) as { n: number }).n;
}

export function clearSkips(user: User) {
  db().prepare("DELETE FROM swipes WHERE user_id = ?").run(user.id);
}
