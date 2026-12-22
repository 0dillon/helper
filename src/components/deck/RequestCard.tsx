import Link from "next/link";
import type { ReactNode } from "react";
import { Picture } from "@/components/Picture";
import { Progress } from "@/components/Progress";
import { formatNaira } from "@/lib/money";
import type { RequestItem } from "@/lib/requests";

type FaceProps = { title: string; amountKobo: number; fundedKobo: number; reason: string; byline: string; picture: ReactNode; action?: ReactNode };

/** The front of a request, shared by the deck and the live preview while posting. */
export function CardFace({ title, amountKobo, fundedKobo, reason, byline, picture, action }: FaceProps) {
  return (
    <article className="flex h-full flex-col">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-paper-3">{picture}</div>
      <div className="grid gap-2.5 border-t-[5px] border-ink p-4 pb-6 sm:px-5">
        <div className="flex items-end justify-between gap-3">
          <h2 className="line-clamp-2 pb-0.5 text-xl [overflow-wrap:anywhere]">{title}</h2>
          <p className="shrink-0 text-right leading-none">
            <span className="help">{fundedKobo > 0 ? "still needs" : "needs"}</span>
            <span className="fig block text-2xl leading-tight">{formatNaira(amountKobo - fundedKobo)}</span>
          </p>
        </div>
        <Progress amountKobo={amountKobo} fundedKobo={fundedKobo} />
        <p className="line-clamp-2 leading-snug [overflow-wrap:anywhere]">{reason}</p>
        <div className="flex min-h-11 items-center justify-between gap-3">
          <p className="help truncate">{byline}</p>
          {action}
        </div>
      </div>
    </article>
  );
}

export function RequestCard({ request }: { request: RequestItem }) {
  const picture = request.hasPhoto ? "photo" : "bill";
  return (
    <CardFace
      title={request.title}
      amountKobo={request.amountKobo}
      fundedKobo={request.fundedKobo}
      reason={request.reason}
      byline={`${request.ownerName}, ${request.category.toLowerCase()}`}
      picture={
        <Picture requestId={request.id} kind={picture} alt={picture === "bill" ? `Bill for ${request.title}` : `Photo for ${request.title}`} className="size-full object-cover object-top" />
      }
      action={<Link href={`/requests/${request.id}`} draggable={false} className="link shrink-0 text-sm">Read it all</Link>}
    />
  );
}
