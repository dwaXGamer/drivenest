import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireHost } from "@/lib/auth";
import { sweepSoon } from "@/lib/sweep";
import { BookingView, loadBooking } from "@/components/BookingView";

export const metadata: Metadata = { title: "Booking" };

export default async function HostBooking({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireHost(`/hosting/bookings/${id}`);
  sweepSoon();
  const b = await loadBooking(id);
  if (!b || b.hostId !== user.id) notFound();
  return <><div className="crumbs mt"><a href="/hosting/bookings">Bookings</a></div><BookingView b={b} viewer="host" /></>;
}
