import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { ResetForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Enter your code", robots: { index: false } };

export default async function Reset({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const t = ((await searchParams).t || "").slice(0, 64);
  return (
    <AuthShell title="Check your phone" sub="If an account matches, we sent a 6 digit code by SMS or WhatsApp and email. It works for 15 minutes.">
      <ResetForm ticket={t} />
      <p className="small muted"><a href="/forgot">Send a new code</a></p>
    </AuthShell>
  );
}
