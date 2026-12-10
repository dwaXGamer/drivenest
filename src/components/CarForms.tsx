"use client";

import { useFormAction } from "./useFormAction";
import { useState } from "react";
import type { Car } from "@prisma/client";
import { addBlock, addCarDocument, addPhotos, saveCar, setCarStatus } from "@/actions/cars";
import { type FormState } from "@/lib/form";
import { BODY_TYPES, FEATURES, FUELS, TRANSMISSIONS } from "@/lib/cars";
import { CURRENCIES, centsToInput } from "@/lib/money";
import { PROVINCES } from "@/lib/zw";

function Msg({ s }: { s: FormState }) {
  return s.message ? <p className={`notice ${s.ok ? "ok" : "err"}`} role={s.ok ? "status" : "alert"}>{s.message}</p> : null;
}

const money = (c: number | null | undefined) => (c === null || c === undefined ? "" : centsToInput(c));

export function CarForm({ car, defaults }: { car?: Car; defaults: { province?: string | null; city?: string | null } }) {
  const [s, action, pending] = useFormAction(saveCar);
  const f = s.fields ?? {};
  const v = (k: string, d: string | number | null | undefined) => f[k] ?? (d === null || d === undefined ? "" : String(d));
  const [driver, setDriver] = useState(v("driverPrice", money(car?.driverDayCents)) !== "");
  const [km, setKm] = useState(v("kmPerDay", car?.kmPerDay) !== "");
  const feats = new Set(car?.features ?? []);

  return (
    <form {...action}>
      <Msg s={s} />
      {car && <input type="hidden" name="id" value={car.id} />}
      <h3>The vehicle</h3>
      <div className="grid3">
        <div className="field"><label htmlFor="make">Make</label><input id="make" name="make" defaultValue={v("make", car?.make)} placeholder="Toyota" required /></div>
        <div className="field"><label htmlFor="model">Model</label><input id="model" name="model" defaultValue={v("model", car?.model)} placeholder="Hilux 2.4 GD-6" required /></div>
        <div className="field"><label htmlFor="year">Year</label><input id="year" name="year" inputMode="numeric" defaultValue={v("year", car?.year)} required /></div>
      </div>
      <div className="grid3">
        <div className="field"><label htmlFor="bodyType">Type</label><select id="bodyType" name="bodyType" defaultValue={v("bodyType", car?.bodyType)} required><option value="">Choose...</option>{BODY_TYPES.map((b) => <option key={b.code} value={b.code}>{b.label}</option>)}</select></div>
        <div className="field"><label htmlFor="transmission">Gearbox</label><select id="transmission" name="transmission" defaultValue={v("transmission", car?.transmission)} required><option value="">Choose...</option>{TRANSMISSIONS.map((b) => <option key={b.code} value={b.code}>{b.label}</option>)}</select></div>
        <div className="field"><label htmlFor="fuel">Fuel</label><select id="fuel" name="fuel" defaultValue={v("fuel", car?.fuel)} required><option value="">Choose...</option>{FUELS.map((b) => <option key={b.code} value={b.code}>{b.label}</option>)}</select></div>
      </div>
      <div className="grid3">
        <div className="field"><label htmlFor="seats">Seats</label><input id="seats" name="seats" inputMode="numeric" defaultValue={v("seats", car?.seats ?? 5)} required /></div>
        <div className="field"><label htmlFor="colour">Colour (optional)</label><input id="colour" name="colour" defaultValue={v("colour", car?.colour)} /></div>
        <div className="field"><label htmlFor="plate">Number plate (optional)</label><input id="plate" name="plate" defaultValue={v("plate", car?.plate)} placeholder="AEZ 1234" /><span className="hint">Shown to renters only once you accept.</span></div>
      </div>
      <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" rows={5} defaultValue={v("description", car?.description)} placeholder="Condition, service history, what it is good for (town, gravel roads, long trips), anything renters should know." required /></div>
      <fieldset>
        <legend>Features</legend>
        <div className="checks">{FEATURES.map((x) => <label key={x.key} className="check"><input type="checkbox" name="features" value={x.key} defaultChecked={feats.has(x.key)} /> <span>{x.label}</span></label>)}</div>
      </fieldset>

      <h3>Where renters collect it</h3>
      <div className="grid3">
        <div className="field"><label htmlFor="province">Province</label><select id="province" name="province" defaultValue={v("province", car?.province ?? defaults.province)} required><option value="">Choose...</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select></div>
        <div className="field"><label htmlFor="city">Town or city</label><input id="city" name="city" defaultValue={v("city", car?.city ?? defaults.city)} required /></div>
        <div className="field"><label htmlFor="pickupArea">Suburb or landmark</label><input id="pickupArea" name="pickupArea" defaultValue={v("pickupArea", car?.pickupArea)} placeholder="Avondale, or RGM Airport" required /></div>
      </div>

      <h3>Price and rules</h3>
      <div className="grid3">
        <div className="field"><label htmlFor="currency">Currency</label><select id="currency" name="currency" defaultValue={v("currency", car?.currency ?? "USD")}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}</select></div>
        <div className="field"><label htmlFor="dayPrice">Price per day</label><input id="dayPrice" name="dayPrice" inputMode="decimal" defaultValue={v("dayPrice", money(car?.dayCents))} placeholder="45" required /></div>
        <div className="field"><label htmlFor="weekDiscountPct">Discount for 7+ days (%)</label><input id="weekDiscountPct" name="weekDiscountPct" inputMode="numeric" defaultValue={v("weekDiscountPct", car?.weekDiscountPct ?? 0)} /></div>
      </div>
      <div className="grid3">
        <div className="field"><label htmlFor="deposit">Refundable deposit</label><input id="deposit" name="deposit" inputMode="decimal" defaultValue={v("deposit", car ? money(car.depositCents) : "")} placeholder="Leave empty for none" /></div>
        <div className="field"><label htmlFor="minDays">Shortest trip (days)</label><input id="minDays" name="minDays" inputMode="numeric" defaultValue={v("minDays", car?.minDays ?? 1)} /></div>
        <div className="field"><label htmlFor="maxDays">Longest trip (days)</label><input id="maxDays" name="maxDays" inputMode="numeric" defaultValue={v("maxDays", car?.maxDays ?? 30)} /></div>
      </div>
      <label className="check field"><input type="checkbox" checked={km} onChange={(e) => setKm(e.target.checked)} /> <span>Limit the km per day</span></label>
      {km && (
        <div className="grid2">
          <div className="field"><label htmlFor="kmPerDay">Free km per day</label><input id="kmPerDay" name="kmPerDay" inputMode="numeric" defaultValue={v("kmPerDay", car?.kmPerDay ?? 250)} /></div>
          <div className="field"><label htmlFor="extraKmPrice">Price per extra km</label><input id="extraKmPrice" name="extraKmPrice" inputMode="decimal" defaultValue={v("extraKmPrice", money(car?.extraKmCents))} placeholder="0.30" /></div>
        </div>
      )}
      <label className="check field"><input type="checkbox" checked={driver} onChange={(e) => setDriver(e.target.checked)} /> <span>I can provide a driver</span></label>
      {driver && (
        <div className="grid2">
          <div className="field"><label htmlFor="driverPrice">Driver price per day</label><input id="driverPrice" name="driverPrice" inputMode="decimal" defaultValue={v("driverPrice", money(car?.driverDayCents))} required /></div>
          <label className="check field"><input type="checkbox" name="driverOnly" defaultChecked={f.driverOnly ? f.driverOnly === "on" : car?.driverOnly} /> <span>Only with my driver (no self drive)</span></label>
        </div>
      )}
      <div className="grid2">
        <div className="field"><label htmlFor="deliveryPrice">Delivery fee (optional)</label><input id="deliveryPrice" name="deliveryPrice" inputMode="decimal" defaultValue={v("deliveryPrice", money(car?.deliveryCents))} placeholder="Leave empty if you do not deliver" /></div>
        <div className="field"><label htmlFor="minAge">Youngest self drive age</label><input id="minAge" name="minAge" inputMode="numeric" defaultValue={v("minAge", car?.minAge ?? 23)} /></div>
      </div>
      <label className="check field"><input type="checkbox" name="crossBorder" defaultChecked={f.crossBorder ? f.crossBorder === "on" : car?.crossBorder} /> <span>Renters may drive outside Zimbabwe (you provide the cross border papers)</span></label>
      <button className="btn amber lg" disabled={pending}>{pending ? "Saving..." : car ? "Save changes" : "Save and add photos"}</button>
    </form>
  );
}

