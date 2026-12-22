import type { Metadata } from "next";
import Link from "next/link";
import { Progress } from "@/components/Progress";
import { Status } from "@/components/Status";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/money";
import { listOwnRequests } from "@/lib/requests";

export const metadata: Metadata = { title: "My requests" };

export default async function RequestsPage() {
  const requests = listOwnRequests(await requireUser());
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">My requests</h1>
        {requests.length > 0 && <Link href="/requests/new" className="btn btn--ink">New request</Link>}
      </div>
      {requests.length === 0 ? (
        <div className="grid justify-items-start gap-3 py-6">
          <p>You haven&apos;t asked for anything yet. Post a bill or something you need, and say why.</p>
          <Link href="/requests/new" className="btn btn--ink">Post a request</Link>
        </div>
      ) : (
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
          {requests.map((request) => (
            <li key={request.id}>
              <Link href={`/requests/${request.id}`} className="stock grid h-full gap-3 p-5 no-underline">
                <span className="flex items-start justify-between gap-3">
                  <span className="text-lg leading-tight font-semibold">{request.title}</span>
                  <Status request={request} />
                </span>
                <span className="fig">{formatNaira(request.amountKobo)}</span>
                <Progress amountKobo={request.amountKobo} fundedKobo={request.fundedKobo} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
