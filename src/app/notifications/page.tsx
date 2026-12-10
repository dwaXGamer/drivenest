import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/text";
import { markAllRead } from "@/actions/account";
import { Empty, PageHead } from "@/components/bits";

export const metadata: Metadata = { title: "Notifications" };

export default async function Notifications() {
  const user = await requireUser("/notifications");
  const list = await db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 100 });
  const unread = list.filter((n) => !n.readAt).length;
  return (
    <div className="wrap narrow">
      <PageHead title="Notifications">{unread > 0 && <form action={markAllRead}><button className="btn ghost sm">Mark all read</button></form>}</PageHead>
      <div className="card">
        {list.length === 0 ? <Empty icon="bell" title="Nothing yet" /> : list.map((n) => {
          const inner = (<><div className="main"><strong>{n.title}</strong><span className="small soft">{n.body}</span></div><div className="side-r tiny muted">{timeAgo(n.createdAt)}{!n.readAt && <span className="badge amber block">New</span>}</div></>);
          return n.href ? <a key={n.id} className="list-row" href={n.href}>{inner}</a> : <div key={n.id} className="list-row">{inner}</div>;
        })}
      </div>
    </div>
  );
}