export function PhotoUpload({ carId }: { carId: string }) {
  const [s, action, pending] = useFormAction(addPhotos, { resetOnOk: true });
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="carId" value={carId} />
      <div className="field"><label htmlFor="photo-files">Add photos</label><input id="photo-files" name="photos" type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple required /><span className="hint">Outside in daylight: front, side, back, dashboard, seats and boot. Up to 8 MB each.</span></div>
      <button className="btn" disabled={pending}>{pending ? "Uploading..." : "Upload"}</button>
    </form>
  );
}

export function DocUpload({ carId }: { carId: string }) {
  const [s, action, pending] = useFormAction(addCarDocument, { resetOnOk: true });
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="carId" value={carId} />
      <div className="grid2">
        <div className="field"><label htmlFor="kind">Document</label><select id="kind" name="kind"><option value="VEHICLE_REGISTRATION">Registration book</option><option value="INSURANCE">Insurance certificate</option></select></div>
        <div className="field"><label htmlFor="file">File</label><input id="file" name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required /></div>
      </div>
      <button className="btn ghost" disabled={pending}>{pending ? "Uploading..." : "Upload document"}</button>
    </form>
  );
}

export function StatusForm({ carId, to, label, className = "btn" }: { carId: string; to: "LISTED" | "PAUSED"; label: string; className?: string }) {
  const [s, action, pending] = useFormAction(setCarStatus);
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="carId" value={carId} />
      <input type="hidden" name="to" value={to} />
      <button className={className} disabled={pending}>{pending ? "Saving..." : label}</button>
    </form>
  );
}

export function BlockForm({ carId, today }: { carId: string; today: string }) {
  const [s, action, pending] = useFormAction(addBlock, { resetOnOk: true });
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="carId" value={carId} />
      <div className="grid3">
        <div className="field"><label htmlFor="bstart">From</label><input id="bstart" name="start" type="date" min={today} required /></div>
        <div className="field"><label htmlFor="bend">Until (first free day)</label><input id="bend" name="end" type="date" min={today} required /></div>
        <div className="field"><label htmlFor="bnote">Note (only you see it)</label><input id="bnote" name="note" placeholder="Service" /></div>
      </div>
      <button className="btn ghost" disabled={pending}>{pending ? "Saving..." : "Close these dates"}</button>
    </form>
  );
}
