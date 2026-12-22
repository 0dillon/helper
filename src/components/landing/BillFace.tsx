import type { ReactNode } from "react";
import { formatNaira } from "@/lib/money";
import { totalOf, type SampleBill } from "./samples";

export function BillFace({ bill, children }: { bill: SampleBill; children?: ReactNode }) {
  return (
    <div className="flex h-full flex-col p-6 pb-9">
      <p className="help">{bill.issuer}, sample bill</p>
      <p className="display mt-2 text-2xl" style={{ fontStretch: "88%" }}>{bill.title}</p>
      <dl className="mt-5 mb-0 border-t-[5px] border-ink">
        {[...bill.lines, ["Total", totalOf(bill)] as [string, number]].map(([label, kobo]) => (
          <div key={label} className="flex items-baseline justify-between border-b-[1.5px] border-dashed border-rule-2 py-2.5 last:border-0 last:font-semibold">
            <dt>{label}</dt>
            <dd className={`fig m-0 ${label === "Total" ? "text-2xl" : ""}`}>{formatNaira(kobo)}</dd>
          </div>
        ))}
      </dl>
      {children}
      <p className="mt-auto leading-snug">{bill.reason}</p>
    </div>
  );
}
