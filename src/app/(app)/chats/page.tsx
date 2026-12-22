import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listChats } from "@/lib/chat";
import { formatDay } from "@/lib/time";

export const metadata: Metadata = { title: "Chats" };

export default async function ChatsPage() {
  const chats = listChats(await requireUser());
  if (chats.length === 0)
    return (
      <div className="grid gap-4 py-10">
        <h1 className="page-title">No chats yet</h1>
        <p>One starts when a sponsor chooses to open it after giving.</p>
      </div>
    );
  return (
    <>
      <h1 className="page-title mb-6">Chats</h1>
      <div className="lifted">
        <ul className="bill rows deal m-0 list-none px-2 pt-2 pb-6">
          {chats.map((chat) => (
            <li key={chat.id}>
              <Link href={`/chats/${chat.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 rounded-card px-3 py-3.5 no-underline transition-[background-color,transform] duration-300 hover:translate-x-1 hover:bg-danfo">
                <span className="display text-lg [font-stretch:88%]">{chat.otherName}</span>
                <span className="text-sm">{formatDay(chat.lastAt)}</span>
                <span className={`truncate ${chat.unread ? "font-semibold" : ""}`}>{chat.lastMessage ?? `About ${chat.title}`}</span>
                {chat.unread > 0 && <span className="fig bubble-in justify-self-end rounded-pill bg-ink px-2.5 text-sm leading-6 text-danfo">{chat.unread}<span className="visually-hidden"> unread</span></span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
