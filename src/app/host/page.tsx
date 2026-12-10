import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { HostApplyForm } from "@/components/HostForms";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "List your car", description: "Earn from your car on DriveNest. You set the price and the rules, and you are paid directly." };

export default async function Host() {
  const user = await currentUser();
  if (user && (user.hostStatus === "ACTIVE" || user.hostStatus === "PENDING" || user.hostStatus === "SUSPENDED")) redirect("/hosting");
  const me = user ? await db.user.findUnique({ where: { id: user.id }, select: { businessName: true, province: true, city: true, bio: true, payEcocash: true, payBank: true, hostNote: true, hostStatus: true, _count: { select: { documents: { where: { kind: "NATIONAL_ID" } } } } } }) : null;
  return (
    <div className="wrap">
      <div className="page-head">
        <span className="eyebrow">Hosting on DriveNest</span>
        <h1>Put your car to work</h1>
        <p>Rent out a car, a bakkie or a whole fleet. You decide the price, who drives and when.</p>
      </div>
      <div className="trip-grid section">
        <div>
          <ol className="journey">
            <li><h3>Apply once</h3><p>Send your ID. We check it, usually within a day.</p></li>
            <li><h3>List your cars</h3><p>Photos, price per day, deposit, km and the registration book (kept private).</p></li>
            <li><h3>Accept requests</h3><p>You see the renter, their licence check and reviews, then accept or decline.</p></li>
            <li><h3>Get paid directly</h3><p>EcoCash, bank or cash, straight to you. Record km and fuel at pick up and return.</p></li>
          </ol>
          <div className="panel light mt">
            <h2>What hosts agree to</h2>
            <ul>
              <li><Icon name="check" />The car is roadworthy, licensed with ZINARA and insured for hire</li>
              <li><Icon name="check" />Photos and details match the real car</li>
              <li><Icon name="check" />Check the renter&apos;s licence and ID in person before handing over</li>
              <li><Icon name="check" />Return deposits promptly and explain anything you keep</li>
            </ul>
          </div>
        </div>
        <div className="card pad-lg">
          {!user ? (
            <>
              <h2>Start with a free account</h2>
              <p className="soft">One account to rent and to host.</p>
              <a className="btn amber block lg" href="/register?host=1">Create an account</a>
              <p className="center small">Already a member? <a href="/login?next=/host">Sign in</a></p>
            </>
          ) : user.role === "ADMIN" ? (
            <p className="notice info">Admin accounts cannot host. Use a separate member account.</p>
          ) : (
            <>
              <h2>Your host application</h2>
              {me?.hostStatus === "REJECTED" && me.hostNote && <div className="notice warn"><strong>Our team asked for changes:</strong> {me.hostNote}</div>}
              <HostApplyForm d={me ?? {}} hasId={(me?._count.documents ?? 0) > 0} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
