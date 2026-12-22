import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/actions/account";
import { ProfileForm } from "@/components/ProfileForm";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="mx-auto grid max-w-md gap-6">
      <div>
        <h1 className="page-title">Account</h1>
        <p className="help">{user.email}</p>
      </div>
      <ProfileForm user={user} />
      <div className="flex flex-wrap items-center gap-4 border-t-[5px] border-ink pt-5">
        <form action={signOut}><button className="btn btn--card" type="submit">Sign out</button></form>
        {user.isAdmin && <Link href="/admin" className="link">Review reports</Link>}
      </div>
    </div>
  );
}
