"use client";

import { useFormAction } from "./useFormAction";
import { useState } from "react";
import { cancelBooking, leaveReview, recordPayment, recordPickup, recordReturn, respondToRequest } from "@/actions/bookings";
import { type FormState } from "@/lib/form";

function Msg({ s }: { s: FormState }) {
  return s.message ? <p className={`notice ${s.ok ? "ok" : "err"}`} role={s.ok ? "status" : "alert"}>{s.message}</p> : null;
}

const FUEL = [
  { v: 100, l: "Full" },
  { v: 75, l: "3/4" },
  { v: 50, l: "1/2" },
  { v: 25, l: "1/4" },
  { v: 0, l: "Empty" },
];

function FuelSelect({ id }: { id: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>Fuel level</label>
      <select id={id} name="fuel" required defaultValue=""><option value="" disabled>Choose...</option>{FUEL.map((f) => <option key={f.v} value={f.v}>{f.l}</option>)}</select>
    </div>
  );
}

export function RespondForm({ id }: { id: string }) {
  const [s, action, pending] = useFormAction(respondToRequest);
  const [declining, setDeclining] = useState(false);
  if (s.ok) return <Msg s={s} />;
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="id" value={id} />
      {declining ? (
        <>
          <div className="field"><label htmlFor="reason">Reason for the renter</label><textarea id="reason" name="reason" rows={2} required placeholder="e.g. the car is booked privately that week" /></div>
          <div className="row">
            <button className="btn danger" name="decision" value="decline" disabled={pending}>Decline request</button>
            <button type="button" className="btn ghost" onClick={() => setDeclining(false)}>Back</button>
          </div>
        </>
      ) : (
        <div className="row">
          <button className="btn teal" name="decision" value="accept" disabled={pending}>{pending ? "Saving..." : "Accept"}</button>
          <button type="button" className="btn ghost" onClick={() => setDeclining(true)}>Decline</button>
        </div>
      )}
    </form>
  );
}

export function PickupForm({ id, selfDrive, deposit }: { id: string; selfDrive: boolean; deposit: string | null }) {
  const [s, action, pending] = useFormAction(recordPickup);
  if (s.ok) return <Msg s={s} />;
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="id" value={id} />
      <div className="grid2">
        <div className="field"><label htmlFor="km">Odometer (km)</label><input id="km" name="km" inputMode="numeric" pattern="[0-9]*" required /></div>
        <FuelSelect id="fuel" />
      </div>
      {selfDrive && <label className="check field"><input type="checkbox" name="checked" required /> <span>I saw the renter&apos;s driver&apos;s licence and ID, and the name matches the booking.</span></label>}
      {deposit && <label className="check field"><input type="checkbox" name="deposit" /> <span>I received the {deposit} deposit.</span></label>}
      <button className="btn teal" disabled={pending}>{pending ? "Saving..." : "Hand over the car"}</button>
    </form>
  );
}

export function ReturnForm({ id, depositHeld, deposit }: { id: string; depositHeld: boolean; deposit: string }) {
  const [s, action, pending] = useFormAction(recordReturn);
  const [outcome, setOutcome] = useState("returned");
  if (s.ok) return <Msg s={s} />;
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="id" value={id} />
      <div className="grid2">
        <div className="field"><label htmlFor="rkm">Odometer (km)</label><input id="rkm" name="km" inputMode="numeric" pattern="[0-9]*" required /></div>
        <FuelSelect id="rfuel" />
      </div>
      <div className="field"><label htmlFor="rnote">Condition notes (optional)</label><textarea id="rnote" name="note" rows={2} placeholder="Clean, no new scratches" /></div>
      {depositHeld && (
        <fieldset>
          <legend>The {deposit} deposit</legend>
          <label className="check"><input type="radio" name="depositOutcome" value="returned" checked={outcome === "returned"} onChange={() => setOutcome("returned")} /> <span>Returned in full</span></label>
          <label className="check"><input type="radio" name="depositOutcome" value="part" checked={outcome === "part"} onChange={() => setOutcome("part")} /> <span>Keeping some or all of it</span></label>
          {outcome === "part" && (
            <div className="grid2 mt">
              <div className="field"><label htmlFor="kept">Amount kept</label><input id="kept" name="keptAmount" inputMode="decimal" required /></div>
              <div className="field"><label htmlFor="dnote">What it covers</label><input id="dnote" name="depositNote" required placeholder="e.g. 120 km over the limit" /></div>
            </div>
          )}
        </fieldset>
      )}
      <button className="btn teal" disabled={pending}>{pending ? "Saving..." : "Car is back"}</button>
    </form>
  );
}

export function PaymentForm({ id, asHost }: { id: string; asHost: boolean }) {
  const [s, action, pending] = useFormAction(recordPayment);
  if (s.ok) return <Msg s={s} />;
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="id" value={id} />
      <div className="grid2">
        <div className="field">
          <label htmlFor="method">Paid by</label>
          <select id="method" name="method" required defaultValue="ECOCASH"><option value="ECOCASH">EcoCash or InnBucks</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CASH">Cash</option><option value="OTHER">Other</option></select>
        </div>
        <div className="field"><label htmlFor="ref">Reference{asHost ? " (optional)" : ""}</label><input id="ref" name="ref" required={!asHost} placeholder="e.g. MP2611.1234.A56789" /></div>
      </div>
      <button className="btn" disabled={pending}>{pending ? "Saving..." : asHost ? "Mark as paid" : "I have paid"}</button>
    </form>
  );
}

export function CancelForm({ id, needReason, label = "Cancel booking" }: { id: string; needReason: boolean; label?: string }) {
  const [s, action, pending] = useFormAction(cancelBooking);
  const [open, setOpen] = useState(false);
  if (s.ok) return <Msg s={s} />;
  if (!open) return <button type="button" className="btn danger ghost sm" onClick={() => setOpen(true)}>{label}</button>;
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="id" value={id} />
      <div className="field"><label htmlFor="creason">Reason{needReason ? "" : " (optional)"}</label><textarea id="creason" name="reason" rows={2} required={needReason} /></div>
      <div className="row">
        <button className="btn danger" disabled={pending}>{pending ? "Cancelling..." : "Yes, cancel it"}</button>
        <button type="button" className="btn ghost" onClick={() => setOpen(false)}>Keep it</button>
      </div>
    </form>
  );
}

export function ReviewForm({ id, about }: { id: string; about: string }) {
  const [s, action, pending] = useFormAction(leaveReview);
  if (s.ok) return <Msg s={s} />;
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="id" value={id} />
      <fieldset>
        <legend>How was {about}?</legend>
        <div className="row">
          {[5, 4, 3, 2, 1].map((n) => <label key={n} className="check"><input type="radio" name="rating" value={n} required /> <span>{n} star{n === 1 ? "" : "s"}</span></label>)}
        </div>
      </fieldset>
      <div className="field"><label htmlFor="rbody">Your review</label><textarea id="rbody" name="body" rows={3} required minLength={10} /></div>
      <button className="btn" disabled={pending}>{pending ? "Posting..." : "Post review"}</button>
    </form>
  );
}
