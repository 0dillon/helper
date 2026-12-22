/* eslint-disable @next/next/no-img-element -- private pictures need the session cookie */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { closeOwnRequest } from "@/app/actions/requests";
import { FundButtons } from "@/components/deck/FundButtons";
import { Picture } from "@/components/Picture";
import { RollingNaira } from "@/components/motion/RollingNaira";
import { ActionButton } from "@/components/forms";
import { Progress } from "@/components/Progress";
import { ReportForm } from "@/components/ReportForm";
import { Status } from "@/components/Status";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/money";
import { listReceived } from "@/lib/payments";
import { getVisibleRequest } from "@/lib/requests";
import { formatDay } from "@/lib/time";

export const metadata: Metadata = { title: "Request" };

export default async function RequestPage({ params }: PageProps<"/requests/[id]">) {
  const user = await requireUser();
  const request = getVisibleRequest(user, (await params).id);
  if (!request) notFound();
  const mine = request.ownerId === user.id;
  const received = mine ? listReceived(user, request.id) : [];
  const open = request.status === "active" && request.moderation === "ok";

  return (
    <div className="grid gap-8 sm:grid-cols-2 sm:gap-12">
      <div className="grid content-start gap-4">
        {request.hasPhoto && <Picture requestId={request.id} kind="photo" alt={`Photo for ${request.title}`} className="w-full rounded-card" />}
        <a href={`/api/images/${request.id}/bill`} target="_blank" rel="noreferrer" className="lifted block transition-transform duration-500 ease-(--spring) hover:-translate-y-1.5 hover:-rotate-1">
          {request.hasPhoto ? (
            <img src={`/api/images/${request.id}/bill`} alt={`Bill for ${request.title}. Opens full size.`} className="bill w-full" />
          ) : (
            <Picture requestId={request.id} kind="bill" alt={`Bill for ${request.title}. Opens full size.`} className="bill w-full" />
          )}
        </a>
      </div>
      <div className="grid content-start gap-5">
        <div className="flex items-start justify-between gap-3">
          <h1 className="page-title [overflow-wrap:anywhere]">{request.title}</h1>
          <Status request={request} />
        </div>
        <p className="help">{mine ? "You" : request.ownerName}, {request.category.toLowerCase()}, posted {formatDay(request.createdAt)}</p>
        <RollingNaira kobo={request.amountKobo} from={0} className="display text-6xl whitespace-nowrap [font-stretch:78%]" />
        <Progress amountKobo={request.amountKobo} fundedKobo={request.fundedKobo} />
        <p className="whitespace-pre-line [overflow-wrap:anywhere]">{request.reason}</p>
        {mine && request.moderation === "hidden" && <p>Several people reported this, so sponsors can&apos;t see it until an admin has checked it.</p>}
        {mine && request.moderation === "removed" && <p>An admin removed this request after reports.</p>}
        {!mine && open && <FundButtons request={request} />}
        {!mine && <ReportForm target={{ requestId: request.id }} label="Report this request" />}
        {mine && (
          <section className="grid gap-2">
            <h2 className="text-lg">Contributions</h2>
            {received.length === 0 ? (
              <p className="help">None yet. You&apos;ll see each one here.</p>
            ) : (
              <ul className="rows m-0 list-none p-0">
                {received.map((gift) => (
                  <li key={gift.id} className="flex min-h-12 items-center justify-between gap-3">
                    <span>{gift.sponsorName ?? "Anonymous sponsor"} <span className="help">{formatDay(gift.createdAt)}</span></span>
                    <span className="flex items-center gap-4">
                      {gift.chatId && <Link className="link" href={`/chats/${gift.chatId}`}>Say thanks</Link>}
                      <span className="fig">{formatNaira(gift.amountKobo)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {mine && request.status === "active" && request.moderation !== "removed" && (
          <div className="flex flex-wrap gap-3">
            <Link href={`/requests/${request.id}/edit`} className="btn btn--card">Edit</Link>
            <ActionButton action={closeOwnRequest.bind(null, request.id)} confirm="Close this request? Sponsors won't see it, and you can't reopen it.">Close request</ActionButton>
          </div>
        )}
      </div>
    </div>
  );
}
