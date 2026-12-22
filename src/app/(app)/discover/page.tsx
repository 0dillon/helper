import type { Metadata } from "next";
import Link from "next/link";
import { reviewSkipped } from "@/app/actions/requests";
import { SwipeDeck } from "@/components/deck/SwipeDeck";
import { ActionButton } from "@/components/forms";
import { requireUser } from "@/lib/auth";
import { countSkipped, listDeck } from "@/lib/requests";

export const metadata: Metadata = { title: "Discover" };

export default async function DiscoverPage() {
  const user = await requireUser();
  const requests = listDeck(user);
  const skipped = requests.length === 0 ? countSkipped(user) : 0;
  return (
    <div className="on-danfo">
      <h1 className="visually-hidden">Discover requests</h1>
      {requests.length > 0 ? (
        <SwipeDeck key={requests.map((r) => r.id).join()} requests={requests} />
      ) : (
        <div className="mx-auto grid max-w-md justify-items-start gap-4 py-10">
          <h2 className="text-5xl">You&apos;ve seen every request</h2>
          <p>New ones appear here as soon as people post them.</p>
          {skipped > 0 ? (
            <ActionButton action={reviewSkipped} className="btn btn--big btn--ink">Look at skipped ones again</ActionButton>
          ) : (
            <Link href="/requests/new" className="btn btn--big btn--ink">Post a request</Link>
          )}
        </div>
      )}
    </div>
  );
}
