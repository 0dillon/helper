import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { block, unblock } from "@/app/actions/chat";
import { ChatThread } from "@/components/chat/ChatThread";
import { ActionButton } from "@/components/forms";
import { ReportForm } from "@/components/ReportForm";
import { requireUser } from "@/lib/auth";
import { getChat, listMessages } from "@/lib/chat";
import { hasBlocked } from "@/lib/moderation";
import { getVisibleRequest, isBlockedBetween } from "@/lib/requests";

export const metadata: Metadata = { title: "Chat" };

export default async function ChatPage({ params }: PageProps<"/chats/[id]">) {
  const user = await requireUser();
  const chat = getChat(user, (await params).id);
  if (!chat) notFound();
  const iBlocked = hasBlocked(user, chat.otherId);
  return (
    <div className="mx-auto grid max-w-xl gap-5">
      <header className="border-b-[5px] border-ink pb-3">
        <h1 className="page-title">{chat.otherName}</h1>
        <p className="help">About <Link href={`/requests/${chat.requestId}`} className="link text-sm">{chat.title}</Link></p>
        <details>
          <summary className="link text-sm">Block or report</summary>
          <div className="grid gap-3 py-2">
            {iBlocked ? (
              <ActionButton action={unblock.bind(null, chat.id)}>Unblock {chat.otherName}</ActionButton>
            ) : (
              <ActionButton action={block.bind(null, chat.id)} confirm={`Block ${chat.otherName}? Neither of you can message, and you won't see each other's requests.`}>Block</ActionButton>
            )}
            <ReportForm target={{ chatId: chat.id }} label="Report this chat" />
            <p className="help">If you report, an admin can read the latest messages.</p>
          </div>
        </details>
      </header>
      <ChatThread chatId={chat.id} userId={user.id} otherName={chat.otherName} initial={listMessages(user, chat.id)} sponsored={getVisibleRequest(user, chat.requestId)?.ownerId === user.id} blocked={isBlockedBetween(user.id, chat.otherId)} />
    </div>
  );
}
