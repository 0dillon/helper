import { currentUser } from "@/lib/auth";
import { getChat, listMessages, onMessage, type Message } from "@/lib/chat";

export async function GET(request: Request, { params }: RouteContext<"/api/chats/[id]/stream">) {
  const user = await currentUser();
  const { id } = await params;
  if (!user || !getChat(user, id)) return new Response("Not found.", { status: 404 });

  // On a reconnect the browser sends the last id it saw, so nothing sent in between is lost.
  const after = Number(request.headers.get("last-event-id") ?? new URL(request.url).searchParams.get("after")) || 0;
  const encoder = new TextEncoder();
  let stop = () => {};

  const stream = new ReadableStream({
    start(controller) {
      const write = (text: string) => controller.enqueue(encoder.encode(text));
      const push = (message: Message) => write(`id: ${message.id}\ndata: ${JSON.stringify(message)}\n\n`);
      const unsubscribe = onMessage(id, push);
      const heartbeat = setInterval(() => write(": still here\n\n"), 25_000);
      stop = () => {
        unsubscribe();
        clearInterval(heartbeat);
        stop = () => {};
      };
      request.signal.addEventListener("abort", () => {
        stop();
        try {
          controller.close();
        } catch {} // already closed by the browser
      });
      write("retry: 2000\n\n");
      listMessages(user, id, after).forEach(push);
    },
    cancel: () => stop(),
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" } });
}
