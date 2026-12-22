import type { Metadata } from "next";
import { RequestForm } from "@/components/RequestForm";

export const metadata: Metadata = { title: "New request" };

export default function NewRequestPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="page-title mb-6">Ask for a sponsor</h1>
      <RequestForm />
    </div>
  );
}
