import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { db } from "./db";
import { AppError } from "./errors";

export type Role = "sponsor" | "requester";
export type User = { id: string; email: string; name: string; role: Role; isAdmin: boolean };

const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

type UserRow = { id: string; email: string; name: string; role: Role; is_admin: number; password_hash: string };
const toUser = (row: UserRow): User => ({ id: row.id, email: row.email, name: row.name, role: row.role, isAdmin: row.is_admin === 1 });
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) =>
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => (error ? reject(error) : resolve(key))),
  );
}

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await derive(password, salt)).toString("hex")}`;
}

async function passwordMatches(password: string, stored: string) {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(await derive(password, salt), key);
}

const nameField = z.string().trim().min(2, "Enter a name with at least 2 letters.").max(40, "Keep your name under 40 letters.");
const signUpFields = z.object({
  name: nameField,
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Enter an email like name@example.com.")),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(200, "That password is too long."),
  role: z.enum(["sponsor", "requester"], "Choose how you want to start."),
});

function parse<T>(type: z.ZodType<T>, input: unknown): T {
  const result = type.safeParse(input);
  if (!result.success) throw new AppError(result.error.issues[0].message);
  return result.data;
}

export async function createUser(input: { name: string; email: string; password: string; role: string }): Promise<User> {
  const fields = parse(signUpFields, input);
  const passwordHash = await hashPassword(fields.password);
  const id = randomUUID();
  const { changes } = db()
    .prepare("INSERT INTO users (id, email, name, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(email) DO NOTHING")
    .run(id, fields.email, fields.name, passwordHash, fields.role, Date.now());
  if (changes === 0) throw new AppError("That email already has an account. Sign in instead.");
  return { id, email: fields.email, name: fields.name, role: fields.role, isAdmin: false };
}

export async function checkPassword(emailInput: string, password: string): Promise<User> {
  const email = emailInput.trim().toLowerCase();
  const since = Date.now() - FAILURE_WINDOW_MS;
  db().prepare("DELETE FROM sign_in_failures WHERE at < ?").run(since);
  // The attempt is counted before the slow password check, so parallel guesses can't slip past the limit.
  const failures = db().prepare("SELECT COUNT(*) AS n FROM sign_in_failures WHERE email = ?").get(email) as { n: number };
  if (failures.n >= MAX_FAILURES) throw new AppError("Too many tries. Wait 15 minutes, then try again.");
  db().prepare("INSERT INTO sign_in_failures (email, at) VALUES (?, ?)").run(email, Date.now());

  const row = db().prepare("SELECT * FROM users WHERE email = ?").get(email) as UserRow | undefined;
  const placeholder = `${"00".repeat(16)}:${"00".repeat(64)}`;
  const matches = password.length <= 200 && (await passwordMatches(password, row?.password_hash ?? placeholder));
  if (!row || !matches) throw new AppError("That email and password don't match.");
  db().prepare("DELETE FROM sign_in_failures WHERE email = ?").run(email);
  return toUser(row);
}

export function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = Date.now() + SESSION_MS;
  db().prepare("DELETE FROM sessions WHERE expires_at < ?").run(Date.now());
  db().prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(hashToken(token), userId, expiresAt);
  return { token, expiresAt };
}

export function userForToken(token: string | undefined): User | null {
  if (!token) return null;
  const row = db()
    .prepare("SELECT users.* FROM sessions JOIN users ON users.id = sessions.user_id WHERE token_hash = ? AND expires_at > ?")
    .get(hashToken(token), Date.now()) as UserRow | undefined;
  return row ? toUser(row) : null;
}

export function deleteSession(token: string) {
  db().prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}

export function updateProfile(userId: string, input: { name: string; role: string }) {
  const fields = parse(z.object({ name: nameField, role: signUpFields.shape.role }), input);
  db().prepare("UPDATE users SET name = ?, role = ? WHERE id = ?").run(fields.name, fields.role, userId);
}

export function makeAdmin(email: string) {
  return db().prepare("UPDATE users SET is_admin = 1 WHERE email = ?").run(email.trim()).changes === 1;
}
