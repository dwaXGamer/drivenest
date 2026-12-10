import { db } from "@/lib/db";
import { BODY_TYPES } from "@/lib/cars";
import { CARD_SELECT, PUBLIC_CAR } from "@/lib/search";
import { addDays, todayISO } from "@/lib/dates";
import { PROVINCES } from "@/lib/zw";
import { CarCard } from "@/components/CarCard";
import { Icon } from "@/components/Icon";

export default async function Home() {
  const today = todayISO();
  const [cars, count] = await Promise.all([
    db.car.findMany({ where: PUBLIC_CAR, select: CARD_SELECT, orderBy: [{ tripCount: "desc" }, { createdAt: "desc" }], take: 8 }),
    db.car.count({ where: PUBLIC_CAR }),
  ]);
  return (
    <>
      <section className="hero">
        <div className="hero-photo p0" aria-hidden="true" />
        <div className="hero-shade" aria-hidden="true" />
        <div className="hero-road" aria-hidden="true" />
        <div className="wrap hero-inner">
          <div>
            <span className="eyebrow">Car hire across Zimbabwe</span>
            <h1>Your car for the trip, <em>from a host who lives here.</em></h1>
            <p className="lead">Sedans for town, bakkies for the farm, minibuses for the wedding. Self drive or with a driver, from hosts our team has checked.</p>
            <div className="hero-proof">
              <span><Icon name="shield" />Every host checked</span>
              <span><Icon name="money" />Full price before you ask</span>
              <span><Icon name="driver" />Self drive or with a driver</span>
            </div>
          </div>
          <form className="planner glass dark" action="/cars">
            <h2><Icon name="road" />Plan your trip</h2>
            <div className="field">
              <label htmlFor="h-province">Where do you need it?</label>
              <select id="h-province" name="province" defaultValue="">
                <option value="">Anywhere in Zimbabwe</option>
                {PROVINCES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
            <div className="grid2">
              <div className="field"><label htmlFor="h-start">Pick up</label><input id="h-start" name="start" type="date" min={today} defaultValue={addDays(today, 1)} /></div>
              <div className="field"><label htmlFor="h-end">Return</label><input id="h-end" name="end" type="date" min={addDays(today, 1)} defaultValue={addDays(today, 4)} /></div>
            </div>
            <label className="check"><input type="checkbox" name="driver" value="1" /> <span>I want a driver</span></label>
            <button className="btn amber block lg">Find cars <Icon name="arrow" /></button>
          </form>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div><span className="eyebrow">Browse by type</span><h2>What are you driving?</h2></div>
            <a href="/cars">All cars</a>
          </div>
          <div className="types">
            {BODY_TYPES.map((b) => (
              <a key={b.code} className="type" href={`/cars?type=${b.code}`}><Icon name={b.icon} />{b.plural}</a>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <div><span className="eyebrow">On DriveNest now</span><h2>{cars.length > 0 ? "Ready to book" : "Cars are on their way"}</h2>
              {count > 0 && <p>{count} car{count === 1 ? "" : "s"} listed by checked hosts.</p>}
            </div>
            {cars.length > 0 && <a className="btn ghost sm" href="/cars">See all cars</a>}
          </div>
          {cars.length > 0 ? (
            <div className="cars">{cars.map((c) => <CarCard key={c.id} car={c} />)}</div>
          ) : (
            <div className="card pad-lg center">
              <p className="soft">We are checking our first hosts now. Have a car that sits idle? Be one of the first on DriveNest.</p>
              <a className="btn amber" href="/host">List your car</a>
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <span className="eyebrow">How a booking works</span>
          <h2>Four stops from request to return</h2>
          <div className="lane" />
          <ol className="journey">
            <li><h3>Ask for your dates</h3><p>See the full price, deposit and rules, then send a request. Nothing is paid yet.</p></li>
            <li><h3>The host accepts</h3><p>Usually within a few hours. The dates are then held for you and nobody else can book them.</p></li>
            <li><h3>Pay and collect</h3><p>Pay the host by EcoCash, bank or cash. At pick up you both record the km and fuel in the app.</p></li>
            <li><h3>Return and review</h3><p>Bring it back on time with the same fuel. The host returns your deposit and you review each other.</p></li>
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <div className="panel dark">
            <span className="eyebrow">For renters</span>
            <h2>Know what you are getting</h2>
            <ul>
              <li><Icon name="check" />Real photos and the year, gearbox and fuel of every car</li>
              <li><Icon name="check" />Daily price, driver, delivery and deposit shown before you ask</li>
              <li><Icon name="check" />Km and fuel recorded at pick up and return, so nobody argues later</li>
              <li><Icon name="check" />Reviews only from people who actually took a trip</li>
            </ul>
            <a className="btn amber" href="/cars">Find a car</a>
          </div>
          <div className="panel light">
            <span className="eyebrow">For hosts</span>
            <h2>Put your car to work</h2>
            <ul>
              <li><Icon name="check" />You set the price, the deposit, the km and who can drive</li>
              <li><Icon name="check" />Accept or decline every request yourself</li>
              <li><Icon name="check" />Renters send their licence, and you check it in person at pick up</li>
              <li><Icon name="check" />Payment goes straight to you, by EcoCash, bank or cash</li>
            </ul>
            <a className="btn" href="/host">Become a host</a>
          </div>
        </div>
      </section>
    </>
  );
}
