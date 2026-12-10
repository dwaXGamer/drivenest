import type { Metadata } from "next";
import { AuthShell } from "@/components/AuthShell";
import { ForgotForm } from "@/components/AuthForms";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function Forgot() {
  return (
    <AuthShell title="Reset your password" sub="We will send a 6 digit code to the phone and email on your account.">
      <ForgotForm />
      <p className="small muted"><a href="/login">Back to sign in</a></p>
    </AuthShell>
  );
}
