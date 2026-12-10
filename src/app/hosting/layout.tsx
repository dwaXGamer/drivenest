import { displayName, requireHost } from "@/lib/auth";
import { db } from "@/lib/db";
import { DashSide, SideUser } from "@/components/DashSide";
import { Avatar } from "@/components/bits";

export default async function HostingLayout({ children }: { children: React.ReactNode }) {
  const user = await requireHost("/hosting");
  const [waiting] = await Promise.all([
    db.booking.count({ where: { hostId: user.id, status: "REQUESTED" } }),
  ]);
  const role = user.hostStatus === "ACTIVE" ? "Approved host" : user.hostStatus === "PENDING" ? "Host, ID being checked" : user.hostStatus === "SUSPENDED" ? "Hosting suspended" : "Host";
  return (
    <div className="wrap dash">
      <DashSide
        title="Hosting"
        head={<SideUser name={displayName(user)} role={role}><Avatar user={user} /></SideUser>}
        groups={[
          { links: [
            { href: "/hosting", label: "Overview", icon: "grid", exact: true },
            { href: "/hosting/bookings", label: "Bookings", icon: "calendar", count: waiting },
            { href: "/hosting/cars", label: "My cars", icon: "car" },
          ] },
          { label: "Business", links: [
            { href: "/hosting/earnings", label: "Earnings", icon: "chart" },
            { href: "/messages", label: "Messages", icon: "chat" },
            { href: "/hosting/settings", label: "Settings", icon: "gear" },
          ] },
        ]}
        foot={[
          { href: `/hosts/${user.id}`, label: "My public page", icon: "eye" },
          { href: "/help", label: "Help", icon: "help" },
        ]}
      />
      <div className="dash-main">{children}</div>
    </div>
  );
}
