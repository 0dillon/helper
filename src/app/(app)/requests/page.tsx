import type { Metadata } from "next";
import Link from "next/link";
import { Picture } from "@/components/Picture";
import { Progress } from "@/components/Progress";
import { Status } from "@/components/Status";
import { requireUser } from "@/lib/auth";
import { formatNaira } from "@/lib/money";
import { listOwnRequests } from "@/lib/requests";

export const metadata: Metadata = { title: "My requests" };

export default async function RequestsPage() {
  const requests = listOwnRequests(await requireUser());
  if (requests.length === 0)
    return (
      <div className="grid justify-items-start gap-4 py-10">
        <h1 className="page-title">What needs paying?</h1>
        <p>Post a bill or something you need, and say why. Sponsors see it straight away.</p>
        <Link href="/requests/new" className="btn btn--big btn--ink">Post a request</Link>
      </div>
    );
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">My requests</h1>
        <Link href="/requests/new" className="btn btn--ink">New request</Link>
      </div>
      <ul className="deal m-0 grid list-none gap-7 p-0 sm:grid-cols-2">
        {requests.map((request) => (
          <li key={request.id}>
            <Link href={`/requests/${request.id}`} className="lifted group block h-full no-underline transition-transform duration-500 ease-(--spring) hover:-translate-y-2 hover:rotate-1">
              <span className="bill flex h-full flex-col">
                <span className="relative block h-40 overflow-hidden border-b-[5px] border-ink bg-paper-3">
                  <Picture requestId={request.id} kind={request.hasPhoto ? "photo" : "bill"} alt="" className="size-full object-cover object-top" />
                  <span className="absolute right-4 bottom-4"><Status request={request} /></span>
                </span>
                <span className="grid gap-3 p-5 pb-8">
                  <span className="flex items-end justify-between gap-3">
                    <span className="display text-xl [font-stretch:88%] [overflow-wrap:anywhere]">{request.title}</span>
                    <span className="fig text-xl leading-none">{formatNaira(request.amountKobo)}</span>
                  </span>
                  <Progress amountKobo={request.amountKobo} fundedKobo={request.fundedKobo} />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
