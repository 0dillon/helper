import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RequestForm } from "@/components/RequestForm";
import { requireUser } from "@/lib/auth";
import { getVisibleRequest } from "@/lib/requests";

export const metadata: Metadata = { title: "Edit request" };

export default async function EditRequestPage({ params }: PageProps<"/requests/[id]/edit">) {
  const user = await requireUser();
  const request = getVisibleRequest(user, (await params).id);
  if (!request || request.ownerId !== user.id || request.status !== "active" || request.moderation === "removed") notFound();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="page-title mb-6">Edit your request</h1>
      <RequestForm request={request} />
    </div>
  );
}
