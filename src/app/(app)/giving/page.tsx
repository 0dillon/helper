import type { Metadata } from "next";
import Link from "next/link";
import { startChat } from "@/app/actions/chat";
import { ActionButton } from "@/components/forms";
import { RollingNaira } from "@/components/motion/RollingNaira";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/money";
import { listGifts } from "@/lib/payments";
import { formatDay } from "@/lib/time";

export const metadata: Metadata = { title: "Giving" };

export default async function GivingPage() {
  const gifts = listGifts(await requireUser());
  const total = gifts.reduce((sum, gift) => sum + gift.amountKobo, 0);
  const people = new Set(gifts.map((gift) => gift.requestId)).size;
  if (gifts.length === 0)
    return (
      <div className="grid justify-items-start gap-4 py-10">
        <h1 className="page-title">You haven&apos;t picked a bill yet</h1>
        <p>When you fund a request, it&apos;s listed here with its progress.</p>
        <Link href="/discover" className="btn btn--big btn--ink">See requests</Link>
      </div>
    );
  return (
    <div className="grid gap-7">
      <div>
        <h1 className="text-xl">You&apos;ve carried</h1>
        <RollingNaira kobo={total} from={0} className="display block text-[clamp(3rem,15vw,7rem)] whitespace-nowrap [font-stretch:80%]" />
        <p className="help mt-2">Across {people} {people === 1 ? "request" : "requests"}. Demo money.</p>
      </div>
      <div className="lifted">
        <ul className="bill rows deal m-0 list-none px-5 pt-2 pb-6">
          {gifts.map((gift) => (
            <li key={gift.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 py-3 sm:grid-cols-[minmax(0,1fr)_auto_7rem]">
              <div>
                <Link href={`/requests/${gift.requestId}`} className="link">{gift.title}</Link>
                <p className="help">{formatDay(gift.createdAt)}, {gift.status === "funded" ? "now funded in full" : gift.status === "closed" ? "closed by its owner" : "still open"}</p>
              </div>
              <p className="fig text-xl">{formatNaira(gift.amountKobo)}</p>
              {gift.chatId ? (
                <Link href={`/chats/${gift.chatId}`} className="link justify-self-start sm:justify-self-end">Go to chat</Link>
              ) : (
                <ActionButton action={startChat.bind(null, gift.id)} className="link">Open a chat</ActionButton>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
