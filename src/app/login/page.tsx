import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser, homeFor } from "@/lib/auth";
import { safeNext } from "@/lib/text";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, "");
  const u = await currentUser();
  if (u) redirect(next || homeFor(u));
  return (
    <AuthShell title="Welcome back" sub={<>New here? <a href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`}>Create a free account</a></>}>
      <LoginForm next={next} />
    </AuthShell>
  );
}
