import type { Metadata } from "next";
import { db } from "@/lib/db";
import { BODY_TYPES, TRANSMISSIONS } from "@/lib/cars";
import { CARD_SELECT, readSearch, toQuery, type SearchParams } from "@/lib/search";
import { addDays, formatRange, todayISO } from "@/lib/dates";
import { PAGE_SIZE } from "@/lib/site";
import { PROVINCES } from "@/lib/zw";
import { CarCard } from "@/components/CarCard";
import { Icon } from "@/components/Icon";
import { Pager } from "@/components/Pager";
import { Empty } from "@/components/bits";

export const metadata: Metadata = { title: "Find a car", description: "Rent sedans, SUVs, bakkies and minibuses from checked hosts across Zimbabwe." };

function Filters({ f, idp }: { f: ReturnType<typeof readSearch>["f"]; idp: string }) {
  return (
    <form action="/cars" className="card pad">
      <h2>Filters</h2>
      {f.start && <input type="hidden" name="start" value={f.start} />}
      {f.end && <input type="hidden" name="end" value={f.end} />}
      <div className="field"><label htmlFor={`${idp}q`}>Make, model or place</label><input id={`${idp}q`} name="q" type="search" defaultValue={f.q} placeholder="Hilux, Avondale..." /></div>
      <div className="field">
        <label htmlFor={`${idp}type`}>Type</label>
        <select id={`${idp}type`} name="type" defaultValue={f.type}><option value="">Any type</option>{BODY_TYPES.map((b) => <option key={b.code} value={b.code}>{b.label}</option>)}</select>
      </div>
      <div className="field">
        <label htmlFor={`${idp}gear`}>Gearbox</label>
        <select id={`${idp}gear`} name="gear" defaultValue={f.gear}><option value="">Any</option>{TRANSMISSIONS.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}</select>
      </div>
      <div className="field">
        <label htmlFor={`${idp}seats`}>Seats</label>
        <select id={`${idp}seats`} name="seats" defaultValue={f.seats ? String(f.seats) : ""}><option value="">Any</option>{[4, 5, 7, 8, 14].map((n) => <option key={n} value={n}>{n} or more</option>)}</select>
      </div>
      <div className="field"><label htmlFor={`${idp}max`}>Most per day (USD)</label><input id={`${idp}max`} name="max" inputMode="decimal" defaultValue={f.max} placeholder="e.g. 80" /></div>
      <label className="check field"><input type="checkbox" name="driver" value="1" defaultChecked={f.driver} /> <span>With a driver</span></label>
      <label className="check field"><input type="checkbox" name="delivery" value="1" defaultChecked={f.delivery} /> <span>Host delivers</span></label>
      <div className="field">
        <label htmlFor={`${idp}sort`}>Sort</label>
        <select id={`${idp}sort`} name="sort" defaultValue={f.sort}><option value="best">Most trips</option><option value="price">Lowest price</option><option value="price-desc">Highest price</option><option value="new">Newest</option></select>
      </div>
      <input type="hidden" name="province" value={f.province} />
      <input type="hidden" name="city" value={f.city} />
      <button className="btn block">Show cars</button>
      <p className="center small mt0"><a href="/cars">Clear all</a></p>
    </form>
  );
}

export default async function Cars({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const { f, where, orderBy, dates } = readSearch(await searchParams);
  const [total, cars] = await Promise.all([
    db.car.count({ where }),
    db.car.findMany({ where, orderBy, select: CARD_SELECT, skip: (f.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);
  const today = todayISO();
  const keep = { q: f.q, province: f.province, city: f.city, type: f.type, gear: f.gear, seats: f.seats || "", max: f.max, start: f.start, end: f.end, driver: f.driver, delivery: f.delivery, sort: f.sort === "best" ? "" : f.sort };
  const carQuery = dates ? toQuery({ start: f.start, end: f.end, driver: f.driver }) : f.driver ? "?driver=1" : "";

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Find a car</h1>
        <form action="/cars" className="searchbar card">
          <div className="field">
            <label htmlFor="s-province">Where</label>
            <select id="s-province" name="province" defaultValue={f.province}><option value="">Anywhere in Zimbabwe</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select>
          </div>
          <div className="field"><label htmlFor="s-start">Pick up</label><input id="s-start" name="start" type="date" min={today} defaultValue={f.start} /></div>
          <div className="field"><label htmlFor="s-end">Return</label><input id="s-end" name="end" type="date" min={addDays(today, 1)} defaultValue={f.end} /></div>
          {f.type && <input type="hidden" name="type" value={f.type} />}
          {f.driver && <input type="hidden" name="driver" value="1" />}
          <button className="btn amber"><Icon name="search" />Search</button>
        </form>
      </div>
      <div className="search-layout">
        <aside className="filters">
          <details className="filters-toggle card pad"><summary className="row between"><strong>Filters and sort</strong><Icon name="filter" /></summary><div className="mt0"><Filters f={f} idp="m-" /></div></details>
          <div className="filters-desktop"><Filters f={f} idp="d-" /></div>
        </aside>
        <section>
          <p className="soft">
            {total} car{total === 1 ? "" : "s"}{f.province ? ` in ${f.province}` : ""}
            {dates ? ` free ${formatRange(dates.start, dates.end)} (${dates.days} day${dates.days === 1 ? "" : "s"})` : ""}
            {f.start && !dates ? ". Check your dates: the return must be after the pick up, from today on." : ""}
          </p>
          {cars.length > 0 ? (
            <div className="cars">{cars.map((c) => <CarCard key={c.id} car={c} query={carQuery} />)}</div>
          ) : (
            <div className="card"><Empty icon="search" title="No cars match yet"><p>Try other dates, a wider area or fewer filters.</p><a className="btn ghost" href="/cars">Clear filters</a></Empty></div>
          )}
          <Pager page={f.page} pages={pages} href={(p) => `/cars${toQuery({ ...keep, page: p })}`} />
        </section>
      </div>
    </div>
  );
}
