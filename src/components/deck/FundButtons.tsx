"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { RequestItem } from "@/lib/requests";
import { PaymentSheet } from "./PaymentSheet";

export function FundButtons({ request }: { request: RequestItem }) {
  const router = useRouter();
  const [paying, setPaying] = useState<"part" | "full" | null>(null);
  return (
    <div className="flex flex-wrap gap-3">
      <button type="button" className="btn btn--big btn--ink" onClick={() => setPaying("full")}>Pay it all</button>
      <button type="button" className="btn btn--big btn--card" onClick={() => setPaying("part")}>Pay part</button>
      {paying && (
        <PaymentSheet
          request={request}
          kind={paying}
          onClose={() => {
            setPaying(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
