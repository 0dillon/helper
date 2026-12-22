import type { Metadata } from "next";
import { RequestForm } from "@/components/RequestForm";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "New request" };

export default async function NewRequestPage() {
  const user = await requireUser();
  return (
    <div>
      <h1 className="page-title mb-7">What needs paying?</h1>
      <RequestForm ownerName={user.name} />
    </div>
  );
}
