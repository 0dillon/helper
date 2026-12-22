import type { RequestItem } from "@/lib/requests";

/** Funded is stamped on. Every other state is a plain label. */
export function Status({ request }: { request: Pick<RequestItem, "status" | "moderation"> }) {
  const label = "shrink-0 rounded-pill bg-ink px-3 py-1 text-sm font-medium whitespace-nowrap text-paper";
  if (request.moderation === "removed") return <span className={label}>Removed</span>;
  if (request.moderation === "hidden") return <span className={label}>Under review</span>;
  if (request.status === "funded") return <span className="stamp stamp--slam shrink-0 -rotate-6 bg-bill text-xl text-give">Funded</span>;
  return <span className={request.status === "closed" ? label : label.replace("bg-ink", "bg-give")}>{request.status === "closed" ? "Closed" : "Live"}</span>;
}
