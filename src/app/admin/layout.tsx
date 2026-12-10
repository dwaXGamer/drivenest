import { displayName, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { DashSide, SideUser } from "@/components/DashSide";
import { Avatar } from "@/components/bits";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin("/admin");
  const [hosts, licences, failed] = await Promise.all([
    db.user.count({ where: { hostStatus: "PENDING" } }),
    db.user.count({ where: { licenceStatus: "PENDING" } }),
    db.outbox.count({ where: { status: "FAILED" } }),
  ]);
  return (
    <div className="wrap dash">
      <DashSide
        title="Admin"
        head={<SideUser name={displayName(user)} role="Administrator"><Avatar user={user} /></SideUser>}
        groups={[
          { links: [{ href: "/admin", label: "Overview", icon: "grid", exact: true }] },
          { label: "Checks", links: [
            { href: "/admin/hosts", label: "Host checks", icon: "shield", count: hosts },
            { href: "/admin/licences", label: "Licence checks", icon: "doc", count: licences },
          ] },
          { label: "Marketplace", links: [
            { href: "/admin/bookings", label: "Bookings", icon: "calendar" },
            { href: "/admin/cars", label: "Cars", icon: "car" },
            { href: "/admin/users", label: "Members", icon: "users" },
            { href: "/admin/reviews", label: "Reviews", icon: "star" },
          ] },
          { label: "Messages", links: [
            { href: "/admin/broadcast", label: "Broadcast", icon: "megaphone" },
            { href: "/admin/outbox", label: "Messages out", icon: "outbox", count: failed },
            { href: "/admin/activity", label: "Activity", icon: "list" },
          ] },
        ]}
      />
      <div className="dash-main">{children}</div>
    </div>
  );
}
