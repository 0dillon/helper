import type { Metadata } from "next";
import Link from "next/link";
import { startChat } from "@/app/actions/chat";
import { ActionButton } from "@/components/forms";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/money";
import { listGifts } from "@/lib/payments";
import { formatDay } from "@/lib/time";

export const metadata: Metadata = { title: "Giving" };

export default async function GivingPage() {
  const gifts = listGifts(await requireUser());
  return (
    <>
      <h1 className="page-title mb-5">What you&apos;ve given</h1>
      {gifts.length === 0 ? (
        <div className="grid justify-items-start gap-3 py-6">
          <p>Nothing yet. When you fund a request, it&apos;s listed here with its progress.</p>
          <Link href="/discover" className="btn btn--ink">See requests</Link>
        </div>
      ) : (
        <ul className="stock rows m-0 list-none px-5 py-1">
          {gifts.map((gift) => (
            <li key={gift.id} className="grid gap-x-4 py-3 sm:grid-cols-[1fr_auto_auto] sm:items-center">
              <div>
                <Link href={`/requests/${gift.requestId}`} className="link">{gift.title}</Link>
                <p className="help">{formatDay(gift.createdAt)}, {gift.status === "funded" ? "now funded in full" : gift.status === "closed" ? "closed by its owner" : "still open"}</p>
              </div>
              <p className="fig">{formatNaira(gift.amountKobo)}</p>
              {gift.chatId ? (
                <Link href={`/chats/${gift.chatId}`} className="link">Go to chat</Link>
              ) : (
                <ActionButton action={startChat.bind(null, gift.id)} className="link">Open a chat</ActionButton>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
