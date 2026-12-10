import type { Metadata } from "next";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/text";
import { Empty, PageHead } from "@/components/bits";

export const metadata: Metadata = { title: "Activity" };

export default async function Activity() {
  const list = await db.auditLog.findMany({ include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <>
      <PageHead title="Activity" sub="Sign ins, bookings, approvals and every time an admin opened a private document." />
      <div className="card table-wrap">
        {list.length === 0 ? <Empty icon="list" title="Nothing yet" /> : (
          <table className="table">
            <thead><tr><th>When</th><th>Who</th><th>What</th><th>Target</th><th>IP</th></tr></thead>
            <tbody>{list.map((l) => <tr key={l.id}><td className="small nowrap">{formatDateTime(l.createdAt)}</td><td className="small">{l.user?.name ?? "System"}</td><td className="small"><code>{l.action}</code></td><td className="tiny muted">{l.target}</td><td className="tiny muted">{l.ip}</td></tr>)}</tbody>
          </table>
        )}
      </div>
    </>
  );
}
