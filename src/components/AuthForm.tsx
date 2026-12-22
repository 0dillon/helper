"use client";
import Link from "next/link";
import { signIn, signUp } from "@/app/actions/account";
import type { Role } from "@/lib/accounts";
import { FormError, SubmitButton, useForm } from "./forms";
import { RoleChoice } from "./RoleChoice";

export function AuthForm({ mode, role = "sponsor" }: { mode: "sign-in" | "sign-up"; role?: Role }) {
  const joining = mode === "sign-up";
  const { state, pending, onSubmit } = useForm(joining ? signUp : signIn);
  return (
    <main className="on-danfo grid min-h-dvh content-center justify-items-center gap-5 px-4 py-6">
      <Link href="/" className="wordmark text-4xl">Helper</Link>
      <div className="lifted flutter w-full max-w-md">
        <div className="bill p-6 pb-9 sm:p-8 sm:pb-11">
          <h1 className="page-title mb-6 border-b-[5px] border-ink pb-4">{joining ? "Join Helper" : "Welcome back"}</h1>
          <form onSubmit={onSubmit} className="grid gap-4">
            {joining && <RoleChoice legend="How do you want to start?" value={role} />}
            {joining && (
              <div className="field">
                <label htmlFor="name">First name</label>
                <input className="input" id="name" name="name" autoComplete="given-name" required maxLength={40} />
              </div>
            )}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input className="input" id="email" name="email" type="email" autoComplete="email" required />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input className="input" id="password" name="password" type="password" autoComplete={joining ? "new-password" : "current-password"} required minLength={joining ? 8 : undefined} />
              {joining && <p className="help">At least 8 characters. There is no password reset yet, so keep it safe.</p>}
            </div>
            <FormError message={state.error} />
            <SubmitButton pending={pending}>{joining ? "Create account" : "Sign in"}</SubmitButton>
          </form>
          <p className="mt-3 text-sm">
            {joining ? "Already have an account? " : "New here? "}
            <Link className="link" href={joining ? "/sign-in" : "/sign-up"}>{joining ? "Sign in" : "Create an account"}</Link>
          </p>
        </div>
      </div>
    </main>
  );
}
