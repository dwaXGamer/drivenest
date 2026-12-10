import type { Car } from "@prisma/client";
import { bodyLabel, carTitle, rating, transmissionLabel, BODY_TYPES } from "@/lib/cars";
import { formatMoney } from "@/lib/money";
import { Icon } from "./Icon";

export type CardCar = Pick<Car, "id" | "make" | "model" | "year" | "bodyType" | "transmission" | "seats" | "city" | "currency" | "dayCents" | "ratingSum" | "ratingCount" | "tripCount" | "driverDayCents" | "driverOnly" | "deliveryCents"> & { photos: { url: string }[] };

export function CarCard({ car, query = "" }: { car: CardCar; query?: string }) {
  const r = rating(car);
  const icon = BODY_TYPES.find((b) => b.code === car.bodyType)?.icon ?? "sedan";
  return (
    <a className="car" href={`/cars/${car.id}${query}`}>
      <div className="car-photo">
        {car.photos[0] ? <img src={car.photos[0].url} alt="" loading="lazy" width={400} height={300} /> : <span className="noimg"><Icon name={icon} /></span>}
        <div className="car-tags">
          <span className="badge">{bodyLabel(car.bodyType)}</span>
          {car.driverOnly ? <span className="badge">With driver</span> : car.driverDayCents !== null ? <span className="badge">Driver available</span> : null}
          {car.deliveryCents !== null && <span className="badge">Delivers</span>}
        </div>
      </div>
      <div className="car-body">
        <h3>{carTitle(car)}</h3>
        <div className="car-meta">
          <span><Icon name="pin" />{car.city}</span>
          <span><Icon name="seat" />{car.seats} seats</span>
          <span><Icon name="gear" />{transmissionLabel(car.transmission)}</span>
        </div>
      </div>
      <div className="car-foot">
        <span className="price">{formatMoney(car.dayCents, car.currency)}<small> / day</small></span>
        {r !== null ? <span className="rate"><Icon name="star" />{r.toFixed(1)} <span className="muted">({car.tripCount} trips)</span></span> : <span className="badge teal">New</span>}
      </div>
    </a>
  );
}
