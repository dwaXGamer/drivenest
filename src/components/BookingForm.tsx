"use client";

import { useFormAction } from "./useFormAction";
import { useMemo, useState } from "react";
import { requestBooking } from "@/actions/bookings";
import { quote, tripProblem, WEEK_DAYS, type PriceRules } from "@/lib/pricing";
import { formatMoney } from "@/lib/money";
import { addDays } from "@/lib/dates";

type Props = {
  carId: string;
  rules: PriceRules & { crossBorder: boolean };
  today: string;
  start: string;
  end: string;
  driver: boolean;
  blocker: React.ReactNode | null;
  selfDriveWarning: string | null;
};

export function BookingForm({ carId, rules, today, start: s0, end: e0, driver: d0, blocker, selfDriveWarning }: Props) {
  const [state, action, pending] = useFormAction(requestBooking);
  const f = state.fields ?? {};
  const [start, setStart] = useState(f.start ?? s0);
  const [end, setEnd] = useState(f.end ?? e0);
  const offersDriver = rules.driverDayCents !== null;
  const [withDriver, setWithDriver] = useState(rules.driverOnly || (f.withDriver !== undefined ? f.withDriver === "on" : d0 && offersDriver));
  const [delivery, setDelivery] = useState(f.delivery === "on");
  const [cross, setCross] = useState(f.crossBorder === "on");

  const days = start && end ? Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000) : 0;
  const problem = start && end ? tripProblem(rules, start, end, today, { withDriver, delivery }) : "Choose your dates.";
  const q = useMemo(() => (days > 0 ? quote(rules, days, { withDriver, delivery }) : null), [rules, days, withDriver, delivery]);
  const m = (c: number) => formatMoney(c, rules.currency);

  return (
    <form {...action} className="pad">
      {state.message && <p className="notice err" role="alert">{state.message}</p>}
      <input type="hidden" name="carId" value={carId} />
      <div className="grid2">
        <div className="field"><label htmlFor="b-start">Pick up</label><input id="b-start" name="start" type="date" min={today} value={start} onChange={(e) => { setStart(e.target.value); if (end && e.target.value >= end) setEnd(addDays(e.target.value, Math.max(1, rules.minDays))); }} required /></div>
        <div className="field"><label htmlFor="b-end">Return</label><input id="b-end" name="end" type="date" min={start ? addDays(start, 1) : today} value={end} onChange={(e) => setEnd(e.target.value)} required /></div>
      </div>
      {offersDriver && (
        <label className="check field">
          <input type="checkbox" name="withDriver" checked={withDriver} disabled={rules.driverOnly} onChange={(e) => setWithDriver(e.target.checked)} />
          <span>With the host&apos;s driver (+{m(rules.driverDayCents!)} a day){rules.driverOnly ? ". This car is only rented with a driver." : ""}</span>
        </label>
      )}
      {rules.driverOnly && <input type="hidden" name="withDriver" value="on" />}
      {rules.deliveryCents !== null && (
        <label className="check field"><input type="checkbox" name="delivery" checked={delivery} onChange={(e) => setDelivery(e.target.checked)} /> <span>Deliver it to me (+{m(rules.deliveryCents)})</span></label>
      )}
      {delivery && <div className="field"><label htmlFor="b-addr">Delivery address</label><input id="b-addr" name="deliveryAddress" defaultValue={f.deliveryAddress} placeholder="House number, street, suburb" required /></div>}
      {rules.crossBorder && (
        <label className="check field"><input type="checkbox" name="crossBorder" checked={cross} onChange={(e) => setCross(e.target.checked)} /> <span>I will drive outside Zimbabwe</span></label>
      )}
      {cross && <div className="field"><label htmlFor="b-dest">Which country?</label><input id="b-dest" name="destination" defaultValue={f.destination} placeholder="e.g. South Africa via Beitbridge" required /></div>}
      <div className="field"><label htmlFor="b-note">Message to the host (optional)</label><textarea id="b-note" name="note" rows={2} defaultValue={f.note} placeholder="What the trip is for, pick up time, questions" /></div>

      {q && !problem && (
        <div className="quote" aria-live="polite">
          <div><span>{m(rules.dayCents)} x {days} day{days === 1 ? "" : "s"}</span><span>{m(q.subtotalCents)}</span></div>
          {q.discountCents > 0 && <div className="minus"><span>Weekly discount ({rules.weekDiscountPct}%)</span><span>-{m(q.discountCents)}</span></div>}
          {q.driverCents > 0 && <div><span>Driver</span><span>{m(q.driverCents)}</span></div>}
          {q.deliveryCents > 0 && <div><span>Delivery</span><span>{m(q.deliveryCents)}</span></div>}
          <div className="total"><span>Total</span><span>{m(q.totalCents)}</span></div>
          {q.depositCents > 0 && <div className="small muted"><span>Refundable deposit at pick up</span><span>{m(q.depositCents)}</span></div>}
          {rules.weekDiscountPct > 0 && days < WEEK_DAYS && <p className="tiny muted mb0">Book {WEEK_DAYS} days or more to save {rules.weekDiscountPct}%.</p>}
        </div>
      )}
      {problem && start && end && <p className="notice warn small">{problem}</p>}
      {!withDriver && selfDriveWarning && <p className="notice info small">{selfDriveWarning}</p>}

      {blocker ?? (
        <>
          <label className="check field"><input type="checkbox" name="agree" required /> <span className="small">I have read the host&apos;s rules below. I will pay the host directly and bring my licence and ID to pick up.</span></label>
          <button className="btn amber block lg" disabled={pending || !!problem}>{pending ? "Sending..." : "Request to book"}</button>
          <p className="tiny muted center mb0">You will not pay anything until the host accepts.</p>
        </>
      )}
    </form>
  );
}
