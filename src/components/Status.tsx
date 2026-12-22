import type { RequestItem } from "@/lib/requests";

/** Funded is pressed into the paper. Every other state is a plain outline. */
export function Status({ request }: { request: Pick<RequestItem, "status" | "moderation"> }) {
  const outline = "rounded-pill border border-current px-2.5 py-0.5 text-sm";
  if (request.moderation === "removed") return <span className={outline}>Removed</span>;
  if (request.moderation === "hidden") return <span className={outline}>Under review</span>;
  if (request.status === "funded") return <span className="pressed text-lg">Funded</span>;
  return <span className={outline}>{request.status === "closed" ? "Closed" : "Live"}</span>;
}
