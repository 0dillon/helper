"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin, requireUser } from "@/lib/auth";
import { markRead, openChat, sendMessage, type Message } from "@/lib/chat";
import { toFormState, type FormState } from "@/lib/errors";
import { blockFromChat, reportChat, reportRequest, resolveChatReport, resolveRequest, unblockFromChat } from "@/lib/moderation";

export async function startChat(contributionId: string): Promise<FormState> {
  const user = await requireUser();
  let chatId: string;
  try {
    chatId = openChat(user, contributionId);
  } catch (error) {
    return toFormState(error);
  }
  redirect(`/chats/${chatId}`);
}

export async function send(chatId: string, body: string): Promise<{ message?: Message; error?: string }> {
  const user = await requireUser();
  try {
    return { message: sendMessage(user, chatId, String(body)) };
  } catch (error) {
    return toFormState(error);
  }
}

export async function read(chatId: string) {
  const user = await requireUser();
  try {
    markRead(user, chatId);
  } catch (error) {
    toFormState(error);
  }
}

async function attempt(path: string, work: () => void): Promise<FormState> {
  try {
    work();
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath(path);
  return { ok: true };
}

export async function block(chatId: string) {
  const user = await requireUser();
  return attempt(`/chats/${chatId}`, () => blockFromChat(user, chatId));
}

export async function unblock(chatId: string) {
  const user = await requireUser();
  return attempt(`/chats/${chatId}`, () => unblockFromChat(user, chatId));
}

export async function report(target: { requestId: string } | { chatId: string }, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const reason = String(form.get("reason") ?? "");
  try {
    if ("requestId" in target) reportRequest(user, target.requestId, reason);
    else reportChat(user, target.chatId, reason);
    return { ok: true };
  } catch (error) {
    return toFormState(error);
  }
}

export async function decideRequest(requestId: string, decision: "ok" | "removed") {
  const admin = await requireAdmin();
  return attempt("/admin", () => resolveRequest(admin, requestId, decision));
}

export async function dismissChatReport(reportId: string) {
  const admin = await requireAdmin();
  return attempt("/admin", () => resolveChatReport(admin, reportId));
}
