import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingView, loadBooking } from "@/components/BookingView";

export const metadata: Metadata = { title: "Booking" };

export default async function AdminBooking({ params }: { params: Promise<{ id: string }> }) {
  const b = await loadBooking((await params).id);
  if (!b) notFound();
  return <><div className="crumbs mt"><a href="/admin/bookings">Bookings</a></div><BookingView b={b} viewer="admin" /></>;
}
