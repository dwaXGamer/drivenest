import type { Metadata } from "next";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/text";
import { hideReview } from "@/actions/admin";
import { Empty, PageHead } from "@/components/bits";
import { Stars } from "@/components/Icon";

export const metadata: Metadata = { title: "Reviews" };

export default async function AdminReviews() {
  const list = await db.review.findMany({ include: { author: { select: { name: true } }, subject: { select: { name: true, businessName: true } }, booking: { select: { id: true, number: true } } }, orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <>
      <PageHead title="Reviews" sub="Hide reviews that break the rules (insults, private details, off topic). Hidden car reviews stop counting towards the rating." />
      <div className="card">
        {list.length === 0 ? <Empty icon="star" title="No reviews yet" /> : list.map((r) => (
          <div className="list-row" key={r.id}>
            <div className="main">
              <div className="row small"><Stars value={r.rating} /><strong className="strong">{r.author.name}</strong> about {r.subject.businessName || r.subject.name} &middot; <a href={`/admin/bookings/${r.booking.id}`}>{r.booking.number}</a> &middot; {formatDate(r.createdAt)}{r.hidden && <span className="badge red">Hidden</span>}</div>
              <p className="small soft mb0">{r.body}</p>
            </div>
            <form action={hideReview} className="side-r"><input type="hidden" name="reviewId" value={r.id} /><button className="btn ghost sm">{r.hidden ? "Show" : "Hide"}</button></form>
          </div>
        ))}
      </div>
    </>
  );
}
