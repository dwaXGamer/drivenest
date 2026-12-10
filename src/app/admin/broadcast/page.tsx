import type { Metadata } from "next";
import { PageHead } from "@/components/bits";
import { BroadcastForm } from "@/components/AdminForms";

export const metadata: Metadata = { title: "Broadcast" };

export default function Broadcast() {
  return (
    <>
      <PageHead title="Broadcast" sub="An in-app notification to every member, or to hosts only. It does not send SMS or email." />
      <div className="card pad-lg"><BroadcastForm /></div>
    </>
  );
}
