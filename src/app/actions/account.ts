"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { checkPassword, createUser, updateProfile, type User } from "@/lib/accounts";
import { endSession, requireUser, startSession } from "@/lib/auth";
import { toFormState, type FormState } from "@/lib/errors";

const homeFor = (user: User) => (user.role === "requester" ? "/requests" : "/discover");
const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  let user: User;
  try {
    user = await createUser({ name: text(form, "name"), email: text(form, "email"), password: text(form, "password"), role: text(form, "role") });
    await startSession(user.id);
  } catch (error) {
    return toFormState(error);
  }
  redirect(homeFor(user));
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  let user: User;
  try {
    user = await checkPassword(text(form, "email"), text(form, "password"));
    await startSession(user.id);
  } catch (error) {
    return toFormState(error);
  }
  redirect(homeFor(user));
}

export async function signOut() {
  await endSession();
  redirect("/");
}

export async function saveProfile(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    updateProfile(user.id, { name: text(form, "name"), role: text(form, "role") });
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}
