import type { Metadata } from "next";
import Link from "next/link";
import { decideRequest, dismissChatReport } from "@/app/actions/chat";
import { ActionButton } from "@/components/forms";
import { requireAdmin } from "@/lib/auth";
import { listReportedChats, listReportedRequests } from "@/lib/moderation";
import { formatDay } from "@/lib/time";

export const metadata: Metadata = { title: "Reports" };

export default async function AdminPage() {
  const admin = await requireAdmin();
  const requests = listReportedRequests(admin);
  const chats = listReportedChats(admin);
  return (
    <div className="grid gap-8">
      <h1 className="page-title">Reports</h1>
      <section className="grid gap-3">
        <h2 className="text-lg">Requests</h2>
        {requests.length === 0 && <p className="help">No reported requests. Three reports hide a request until you decide here.</p>}
        {requests.map((item) => (
          <article key={item.id} className="grid gap-2 rounded-card border-2 border-ink bg-bill p-5">
            <div>
              <Link href={`/requests/${item.id}`} className="link">{item.title}</Link>
              <p className="help">By {item.ownerName}, {item.reports} {item.reports === 1 ? "report" : "reports"}, {item.moderation === "hidden" ? "hidden now" : "still live"}</p>
            </div>
            <p>{item.reasons.split(",").join(", ")}</p>
            <div className="flex flex-wrap gap-3">
              <ActionButton action={decideRequest.bind(null, item.id, "ok")}>{item.moderation === "hidden" ? "Restore" : "Keep live"}</ActionButton>
              <ActionButton action={decideRequest.bind(null, item.id, "removed")} confirm="Remove this request for good?">Remove</ActionButton>
            </div>
          </article>
        ))}
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg">Chats</h2>
        {chats.length === 0 && <p className="help">No reported chats.</p>}
        {chats.map((item) => (
          <article key={item.id} className="grid gap-2 rounded-card border-2 border-ink bg-bill p-5">
            <p className="font-medium">{item.reporterName} reported {item.otherName}</p>
            <p className="help">{item.reason}, {formatDay(item.createdAt)}, about {item.title}</p>
            <ul className="m-0 grid list-none gap-1 p-0">
              {item.transcript.map((line, i) => <li key={i} className="[overflow-wrap:anywhere]"><span className="font-medium">{line.name}:</span> {line.body}</li>)}
            </ul>
            <ActionButton action={dismissChatReport.bind(null, item.id)}>Mark as handled</ActionButton>
          </article>
        ))}
      </section>
    </div>
  );
}
