import { EventEmitter } from "node:events";
import { randomUUID } from "node:crypto";
import type { User } from "./accounts";
import { MAX_MESSAGE_LENGTH } from "./constants";
import { db } from "./db";
import { AppError } from "./errors";
import { isBlockedBetween } from "./requests";

export type Message = { id: number; senderId: string; body: string; createdAt: number };
export type ChatSummary = { id: string; requestId: string; title: string; otherId: string; otherName: string; lastMessage: string | null; lastAt: number; unread: number };

const store = globalThis as unknown as { helperChatEvents?: EventEmitter };
const events = (store.helperChatEvents ??= new EventEmitter().setMaxListeners(0));

export function onMessage(chatId: string, listener: (message: Message) => void) {
  events.on(chatId, listener);
  return () => void events.off(chatId, listener);
}

/** Only the sponsor who made the contribution can open its chat. */
export function openChat(user: User, contributionId: string) {
  const gift = db()
    .prepare("SELECT c.request_id, r.owner_id FROM contributions c JOIN requests r ON r.id = c.request_id WHERE c.id = ? AND c.sponsor_id = ?")
    .get(contributionId, user.id) as { request_id: string; owner_id: string } | undefined;
  if (!gift) throw new AppError("We couldn't find that contribution.");
  if (isBlockedBetween(user.id, gift.owner_id)) throw new AppError("You can't chat with this person.");
  db()
    .prepare("INSERT INTO chats (id, request_id, sponsor_id, requester_id, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING")
    .run(randomUUID(), gift.request_id, user.id, gift.owner_id, Date.now());
  return (db().prepare("SELECT id FROM chats WHERE request_id = ? AND sponsor_id = ?").get(gift.request_id, user.id) as { id: string }).id;
}

const SUMMARY = `
  SELECT ch.id, ch.request_id AS requestId, r.title, o.id AS otherId, o.name AS otherName,
    (SELECT body FROM messages m WHERE m.chat_id = ch.id ORDER BY m.id DESC LIMIT 1) AS lastMessage,
    COALESCE((SELECT created_at FROM messages m WHERE m.chat_id = ch.id ORDER BY m.id DESC LIMIT 1), ch.created_at) AS lastAt,
    (SELECT COUNT(*) FROM messages m WHERE m.chat_id = ch.id AND m.sender_id <> @me
      AND m.id > CASE WHEN ch.sponsor_id = @me THEN ch.sponsor_read_id ELSE ch.requester_read_id END) AS unread
  FROM chats ch JOIN requests r ON r.id = ch.request_id
  JOIN users o ON o.id = CASE WHEN ch.sponsor_id = @me THEN ch.requester_id ELSE ch.sponsor_id END
  WHERE (ch.sponsor_id = @me OR ch.requester_id = @me)`;

export function listChats(user: User) {
  return db().prepare(`${SUMMARY} ORDER BY lastAt DESC`).all({ me: user.id }) as ChatSummary[];
}

/** Null unless this person is one of the two people in the chat. */
export function getChat(user: User, chatId: string) {
  return (db().prepare(`${SUMMARY} AND ch.id = @chatId`).get({ me: user.id, chatId }) as ChatSummary | undefined) ?? null;
}

export function countUnread(user: User) {
  return listChats(user).reduce((total, chat) => total + chat.unread, 0);
}

function requireChat(user: User, chatId: string) {
  const chat = getChat(user, chatId);
  if (!chat) throw new AppError("We couldn't find that chat.");
  return chat;
}

export function listMessages(user: User, chatId: string, afterId = 0) {
  requireChat(user, chatId);
  return db()
    .prepare("SELECT id, sender_id AS senderId, body, created_at AS createdAt FROM messages WHERE chat_id = ? AND id > ? ORDER BY id")
    .all(chatId, afterId) as Message[];
}

export function sendMessage(user: User, chatId: string, input: string): Message {
  const chat = requireChat(user, chatId);
  const body = input.trim();
  if (!body) throw new AppError("Write a message first.");
  if (body.length > MAX_MESSAGE_LENGTH) throw new AppError(`Keep messages under ${MAX_MESSAGE_LENGTH} letters.`);
  if (isBlockedBetween(user.id, chat.otherId)) throw new AppError("Messages are off because one of you blocked the other.");
  const createdAt = Date.now();
  const { lastInsertRowid } = db().prepare("INSERT INTO messages (chat_id, sender_id, body, created_at) VALUES (?, ?, ?, ?)").run(chatId, user.id, body, createdAt);
  const message = { id: Number(lastInsertRowid), senderId: user.id, body, createdAt };
  events.emit(chatId, message);
  return message;
}

export function markRead(user: User, chatId: string) {
  requireChat(user, chatId);
  db()
    .prepare(
      `UPDATE chats SET
        sponsor_read_id = CASE WHEN sponsor_id = @me THEN latest ELSE sponsor_read_id END,
        requester_read_id = CASE WHEN requester_id = @me THEN latest ELSE requester_read_id END
       FROM (SELECT COALESCE(MAX(id), 0) AS latest FROM messages WHERE chat_id = @chatId) WHERE chats.id = @chatId`,
    )
    .run({ me: user.id, chatId });
}
