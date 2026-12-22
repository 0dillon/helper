import Link from "next/link";
import { Progress } from "@/components/Progress";
import { formatNaira } from "@/lib/money";
import type { RequestItem } from "@/lib/requests";

export function RequestCard({ request }: { request: RequestItem }) {
  const picture = request.hasPhoto ? "photo" : "bill";
  return (
    <article className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-paper-3">
        {/* Private pictures need the session cookie, so they can't go through the image optimiser. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/images/${request.id}/${picture}`} alt={picture === "bill" ? `Bill for ${request.title}` : `Photo for ${request.title}`} draggable={false} className="size-full object-cover object-top" />
      </div>
      <div className="grid gap-2 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="line-clamp-2 text-lg leading-tight">{request.title}</h2>
          <p className="shrink-0 text-lg font-semibold">
            {formatNaira(request.amountKobo - request.fundedKobo)}
            <span className="help block text-right font-normal">{request.fundedKobo > 0 ? "left" : "needed"}</span>
          </p>
        </div>
        <Progress amountKobo={request.amountKobo} fundedKobo={request.fundedKobo} />
        <p className="line-clamp-2 leading-snug">{request.reason}</p>
        <div className="flex items-center justify-between gap-3">
          <p className="help truncate">{request.ownerName}, {request.category.toLowerCase()}</p>
          <Link href={`/requests/${request.id}`} draggable={false} className="link shrink-0 text-sm">Read it all</Link>
        </div>
      </div>
    </article>
  );
}
