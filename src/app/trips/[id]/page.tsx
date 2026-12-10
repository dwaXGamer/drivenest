import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { sweepSoon } from "@/lib/sweep";
import { BookingView, loadBooking } from "@/components/BookingView";

export const metadata: Metadata = { title: "Trip" };

export default async function Trip({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/trips/${id}`);
  sweepSoon();
  const b = await loadBooking(id);
  if (!b || b.renterId !== user.id) notFound();
  const sent = (await searchParams).sent === "1" && b.status === "REQUESTED";
  return (
    <>
      <div className="crumbs mt"><a href="/trips">My trips</a></div>
      {sent && <p className="notice ok">Request sent to the host. We will let you know by SMS or WhatsApp and email as soon as they answer.</p>}
      <BookingView b={b} viewer="renter" />
    </>
  );
}
