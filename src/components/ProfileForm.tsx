"use client";
import { saveProfile } from "@/app/actions/account";
import type { User } from "@/lib/accounts";
import { FormError, SubmitButton, useForm } from "./forms";
import { RoleChoice } from "./RoleChoice";

export function ProfileForm({ user }: { user: User }) {
  const { state, pending, onSubmit } = useForm(saveProfile);
  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="field">
        <label htmlFor="name">First name</label>
        <input id="name" name="name" className="input" defaultValue={user.name} autoComplete="given-name" required maxLength={40} />
      </div>
      <RoleChoice legend="Start me on" value={user.role} />
      <FormError message={state.error} />
      <SubmitButton pending={pending}>Save</SubmitButton>
      <p role="status" className="min-h-10">{state.ok && !pending && <span className="stamp stamp--slam -rotate-3 text-xl text-give">Saved</span>}</p>
    </form>
  );
}
