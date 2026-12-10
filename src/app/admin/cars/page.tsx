import type { Metadata } from "next";
import type { CarStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { carTitle } from "@/lib/cars";
import { formatMoney } from "@/lib/money";
import { moderateCar } from "@/actions/admin";
import { Empty, PageHead, Tabs } from "@/components/bits";

export const metadata: Metadata = { title: "Cars" };
const TABS: { key: CarStatus; label: string }[] = [{ key: "LISTED", label: "Listed" }, { key: "PAUSED", label: "Paused" }, { key: "DRAFT", label: "Drafts" }, { key: "SUSPENDED", label: "Hidden by us" }];

export default async function AdminCars({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const want = (await searchParams).s;
  const tab = TABS.find((t) => t.key === want)?.key ?? "LISTED";
  const [counts, list] = await Promise.all([
    db.car.groupBy({ by: ["status"], _count: true }),
    db.car.findMany({ where: { status: tab }, include: { host: { select: { id: true, name: true, businessName: true, hostStatus: true } }, photos: { take: 1, orderBy: { sort: "asc" } }, _count: { select: { documents: { where: { kind: "VEHICLE_REGISTRATION" } } } } }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return (
    <>
      <PageHead title="Cars" />
      <Tabs active={tab} tabs={TABS.map((t) => ({ key: t.key, label: t.label, href: `/admin/cars?s=${t.key}`, n: counts.find((c) => c.status === t.key)?._count ?? 0 }))} />
      <div className="card">
        {list.length === 0 ? <Empty title="No cars" /> : list.map((c) => (
          <div className="list-row" key={c.id}>
            {c.photos[0] ? <img className="thumb" src={c.photos[0].url} alt="" width={84} height={62} /> : <span className="thumb" />}
            <div className="main">
              <strong><a href={`/cars/${c.id}`}>{carTitle(c)}</a></strong>
              <span className="small soft">{c.city} &middot; {formatMoney(c.dayCents, c.currency)} a day &middot; <a href={`/admin/users/${c.host.id}`}>{c.host.businessName || c.host.name}</a> ({c.host.hostStatus.toLowerCase()})</span>
              {c._count.documents === 0 && <span className="badge red">No registration book</span>}
            </div>
            <form action={moderateCar} className="side-r">
              <input type="hidden" name="carId" value={c.id} />
              {c.status === "SUSPENDED" ? <button className="btn sm" name="to" value="PAUSED">Allow again</button> : <><input name="note" placeholder="Reason for the host" aria-label="Reason" /><button className="btn danger ghost sm" name="to" value="SUSPENDED">Hide car</button></>}
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
