import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentUser, homeFor } from "@/lib/auth";
import { safeNext } from "@/lib/text";
import { AuthShell } from "@/components/AuthShell";
import { RegisterForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Create an account" };

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string; host?: string }> }) {
  const sp = await searchParams;
  const u = await currentUser();
  if (u) redirect(homeFor(u));
  return (
    <AuthShell title="Join DriveNest" sub={<>One account to rent and to host. Already a member? <a href="/login">Sign in</a></>}>
      <RegisterForm host={sp.host === "1"} next={safeNext(sp.next, "")} />
    </AuthShell>
  );
}
