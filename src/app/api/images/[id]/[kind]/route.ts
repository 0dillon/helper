import { currentUser } from "@/lib/auth";
import { getVisibleImage } from "@/lib/requests";
import { readImage } from "@/lib/uploads";

export async function GET(_: Request, { params }: RouteContext<"/api/images/[id]/[kind]">) {
  const user = await currentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });
  const { id, kind } = await params;
  const name = kind === "photo" || kind === "bill" ? getVisibleImage(user, id, kind) : null;
  if (!name) return new Response("Not found.", { status: 404 });
  return new Response(new Uint8Array(await readImage(name)), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-cache" },
  });
}
