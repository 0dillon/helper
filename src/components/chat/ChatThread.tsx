"use client";
import { SendHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { read, send } from "@/app/actions/chat";
import type { Message } from "@/lib/chat";
import { burst } from "@/components/motion/burst";
import { MAX_MESSAGE_LENGTH } from "@/lib/constants";
import { formatDay, formatTime } from "@/lib/time";

const THANKS = ["Thank you so much!", "God bless you.", "You really came through for me."];

type Props = { chatId: string; userId: string; otherName: string; initial: Message[]; blocked: boolean; /** The person who was sponsored gets ready-made thank-yous. */ sponsored: boolean };

export function ChatThread({ chatId, userId, otherName, initial, blocked, sponsored }: Props) {
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [offline, setOffline] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const lastId = useRef(initial.at(-1)?.id ?? 0);

  const bubble = useRef<HTMLParagraphElement>(null);
  const [seenAtStart] = useState(initial.at(-1)?.id ?? 0);

  // The same message can arrive from the stream and from sending it, so ids are kept unique.
  const add = useCallback((message: Message) => {
    lastId.current = Math.max(lastId.current, message.id);
    setMessages((all) => (all.some((m) => m.id === message.id) ? all : [...all, message].sort((a, b) => a.id - b.id)));
  }, []);

  useEffect(() => {
    const source = new EventSource(`/api/chats/${chatId}/stream?after=${lastId.current}`);
    source.onopen = () => setOffline(false);
    source.onerror = () => setOffline(true);
    source.onmessage = (event) => add(JSON.parse(event.data));
    return () => source.close();
  }, [add, chatId]);

  const newest = messages.at(-1);
  // A thank-you that arrives while you are here gets a little celebration.
  useEffect(() => {
    if (newest && newest.id > seenAtStart && /thank|bless/i.test(newest.body)) burst(bubble.current, 28);
  }, [newest, seenAtStart]);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
    if (!newest || newest.senderId === userId) return;
    const markRead = () => {
      if (document.visibilityState === "visible") read(chatId).then(() => router.refresh(), () => {});
    };
    markRead();
    document.addEventListener("visibilitychange", markRead, { once: true });
    return () => document.removeEventListener("visibilitychange", markRead);
  }, [chatId, newest, router, userId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setError(undefined);
    try {
      const reply = await send(chatId, draft);
      if (reply.message) {
        add(reply.message);
        setDraft("");
      } else setError(reply.error);
    } catch {
      setError("That message wasn't sent. Check your connection and try again.");
    }
    setSending(false);
  };

  return (
    <div className="grid gap-4">
      <ol className="m-0 grid list-none gap-2 p-0" role="log" aria-label={`Messages with ${otherName}`}>
        {messages.length === 0 && <li className="help py-6">No messages yet. Say hello.</li>}
        {messages.map((message) => {
          const mine = message.senderId === userId;
          return (
            <li key={message.id} className={`max-w-[80%] ${message.id > seenAtStart ? "bubble-in" : ""} ${mine ? "justify-self-end" : "justify-self-start"}`}>
              <p ref={message === newest ? bubble : undefined} className={`rounded-[18px] px-4 py-2.5 whitespace-pre-line [overflow-wrap:anywhere] ${mine ? "rounded-br-[4px] bg-ink text-paper" : "rounded-bl-[4px] bg-danfo"}`}>
                <span className="visually-hidden">{mine ? "You" : otherName}: </span>
                {message.body}
              </p>
              <p className={`help mt-0.5 ${mine ? "text-right" : ""}`}>{formatDay(message.createdAt)}, {formatTime(message.createdAt)}</p>
            </li>
          );
        })}
      </ol>
      {offline && <p className="help" role="status">Reconnecting…</p>}
      {blocked ? (
        <p className="help">Messages are off because one of you blocked the other.</p>
      ) : (
        <form onSubmit={submit} className="sticky bottom-18 grid gap-2 bg-paper py-2 sm:bottom-0">
          {error && <p className="error" role="alert">{error}</p>}
          {sponsored && messages.length === 0 && !draft && (
            <div className="deal flex flex-wrap gap-2">
              {THANKS.map((line) => <button key={line} type="button" className="btn btn--card min-h-11 px-4 text-sm" onClick={() => setDraft(line)}>{line}</button>)}
            </div>
          )}
          <div className="flex gap-2">
            <label htmlFor="message" className="visually-hidden">Message to {otherName}</label>
            <input id="message" className="input" autoComplete="off" placeholder={`Message ${otherName}`} maxLength={MAX_MESSAGE_LENGTH} value={draft} onChange={(event) => setDraft(event.target.value)} />
            <button className="btn btn--ink px-4" type="submit" aria-label="Send" disabled={sending} aria-busy={sending}><SendHorizontal size={20} aria-hidden /></button>
          </div>
        </form>
      )}
      <div ref={end} className="scroll-mb-40" />
    </div>
  );
}
