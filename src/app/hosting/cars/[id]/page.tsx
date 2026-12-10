import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireHost } from "@/lib/auth";
import { carTitle, DOC_LABEL, MAX_PHOTOS } from "@/lib/cars";
import { formatDay, parseISODate, todayISO } from "@/lib/dates";
import { takenRanges } from "@/lib/bookings";
import { formatDate } from "@/lib/text";
import { photoAction, removeBlock } from "@/actions/cars";
import { PageHead } from "@/components/bits";
import { Icon } from "@/components/Icon";
import { Calendar } from "@/components/Calendar";
import { BlockForm, CarForm, DocUpload, PhotoUpload, StatusForm } from "@/components/CarForms";

export const metadata: Metadata = { title: "Edit car" };

export default async function EditCar({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ added?: string }> }) {
  const { id } = await params;
  const user = await requireHost(`/hosting/cars/${id}`);
  const car = await db.car.findFirst({ where: { id, hostId: user.id }, include: { photos: { orderBy: { sort: "asc" } }, documents: { orderBy: { createdAt: "desc" } }, blocks: { where: { endDate: { gt: parseISODate(todayISO())! } }, orderBy: { startDate: "asc" } } } });
  if (!car) notFound();
  const added = (await searchParams).added === "1";
  const taken = await takenRanges(car.id, parseISODate(todayISO())!);
  const hasReg = car.documents.some((d) => d.kind === "VEHICLE_REGISTRATION");
  const status = { DRAFT: "Draft, not visible to renters", LISTED: user.hostStatus === "ACTIVE" ? "Listed, renters can book it" : "Listed, visible once your host account is approved", PAUSED: "Paused, not visible to renters", SUSPENDED: "Hidden by the DriveNest team" }[car.status];

  return (
    <div className="stack">
      <PageHead title={carTitle(car)} sub={status} crumbs={[{ href: "/hosting/cars", label: "My cars" }]}>
        <div className="row">
          <a className="btn ghost sm" href={`/cars/${car.id}`}><Icon name="eye" />Preview</a>
          {car.status === "LISTED" ? <StatusForm carId={car.id} to="PAUSED" label="Pause" className="btn ghost sm" />
            : car.status !== "SUSPENDED" && <StatusForm carId={car.id} to="LISTED" label="List this car" className="btn amber sm" />}
        </div>
      </PageHead>
      {added && <p className="notice ok">Car saved. Now add photos and the registration book, then list it.</p>}

      <section className="card pad" id="photos">
        <h2>Photos <span className="small muted">{car.photos.length} of {MAX_PHOTOS}</span></h2>
        {car.photos.length > 0 && (
          <div className="photo-grid">
            {car.photos.map((p, i) => (
              <figure key={p.id}>
                <img src={p.url} alt="" width={300} height={225} />
                <figcaption>
                  {i === 0 ? <span className="badge dark">Cover</span> : (
                    <form action={photoAction}><input type="hidden" name="carId" value={car.id} /><input type="hidden" name="photoId" value={p.id} /><button className="linkish small" name="op" value="cover">Make cover</button></form>
                  )}
                  <form action={photoAction}><input type="hidden" name="carId" value={car.id} /><input type="hidden" name="photoId" value={p.id} /><button className="linkish small" name="op" value="delete" aria-label="Delete photo"><Icon name="trash" className="tiny" /></button></form>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        {car.photos.length < MAX_PHOTOS && <div className="mt"><PhotoUpload carId={car.id} /></div>}
      </section>

      <section className="card pad" id="papers">
        <h2>Papers</h2>
        <p className="small soft">The registration book is needed to list the car. Renters never see these files: they are encrypted and only you and the DriveNest team can open them.</p>
        {!hasReg && <p className="notice warn small">Registration book missing.</p>}
        <div className="doc-list">
          {car.documents.map((d) => (
            <div className="doc" key={d.id}><Icon name="doc" /><span className="grow">{DOC_LABEL[d.kind]}<span className="tiny muted block">Uploaded {formatDate(d.createdAt)}</span></span><a className="small" href={`/doc/${d.id}`} target="_blank" rel="noopener">Open</a></div>
          ))}
        </div>
        <div className="mt"><DocUpload carId={car.id} /></div>
      </section>

      <section className="card pad" id="calendar">
        <h2>Calendar</h2>
        <Calendar taken={taken} />
        {car.blocks.length > 0 && (
          <div className="mt">
            <h3>Closed dates</h3>
            {car.blocks.map((b) => (
              <form key={b.id} action={removeBlock} className="row small">
                <input type="hidden" name="carId" value={car.id} /><input type="hidden" name="blockId" value={b.id} />
                <span>{formatDay(b.startDate)} to {formatDay(b.endDate)}{b.note ? ` (${b.note})` : ""}</span>
                <button className="linkish">Open again</button>
              </form>
            ))}
          </div>
        )}
        <div className="mt"><h3>Close dates</h3><BlockForm carId={car.id} today={todayISO()} /></div>
      </section>

      <section className="card pad-lg" id="details">
        <h2>Details and price</h2>
        <CarForm car={car} defaults={{}} />
      </section>
    </div>
  );
}
