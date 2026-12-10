import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/auth";
import { PageHead } from "@/components/bits";
import { HostSettingsForm } from "@/components/HostForms";

export const metadata: Metadata = { title: "Host settings" };

export default async function HostSettings() {
  const user = await requireHost("/hosting/settings");
  const d = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { businessName: true, bio: true, payEcocash: true, payBank: true, responseHours: true } });
  return (
    <>
      <PageHead title="Host settings" sub={<>Shown on your <a href={`/hosts/${user.id}`}>public profile</a>. Your phone, ID and licence details are under <a href="/account">Account</a>.</>} />
      <div className="card pad-lg"><HostSettingsForm d={d} /></div>
    </>
  );
}
