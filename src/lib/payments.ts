import { randomUUID } from "node:crypto";
import type { User } from "./accounts";
import { MIN_PART_KOBO } from "./constants";
import { db } from "./db";
import { AppError } from "./errors";
import { formatNaira } from "./money";
import { isBlockedBetween } from "./requests";

/**
 * Every contribution goes through fundRequest. Nothing is charged: "demo" is the only provider.
 * A real provider must confirm the charge before a contribution is recorded here.
 */
const PROVIDER = "demo";

export type FundInput = { requestId: string; kind: "part" | "full"; amountKobo: number; idempotencyKey: string };
export type FundResult = { contributionId: string; amountKobo: number; fullyFunded: boolean };

export function fundRequest(user: User, input: FundInput): FundResult {
  const { requestId, kind, amountKobo, idempotencyKey } = input;
  if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) throw new AppError("Enter an amount in naira.");
  if (typeof idempotencyKey !== "string" || !/^[\w-]{16,64}$/.test(idempotencyKey)) throw new AppError("Please close this and try again.");

  // An immediate transaction takes the write lock first, so two sponsors can't both fund the last part.
  return db().transaction((): FundResult => {
    const request = db().prepare("SELECT owner_id, amount_kobo, funded_kobo, status, moderation FROM requests WHERE id = ?").get(requestId) as
      | { owner_id: string; amount_kobo: number; funded_kobo: number; status: string; moderation: string }
      | undefined;

    const repeat = db().prepare("SELECT id, request_id, amount_kobo FROM contributions WHERE sponsor_id = ? AND idempotency_key = ?").get(user.id, idempotencyKey) as
      | { id: string; request_id: string; amount_kobo: number }
      | undefined;
    if (repeat && request) {
      if (repeat.request_id !== requestId || repeat.amount_kobo !== amountKobo) throw new AppError("Please close this and try again.");
      return { contributionId: repeat.id, amountKobo, fullyFunded: request.status === "funded" };
    }

    if (!request || request.moderation !== "ok" || isBlockedBetween(user.id, request.owner_id)) throw new AppError("This request is no longer available.");
    if (request.owner_id === user.id) throw new AppError("You can't fund your own request.");
    if (request.status === "funded") throw new AppError("Good news: someone has just funded this in full.");
    if (request.status !== "active") throw new AppError("This request has been closed.");

    const remaining = request.amount_kobo - request.funded_kobo;
    if (kind === "full" && amountKobo !== remaining) throw new AppError(`Someone else just gave. ${formatNaira(remaining)} is left now, so check the amount and try again.`);
    if (amountKobo > remaining) throw new AppError(`Only ${formatNaira(remaining)} is left. Enter that or less.`);
    if (amountKobo < Math.min(MIN_PART_KOBO, remaining)) throw new AppError(`The smallest amount is ${formatNaira(Math.min(MIN_PART_KOBO, remaining))}.`);

    const id = randomUUID();
    const funded = request.funded_kobo + amountKobo;
    const fullyFunded = funded === request.amount_kobo;
    db()
      .prepare("INSERT INTO contributions (id, request_id, sponsor_id, amount_kobo, provider, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(id, requestId, user.id, amountKobo, PROVIDER, idempotencyKey, Date.now());
    db().prepare("UPDATE requests SET funded_kobo = ?, status = ? WHERE id = ?").run(funded, fullyFunded ? "funded" : "active", requestId);
    return { contributionId: id, amountKobo, fullyFunded };
  }).immediate();
}

export type Gift = { id: string; requestId: string; title: string; amountKobo: number; createdAt: number; status: string; chatId: string | null };

export function listGifts(user: User) {
  return db()
    .prepare(
      `SELECT c.id, c.request_id AS requestId, r.title, c.amount_kobo AS amountKobo, c.created_at AS createdAt, r.status, ch.id AS chatId
       FROM contributions c JOIN requests r ON r.id = c.request_id
       LEFT JOIN chats ch ON ch.request_id = c.request_id AND ch.sponsor_id = c.sponsor_id
       WHERE c.sponsor_id = ? ORDER BY c.created_at DESC`,
    )
    .all(user.id) as Gift[];
}

export type ReceivedGift = { id: string; amountKobo: number; createdAt: number; sponsorName: string | null; chatId: string | null };

/** For the request's owner. A sponsor's name appears only if they opened a chat. */
export function listReceived(owner: User, requestId: string) {
  return db()
    .prepare(
      `SELECT c.id, c.amount_kobo AS amountKobo, c.created_at AS createdAt, ch.id AS chatId,
              CASE WHEN ch.id IS NULL THEN NULL ELSE u.name END AS sponsorName
       FROM contributions c JOIN requests r ON r.id = c.request_id JOIN users u ON u.id = c.sponsor_id
       LEFT JOIN chats ch ON ch.request_id = c.request_id AND ch.sponsor_id = c.sponsor_id
       WHERE c.request_id = ? AND r.owner_id = ? ORDER BY c.created_at DESC`,
    )
    .all(requestId, owner.id) as ReceivedGift[];
}
