import { beforeEach, expect, test } from "vitest";
import { getChat, listMessages, markRead, onMessage, openChat, sendMessage, type Message } from "../src/lib/chat";
import { REPORT_REASONS } from "../src/lib/constants";
import { resetToMemoryDb } from "../src/lib/db";
import { blockFromChat, listReportedChats, listReportedRequests, reportChat, reportRequest, resolveRequest, unblockFromChat } from "../src/lib/moderation";
import { fundRequest } from "../src/lib/payments";
import { getVisibleImage, getVisibleRequest, listDeck } from "../src/lib/requests";
import { newKey, newRequest, newUser } from "./helpers";

beforeEach(resetToMemoryDb);

async function setup() {
  const [owner, sponsor, stranger] = await Promise.all([newUser("Owner", "requester"), newUser("Sponsor"), newUser("Stranger")]);
  const requestId = newRequest(owner);
  const { contributionId } = fundRequest(sponsor, { requestId, kind: "part", amountKobo: 50_000, idempotencyKey: newKey() });
  return { owner, sponsor, stranger, requestId, contributionId };
}

test("only the sponsor can open the chat, and only its two members can use it", async () => {
  const { owner, sponsor, stranger, contributionId } = await setup();
  expect(() => openChat(owner, contributionId)).toThrow("couldn't find");
  expect(() => openChat(stranger, contributionId)).toThrow("couldn't find");
  const chatId = openChat(sponsor, contributionId);
  expect(openChat(sponsor, contributionId)).toBe(chatId);

  sendMessage(owner, chatId, "  Thank you so much  ");
  expect(listMessages(sponsor, chatId).map((m) => m.body)).toEqual(["Thank you so much"]);
  expect(getChat(stranger, chatId)).toBeNull();
  expect(() => listMessages(stranger, chatId)).toThrow("couldn't find");
  expect(() => sendMessage(stranger, chatId, "hello")).toThrow("couldn't find");
  expect(() => reportChat(stranger, chatId, REPORT_REASONS[0])).toThrow("couldn't find");
});

test("messages reach live listeners and unread counts clear when read", async () => {
  const { owner, sponsor, contributionId } = await setup();
  const chatId = openChat(sponsor, contributionId);
  const seen: Message[] = [];
  const stop = onMessage(chatId, (message) => seen.push(message));
  sendMessage(owner, chatId, "One");
  stop();
  sendMessage(owner, chatId, "Two");
  expect(seen.map((m) => m.body)).toEqual(["One"]);
  expect(getChat(sponsor, chatId)?.unread).toBe(2);
  expect(getChat(owner, chatId)?.unread).toBe(0);
  markRead(sponsor, chatId);
  expect(getChat(sponsor, chatId)?.unread).toBe(0);
});

test("blocking stops messages and hides requests until it is undone by the blocker", async () => {
  const { owner, sponsor, contributionId } = await setup();
  const chatId = openChat(sponsor, contributionId);
  const other = newRequest(owner);
  blockFromChat(sponsor, chatId);
  expect(() => sendMessage(owner, chatId, "Hello?")).toThrow("blocked");
  expect(listDeck(sponsor)).toHaveLength(0);
  expect(getVisibleRequest(sponsor, other)).toBeNull();
  unblockFromChat(owner, chatId);
  expect(() => sendMessage(owner, chatId, "Hello?")).toThrow("blocked");
  unblockFromChat(sponsor, chatId);
  sendMessage(owner, chatId, "Hello?");
  expect(listDeck(sponsor)).toHaveLength(1);
});

test("three different people hide a request, and a restore isn't undone by the same three", async () => {
  const { owner, sponsor, stranger, requestId } = await setup();
  const [third, onlooker] = await Promise.all([newUser(), newUser()]);
  const admin = { ...onlooker, isAdmin: true };
  const reason = REPORT_REASONS[0];
  expect(() => reportRequest(owner, requestId, reason)).toThrow("your own");
  for (let i = 0; i < 5; i++) reportRequest(stranger, requestId, reason);
  reportRequest(third, requestId, reason);
  expect(getVisibleRequest(onlooker, requestId)?.moderation).toBe("ok");
  reportRequest(sponsor, requestId, reason);

  expect(getVisibleRequest(onlooker, requestId)).toBeNull();
  expect(getVisibleImage(onlooker, requestId, "bill")).toBeNull();
  expect(getVisibleRequest(owner, requestId)?.moderation).toBe("hidden");
  expect(() => fundRequest(onlooker, { requestId, kind: "part", amountKobo: 50_000, idempotencyKey: newKey() })).toThrow("no longer available");

  expect(() => resolveRequest(onlooker, requestId, "ok")).toThrow("Only admins");
  expect(() => listReportedRequests(onlooker)).toThrow("Only admins");
  expect(listReportedRequests(admin)).toMatchObject([{ id: requestId, reports: 3 }]);
  resolveRequest(admin, requestId, "ok");
  expect(listReportedRequests(admin)).toHaveLength(0);
  expect(getVisibleRequest(onlooker, requestId)).not.toBeNull();
});

test("a reported chat shows admins its messages", async () => {
  const { owner, sponsor, stranger, contributionId } = await setup();
  const chatId = openChat(sponsor, contributionId);
  sendMessage(owner, chatId, "Send more to my account");
  reportChat(sponsor, chatId, REPORT_REASONS[1]);
  expect(listReportedChats({ ...stranger, isAdmin: true })).toMatchObject([{ reporterName: "Sponsor", otherName: "Owner", transcript: [{ name: "Owner", body: "Send more to my account" }] }]);
});
