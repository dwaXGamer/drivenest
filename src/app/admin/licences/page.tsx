import type { Metadata } from "next";
import { db } from "@/lib/db";
import { ageOn, formatDay, parseISODate, todayISO } from "@/lib/dates";
import { Empty, PageHead } from "@/components/bits";
import { LicenceDecision } from "@/components/AdminForms";
import { Icon } from "@/components/Icon";

export const metadata: Metadata = { title: "Licence checks" };

export default async function Licences() {
  const list = await db.user.findMany({ where: { licenceStatus: "PENDING" }, include: { documents: { where: { kind: "DRIVERS_LICENCE" } } }, orderBy: { updatedAt: "asc" }, take: 100 });
  const today = parseISODate(todayISO())!;
  return (
    <>
      <PageHead title="Licence checks" sub="Check the photo is a real licence, the name matches the account, and the number and expiry match what they typed." />
      {list.length === 0 ? <div className="card"><Empty icon="doc" title="No licences waiting" /></div> : list.map((u) => (
        <div className="card pad mt" key={u.id}>
          <div className="row between top">
            <div>
              <h3 className="mb0"><a href={`/admin/users/${u.id}`}>{u.name}</a></h3>
              <dl className="kv small">
                <dt>Number</dt><dd>{u.licenceNumber}</dd>
                <dt>Expires</dt><dd>{u.licenceExpiry ? formatDay(u.licenceExpiry) : "?"}</dd>
                <dt>Age</dt><dd>{u.dateOfBirth ? ageOn(u.dateOfBirth, today) : "Not given"}</dd>
              </dl>
            </div>
            {u.documents[0] ? <a className="doc small" href={`/doc/${u.documents[0].id}`} target="_blank" rel="noopener"><Icon name="doc" />Open licence</a> : <span className="badge red">No photo</span>}
          </div>
          <div className="mt"><LicenceDecision userId={u.id} /></div>
        </div>
      ))}
    </>
  );
}
