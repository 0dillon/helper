import { beforeEach, expect, test, vi } from "vitest";
import { checkPassword, createSession, createUser, deleteSession, userForToken } from "../src/lib/accounts";
import { db, resetToMemoryDb } from "../src/lib/db";
import { newUser } from "./helpers";

beforeEach(resetToMemoryDb);

test("signs in with the right password only, ignoring email case", async () => {
  const user = await newUser();
  expect((await checkPassword(user.email.toUpperCase(), "correct horse")).id).toBe(user.id);
  await expect(checkPassword(user.email, "wrong")).rejects.toThrow("don't match");
  await expect(checkPassword("nobody@example.com", "wrong")).rejects.toThrow("don't match");
});

test("refuses a duplicate email and weak details", async () => {
  const user = await newUser();
  const input = { name: "Ada", role: "sponsor", email: user.email.toUpperCase(), password: "long enough" };
  await expect(createUser(input)).rejects.toThrow("already has an account");
  await expect(createUser({ ...input, email: "new@example.com", password: "short" })).rejects.toThrow("8 characters");
  await expect(createUser({ ...input, email: "new@example.com", role: "admin" })).rejects.toThrow("Choose how");
});

test("locks an email after 8 wrong passwords, then lets it back in later", async () => {
  const user = await newUser();
  await Promise.all(Array.from({ length: 8 }, () => expect(checkPassword(user.email, "wrong")).rejects.toThrow("don't match")));
  await expect(checkPassword(user.email, "correct horse")).rejects.toThrow("Too many tries");
  vi.setSystemTime(Date.now() + 16 * 60 * 1000);
  expect((await checkPassword(user.email, "correct horse")).id).toBe(user.id);
  vi.useRealTimers();
});

test("sessions work until they are deleted or expire, and tokens are not stored", async () => {
  const user = await newUser();
  const { token } = createSession(user.id);
  expect(userForToken(token)?.id).toBe(user.id);
  expect(JSON.stringify(db().prepare("SELECT * FROM sessions").all())).not.toContain(token);
  vi.setSystemTime(Date.now() + 31 * 24 * 60 * 60 * 1000);
  expect(userForToken(token)).toBeNull();
  vi.useRealTimers();
  deleteSession(token);
  expect(userForToken(token)).toBeNull();
});
