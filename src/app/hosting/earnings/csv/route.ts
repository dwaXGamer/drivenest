import { db } from "@/lib/db";
import { currentUser, isHost } from "@/lib/auth";
import { csvCell } from "@/lib/reports";
import { carTitle } from "@/lib/cars";

export async function GET() {
  const user = await currentUser();
  if (!user || !isHost(user)) return new Response("Sign in as a host", { status: 401 });
  const rows = await db.booking.findMany({ where: { hostId: user.id, status: "COMPLETED" }, include: { car: { select: { make: true, model: true, year: true } }, renter: { select: { name: true } } }, orderBy: { endDate: "desc" } });
  const head = ["Booking", "Car", "Renter", "Pick up", "Return", "Days", "Currency", "Total", "Driver", "Delivery", "Discount", "Payment", "Deposit kept"];
  const lines = [head.join(",")].concat(rows.map((b) => [
    b.number, carTitle(b.car), b.renter.name, b.startDate.toISOString().slice(0, 10), b.endDate.toISOString().slice(0, 10), b.days, b.currency,
    (b.totalCents / 100).toFixed(2), (b.driverCents / 100).toFixed(2), (b.deliveryCents / 100).toFixed(2), (b.discountCents / 100).toFixed(2), b.paymentStatus, (b.depositKeptCents / 100).toFixed(2),
  ].map(csvCell).join(",")));
  return new Response(lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="drivenest-earnings-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "private, no-store" },
  });
}
