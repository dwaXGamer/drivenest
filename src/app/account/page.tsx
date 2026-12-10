import type { Metadata } from "next";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { DOC_LABEL } from "@/lib/cars";
import { formatDate } from "@/lib/text";
import { PageHead } from "@/components/bits";
import { Icon } from "@/components/Icon";
import { LicenceForm, PasswordForm, PhoneVerify, ProfileForm } from "@/components/AccountForms";

export const metadata: Metadata = { title: "Account" };

const LIC = { NONE: ["Not sent", ""], PENDING: ["Waiting to be checked", "amber"], VERIFIED: ["Checked", "green"], REJECTED: ["Please send again", "red"] } as const;

export default async function Account() {
  const user = await requireUser("/account");
  const me = await db.user.findUniqueOrThrow({ where: { id: user.id }, include: { documents: { where: { carId: null }, orderBy: { createdAt: "desc" } } } });
  const iso = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  const [licLabel, licTone] = LIC[me.licenceStatus];
  return (
    <div className="wrap narrow stack">
      <PageHead title="Account" sub={me.email} />
      <section className="card pad-lg">
        <h2>Profile</h2>
        <ProfileForm p={{ name: me.name, phone: me.phone, province: me.province, city: me.city, dateOfBirth: iso(me.dateOfBirth), alertsPhone: me.alertsPhone, alertsEmail: me.alertsEmail }} />
      </section>
      <section className="card pad-lg">
        <div className="row between"><h2 className="mb0">Phone</h2>{me.phoneVerifiedAt ? <span className="badge green"><Icon name="check" />Verified</span> : <span className="badge amber">Not verified</span>}</div>
        {!me.phoneVerifiedAt && <div className="mt"><PhoneVerify phone={me.phone} /></div>}
      </section>
      {me.role !== "ADMIN" && (
        <section className="card pad-lg" id="licence">
          <div className="row between"><h2 className="mb0">Driver&apos;s licence</h2><span className={`badge ${licTone}`}>{licLabel}</span></div>
          <p className="small soft">Needed for self drive trips. Not needed when you hire with a driver.</p>
          {me.licenceStatus === "REJECTED" && me.licenceNote && <p className="notice warn small">{me.licenceNote}</p>}
          <LicenceForm number={me.licenceNumber ?? ""} expiry={iso(me.licenceExpiry)} hasFile={me.documents.some((d) => d.kind === "DRIVERS_LICENCE")} />
        </section>
      )}
      {me.documents.length > 0 && (
        <section className="card pad-lg">
          <h2>Your documents</h2>
          <div className="doc-list">
            {me.documents.map((d) => <div className="doc" key={d.id}><Icon name="doc" /><span className="grow">{DOC_LABEL[d.kind]}<span className="tiny muted block">Sent {formatDate(d.createdAt)}</span></span><a className="small" href={`/doc/${d.id}`} target="_blank" rel="noopener">Open</a></div>)}
          </div>
        </section>
      )}
      <section className="card pad-lg">
        <h2>Password</h2>
        <PasswordForm />
      </section>
    </div>
  );
}
