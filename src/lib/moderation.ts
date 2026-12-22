import { randomUUID } from "node:crypto";
import type { User } from "./accounts";
import { getChat } from "./chat";
import { REPORT_REASONS, REPORTS_TO_HIDE } from "./constants";
import { db } from "./db";
import { AppError } from "./errors";
import { getVisibleRequest } from "./requests";

function checkReason(reason: string) {
  if (!(REPORT_REASONS as readonly string[]).includes(reason)) throw new AppError("Choose a reason for the report.");
}

/** Each person counts once per request, even after an admin has restored it. */
export function reportRequest(user: User, requestId: string, reason: string) {
  checkReason(reason);
  const request = getVisibleRequest(user, requestId);
  if (!request) throw new AppError("We couldn't find that request.");
  if (request.ownerId === user.id) throw new AppError("You can't report your own request.");
  db().transaction(() => {
    db()
      .prepare("INSERT INTO reports (id, reporter_id, request_id, reason, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING")
      .run(randomUUID(), user.id, requestId, reason, Date.now());
    const { n } = db().prepare("SELECT COUNT(*) AS n FROM reports WHERE request_id = ? AND resolved_at IS NULL").get(requestId) as { n: number };
    if (n >= REPORTS_TO_HIDE) db().prepare("UPDATE requests SET moderation = 'hidden' WHERE id = ? AND moderation = 'ok'").run(requestId);
  }).immediate();
}

export function reportChat(user: User, chatId: string, reason: string) {
  checkReason(reason);
  if (!getChat(user, chatId)) throw new AppError("We couldn't find that chat.");
  db()
    .prepare("INSERT INTO reports (id, reporter_id, chat_id, reason, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING")
    .run(randomUUID(), user.id, chatId, reason, Date.now());
}

export function blockFromChat(user: User, chatId: string) {
  const chat = getChat(user, chatId);
  if (!chat) throw new AppError("We couldn't find that chat.");
  db().prepare("INSERT OR IGNORE INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)").run(user.id, chat.otherId, Date.now());
}

export function unblockFromChat(user: User, chatId: string) {
  const chat = getChat(user, chatId);
  if (!chat) throw new AppError("We couldn't find that chat.");
  db().prepare("DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?").run(user.id, chat.otherId);
}

export function hasBlocked(user: User, otherId: string) {
  return !!db().prepare("SELECT 1 FROM blocks WHERE blocker_id = ? AND blocked_id = ?").get(user.id, otherId);
}

function requireAdmin(user: User) {
  if (!user.isAdmin) throw new AppError("Only admins can do that.");
}

export type ReportedRequest = { id: string; title: string; ownerName: string; moderation: string; reports: number; reasons: string };
export type ReportedChat = { id: string; title: string; reporterName: string; otherName: string; reason: string; createdAt: number; transcript: { name: string; body: string }[] };

export function listReportedRequests(admin: User) {
  requireAdmin(admin);
  return db()
    .prepare(
      `SELECT r.id, r.title, u.name AS ownerName, r.moderation, COUNT(*) AS reports, GROUP_CONCAT(DISTINCT p.reason) AS reasons
       FROM reports p JOIN requests r ON r.id = p.request_id JOIN users u ON u.id = r.owner_id
       WHERE p.resolved_at IS NULL GROUP BY r.id ORDER BY r.moderation = 'hidden' DESC, reports DESC`,
    )
    .all() as ReportedRequest[];
}

/** Admins see the latest messages of a chat only while it has an open report. */
export function listReportedChats(admin: User): ReportedChat[] {
  requireAdmin(admin);
  const rows = db()
    .prepare(
      `SELECT p.id, p.chat_id AS chatId, r.title, a.name AS reporterName, b.name AS otherName, p.reason, p.created_at AS createdAt
       FROM reports p JOIN chats ch ON ch.id = p.chat_id JOIN requests r ON r.id = ch.request_id JOIN users a ON a.id = p.reporter_id
       JOIN users b ON b.id = CASE WHEN ch.sponsor_id = p.reporter_id THEN ch.requester_id ELSE ch.sponsor_id END
       WHERE p.resolved_at IS NULL ORDER BY p.created_at`,
    )
    .all() as (Omit<ReportedChat, "transcript"> & { chatId: string })[];
  const recent = db().prepare(
    "SELECT name, body FROM (SELECT m.id, u.name, m.body FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.chat_id = ? ORDER BY m.id DESC LIMIT 20) ORDER BY id",
  );
  return rows.map(({ chatId, ...row }) => ({ ...row, transcript: recent.all(chatId) as ReportedChat["transcript"] }));
}

export function resolveRequest(admin: User, requestId: string, decision: "ok" | "removed") {
  requireAdmin(admin);
  if (decision !== "ok" && decision !== "removed") throw new AppError("Choose restore or remove.");
  db().transaction(() => {
    db().prepare("UPDATE requests SET moderation = ? WHERE id = ?").run(decision, requestId);
    db().prepare("UPDATE reports SET resolved_at = ? WHERE request_id = ? AND resolved_at IS NULL").run(Date.now(), requestId);
  })();
}

export function resolveChatReport(admin: User, reportId: string) {
  requireAdmin(admin);
  db().prepare("UPDATE reports SET resolved_at = ? WHERE id = ? AND chat_id IS NOT NULL").run(Date.now(), reportId);
}
