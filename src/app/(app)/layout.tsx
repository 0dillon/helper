import Link from "next/link";
import { Nav } from "@/components/Nav";
import { requireUser } from "@/lib/auth";
import { countUnread } from "@/lib/chat";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh pb-20 sm:pb-8">
      <header className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-1 sm:py-3">
        <Link href="/discover" className="flex min-h-11 items-center text-lg font-semibold tracking-display no-underline">Helper</Link>
        <p className="help sm:order-last">Demo: no real money</p>
        <Nav unread={countUnread(user)} />
      </header>
      <main id="main" className="mx-auto max-w-4xl px-4 py-2 sm:py-6">{children}</main>
    </div>
  );
}
