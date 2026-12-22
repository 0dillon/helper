import { beforeEach, expect, test } from "vitest";
import { resetToMemoryDb } from "../src/lib/db";
import { fundRequest, listReceived } from "../src/lib/payments";
import { closeRequest, getVisibleRequest, listDeck, skipRequest, undoSkip, updateRequest } from "../src/lib/requests";
import { openChat } from "../src/lib/chat";
import { newKey, newRequest, newUser, requestInput } from "./helpers";

beforeEach(resetToMemoryDb);

async function setup() {
  const [owner, first, second] = await Promise.all([newUser("Owner", "requester"), newUser("First"), newUser("Second")]);
  return { owner, first, second, requestId: newRequest(owner) };
}

test("part then full funding completes a request", async () => {
  const { owner, first, second, requestId } = await setup();
  expect(fundRequest(first, { requestId, kind: "part", amountKobo: 400_000, idempotencyKey: newKey() }).fullyFunded).toBe(false);
  expect(fundRequest(second, { requestId, kind: "full", amountKobo: 600_000, idempotencyKey: newKey() }).fullyFunded).toBe(true);
  expect(getVisibleRequest(owner, requestId)).toMatchObject({ status: "funded", fundedKobo: 1_000_000 });
});

test("a sponsor with an outdated amount is told what is left and nothing is recorded", async () => {
  const { owner, first, second, requestId } = await setup();
  fundRequest(first, { requestId, kind: "part", amountKobo: 400_000, idempotencyKey: newKey() });
  expect(() => fundRequest(second, { requestId, kind: "full", amountKobo: 1_000_000, idempotencyKey: newKey() })).toThrow("₦6,000 is left");
  expect(() => fundRequest(second, { requestId, kind: "part", amountKobo: 700_000, idempotencyKey: newKey() })).toThrow("Only ₦6,000");
  expect(getVisibleRequest(owner, requestId)?.fundedKobo).toBe(400_000);
});

test("a repeated submission counts once, even when it completed the request", async () => {
  const { owner, first, requestId } = await setup();
  const input = { requestId, kind: "full" as const, amountKobo: 1_000_000, idempotencyKey: newKey() };
  expect(fundRequest(first, input)).toEqual(fundRequest(first, input));
  expect(listReceived(owner, requestId)).toHaveLength(1);
});

test("refuses own requests, closed requests and bad amounts", async () => {
  const { owner, first, requestId } = await setup();
  const fund = (user: typeof owner, amountKobo: number) => fundRequest(user, { requestId, kind: "part", amountKobo, idempotencyKey: newKey() });
  expect(() => fund(owner, 50_000)).toThrow("your own");
  for (const bad of [0, -5, 1.5, NaN]) expect(() => fund(first, bad)).toThrow("Enter an amount");
  expect(() => fund(first, 9_999)).toThrow("smallest amount");
  closeRequest(owner, requestId);
  expect(() => fund(first, 50_000)).toThrow("closed");
});

test("the amount and title lock after the first contribution", async () => {
  const { owner, first, requestId } = await setup();
  updateRequest(owner, requestId, { ...requestInput, amount: "20,000" });
  expect(getVisibleRequest(owner, requestId)?.amountKobo).toBe(2_000_000);
  fundRequest(first, { requestId, kind: "part", amountKobo: 50_000, idempotencyKey: newKey() });
  updateRequest(owner, requestId, { title: "Something else", category: "Other", amount: "90,000", reason: "An updated reason that is long enough." });
  expect(getVisibleRequest(owner, requestId)).toMatchObject({ title: "Exam fees", amountKobo: 2_000_000, reason: "An updated reason that is long enough." });
  expect(() => updateRequest(first, requestId, requestInput)).toThrow("couldn't find");
  expect(() => closeRequest(first, requestId)).toThrow("couldn't find");
});

test("the deck leaves out own, skipped and already funded requests", async () => {
  const { owner, first, second, requestId } = await setup();
  expect(listDeck(owner)).toHaveLength(0);
  expect(listDeck(first)).toHaveLength(1);
  skipRequest(first, requestId);
  expect(listDeck(first)).toHaveLength(0);
  undoSkip(first, requestId);
  expect(listDeck(first)).toHaveLength(1);
  fundRequest(second, { requestId, kind: "part", amountKobo: 50_000, idempotencyKey: newKey() });
  expect(listDeck(second)).toHaveLength(0);
});

test("a sponsor stays anonymous until they open a chat", async () => {
  const { owner, first, second, requestId } = await setup();
  const { contributionId } = fundRequest(first, { requestId, kind: "part", amountKobo: 50_000, idempotencyKey: newKey() });
  expect(listReceived(owner, requestId)[0].sponsorName).toBeNull();
  expect(listReceived(second, requestId)).toHaveLength(0);
  openChat(first, contributionId);
  expect(listReceived(owner, requestId)[0].sponsorName).toBe("First");
});
