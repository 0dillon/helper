"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { AppError, toFormState, type FormState } from "@/lib/errors";
import { fundRequest, type FundInput, type FundResult } from "@/lib/payments";
import { clearSkips, closeRequest, createRequest, skipRequest, undoSkip, updateRequest, validateRequest } from "@/lib/requests";
import { deleteImage, saveImage } from "@/lib/uploads";
import { MAX_UPLOAD_BYTES } from "@/lib/constants";

const readFields = (form: FormData) => ({
  title: String(form.get("title") ?? ""),
  category: String(form.get("category") ?? ""),
  amount: String(form.get("amount") ?? ""),
  reason: String(form.get("reason") ?? ""),
});

async function saveUpload(entry: FormDataEntryValue | null) {
  if (!(entry instanceof File) || entry.size === 0) return null;
  if (entry.size > MAX_UPLOAD_BYTES) throw new AppError("Each picture must be 5 MB or smaller.");
  return saveImage(Buffer.from(await entry.arrayBuffer()));
}

export async function postRequest(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const saved: string[] = [];
  let id: string;
  try {
    const fields = readFields(form);
    validateRequest(fields);
    const bill = await saveUpload(form.get("bill"));
    if (!bill) throw new AppError("Add a picture of the bill or the price.");
    saved.push(bill);
    const photo = await saveUpload(form.get("photo"));
    if (photo) saved.push(photo);
    id = createRequest(user, fields, { bill, photo });
  } catch (error) {
    await Promise.all(saved.map(deleteImage));
    return toFormState(error);
  }
  redirect(`/requests/${id}`);
}

export async function editRequest(id: string, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  try {
    updateRequest(user, id, readFields(form));
  } catch (error) {
    return toFormState(error);
  }
  redirect(`/requests/${id}`);
}

export async function closeOwnRequest(id: string): Promise<FormState> {
  const user = await requireUser();
  try {
    closeRequest(user, id);
  } catch (error) {
    return toFormState(error);
  }
  revalidatePath(`/requests/${id}`);
  return { ok: true };
}

export async function skip(id: string): Promise<FormState> {
  const user = await requireUser();
  try {
    skipRequest(user, id);
    return { ok: true };
  } catch (error) {
    return toFormState(error);
  }
}

export async function undo(id: string) {
  undoSkip(await requireUser(), id);
}

export async function reviewSkipped(): Promise<FormState> {
  clearSkips(await requireUser());
  revalidatePath("/discover");
  return { ok: true };
}

export async function fund(input: FundInput): Promise<{ result?: FundResult; error?: string }> {
  const user = await requireUser();
  try {
    return { result: fundRequest(user, input) };
  } catch (error) {
    return toFormState(error);
  }
}
