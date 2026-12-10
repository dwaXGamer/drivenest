import type { Metadata } from "next";
import type { HostStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { DOC_LABEL } from "@/lib/cars";
import { formatDate } from "@/lib/text";
import { Empty, PageHead, Tabs } from "@/components/bits";
import { HostDecision } from "@/components/AdminForms";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Host checks" };
const TABS: { key: HostStatus; label: string }[] = [{ key: "PENDING", label: "Waiting" }, { key: "ACTIVE", label: "Approved" }, { key: "REJECTED", label: "Asked for changes" }, { key: "SUSPENDED", label: "Suspended" }];

export default async function Hosts({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const want = (await searchParams).s;
  const tab = TABS.find((t) => t.key === want)?.key ?? "PENDING";
  const counts = await db.user.groupBy({ by: ["hostStatus"], _count: true });
  const list = await db.user.findMany({
    where: { hostStatus: tab },
    include: { documents: { where: { carId: null, kind: { in: ["NATIONAL_ID", "BUSINESS_REGISTRATION"] } } }, _count: { select: { cars: true } } },
    orderBy: { hostAppliedAt: tab === "PENDING" ? "asc" : "desc" }, take: 100,
  });
  return (
    <>
      <PageHead title="Host checks" sub="Compare the ID with the name and phone on the account before approving." />
      <Tabs active={tab} tabs={TABS.map((t) => ({ key: t.key, label: t.label, href: `/admin/hosts?s=${t.key}`, n: counts.find((c) => c.hostStatus === t.key)?._count ?? 0 }))} />
      {list.length === 0 ? <div className="card"><Empty icon="shield" title="Nobody here" /></div> : list.map((u) => (
        <div className="card pad mt" key={u.id}>
          <div className="row between top">
            <div>
              <h3 className="mb0"><a href={`/admin/users/${u.id}`}>{u.businessName ? `${u.businessName} (${u.name})` : u.name}</a></h3>
              <div className="small soft">{u.email} &middot; {u.phone}{u.phoneVerifiedAt ? " (verified)" : ""} &middot; {u.city}, {u.province}</div>
              <div className="tiny muted">Applied {u.hostAppliedAt ? formatDate(u.hostAppliedAt) : "?"} &middot; {u._count.cars} car{u._count.cars === 1 ? "" : "s"} added</div>
              {u.bio && <p className="small soft mb0">{u.bio}</p>}
              {u.hostNote && <p className="small mb0"><strong>Note:</strong> {u.hostNote}</p>}
            </div>
            <div className="doc-list">
              {u.documents.length === 0 && <span className="badge red">No ID uploaded</span>}
              {u.documents.map((d) => <a key={d.id} className="doc small" href={`/doc/${d.id}`} target="_blank" rel="noopener"><Icon name="doc" />{DOC_LABEL[d.kind]}</a>)}
            </div>
          </div>
          <div className="mt"><HostDecision userId={u.id} status={u.hostStatus} /></div>
        </div>
      ))}
    </>
  );
}
