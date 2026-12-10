import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/text";
import { Pager } from "@/components/Pager";
import { Empty, PageHead } from "@/components/bits";

export const metadata: Metadata = { title: "Members" };

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 80);
  const page = Math.max(1, Number(sp.page) || 1);
  const where: Prisma.UserWhereInput = q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { businessName: { contains: q, mode: "insensitive" } }] } : {};
  const [total, list] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 50, take: 50, include: { _count: { select: { trips: true, cars: true } } } }),
  ]);
  return (
    <>
      <PageHead title="Members" sub={`${total} account${total === 1 ? "" : "s"}`} />
      <form className="row mt" action="/admin/users"><label htmlFor="uq" className="sr-only">Search</label><input id="uq" name="q" type="search" defaultValue={q} placeholder="Name, email, phone or company" className="grow" /><button className="btn">Search</button></form>
      <div className="card table-wrap">
        {list.length === 0 ? <Empty icon="users" title="No members found" /> : (
          <table className="table">
            <thead><tr><th>Name</th><th>Contact</th><th>Host</th><th>Licence</th><th className="num">Trips</th><th className="num">Cars</th><th>Joined</th></tr></thead>
            <tbody>{list.map((u) => (
              <tr key={u.id}>
                <td><a href={`/admin/users/${u.id}`}>{u.name}</a>{u.businessName && <div className="tiny muted">{u.businessName}</div>}{u.role === "ADMIN" && <span className="badge dark">Admin</span>}{u.status === "SUSPENDED" && <span className="badge red">Suspended</span>}</td>
                <td className="small">{u.email}<div className="tiny muted">{u.phone}</div></td>
                <td className="small">{u.hostStatus === "NONE" ? "" : u.hostStatus.toLowerCase()}</td>
                <td className="small">{u.licenceStatus === "NONE" ? "" : u.licenceStatus.toLowerCase()}</td>
                <td className="num">{u._count.trips}</td><td className="num">{u._count.cars}</td>
                <td className="small nowrap">{formatDate(u.createdAt)}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </div>
      <Pager page={page} pages={Math.ceil(total / 50)} href={(p) => `/admin/users?q=${encodeURIComponent(q)}&page=${p}`} />
    </>
  );
}
