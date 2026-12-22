import "server-only";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { createSession, deleteSession, userForToken } from "./accounts";

const COOKIE = "helper_session";

export const currentUser = cache(async () => userForToken((await cookies()).get(COOKIE)?.value));

export async function requireUser() {
  return (await currentUser()) ?? redirect("/sign-in");
}

export async function requireAdmin() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  return user;
}

export async function startSession(userId: string) {
  const { token, expiresAt } = createSession(userId);
  const secure = (await headers()).get("x-forwarded-proto")?.split(",")[0].trim() === "https";
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure, path: "/", expires: new Date(expiresAt) });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) deleteSession(token);
  jar.delete(COOKIE);
}
