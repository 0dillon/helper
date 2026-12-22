import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { currentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Create your account" };

export default async function SignUpPage({ searchParams }: PageProps<"/sign-up">) {
  if (await currentUser()) redirect("/discover");
  return <AuthForm mode="sign-up" role={(await searchParams).role === "requester" ? "requester" : "sponsor"} />;
}
