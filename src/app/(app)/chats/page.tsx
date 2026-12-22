import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listChats } from "@/lib/chat";
import { formatDay } from "@/lib/time";

export const metadata: Metadata = { title: "Chats" };

export default async function ChatsPage() {
  const chats = listChats(await requireUser());
  return (
    <>
      <h1 className="page-title mb-5">Chats</h1>
      {chats.length === 0 ? (
        <p>No chats yet. One starts when a sponsor chooses to open it after giving.</p>
      ) : (
        <ul className="stock rows m-0 list-none px-5 py-1">
          {chats.map((chat) => (
            <li key={chat.id}>
              <Link href={`/chats/${chat.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 py-3 no-underline">
                <span className="font-medium">{chat.otherName}</span>
                <span className="help">{formatDay(chat.lastAt)}</span>
                <span className={`truncate ${chat.unread ? "font-medium" : "text-muted"}`}>{chat.lastMessage ?? `About ${chat.title}`}</span>
                {chat.unread > 0 && <span className="fig justify-self-end rounded-pill bg-ink px-2 text-sm text-paper">{chat.unread}<span className="visually-hidden"> unread</span></span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
