"use client";

import { useFormAction } from "./useFormAction";
import { changePassword, saveLicence, saveProfile, sendPhoneCode, verifyPhone } from "@/actions/account";
import { type FormState } from "@/lib/form";
import { PROVINCES } from "@/lib/zw";

function Msg({ s }: { s: FormState }) {
  return s.message ? <p className={`notice ${s.ok ? "ok" : "err"}`} role={s.ok ? "status" : "alert"}>{s.message}</p> : null;
}

type P = { name: string; phone: string; province: string | null; city: string | null; dateOfBirth: string; alertsPhone: boolean; alertsEmail: boolean };

export function ProfileForm({ p }: { p: P }) {
  const [s, action, pending] = useFormAction(saveProfile);
  return (
    <form {...action}>
      <Msg s={s} />
      <div className="grid2">
        <div className="field"><label htmlFor="name">Full name</label><input id="name" name="name" defaultValue={p.name} required /></div>
        <div className="field"><label htmlFor="phone">Phone (WhatsApp)</label><input id="phone" name="phone" type="tel" defaultValue={p.phone} required /></div>
      </div>
      <div className="grid3">
        <div className="field"><label htmlFor="dateOfBirth">Date of birth</label><input id="dateOfBirth" name="dateOfBirth" type="date" defaultValue={p.dateOfBirth} /><span className="hint">Needed for self drive. Hosts set a minimum age.</span></div>
        <div className="field"><label htmlFor="province">Province</label><select id="province" name="province" defaultValue={p.province ?? ""}><option value="">Choose...</option>{PROVINCES.map((x) => <option key={x}>{x}</option>)}</select></div>
        <div className="field"><label htmlFor="city">Town or city</label><input id="city" name="city" defaultValue={p.city ?? ""} /></div>
      </div>
      <div className="field"><label htmlFor="avatar">Profile photo (optional)</label><input id="avatar" name="avatar" type="file" accept="image/jpeg,image/png,image/webp" /></div>
      <fieldset>
        <legend>Alerts for bookings</legend>
        <label className="check"><input type="checkbox" name="alertsPhone" defaultChecked={p.alertsPhone} /> <span>SMS or WhatsApp</span></label>
        <label className="check"><input type="checkbox" name="alertsEmail" defaultChecked={p.alertsEmail} /> <span>Email</span></label>
      </fieldset>
      <button className="btn" disabled={pending}>{pending ? "Saving..." : "Save profile"}</button>
    </form>
  );
}

export function LicenceForm({ number, expiry, hasFile }: { number: string; expiry: string; hasFile: boolean }) {
  const [s, action, pending] = useFormAction(saveLicence, { resetOnOk: true });
  return (
    <form {...action}>
      <Msg s={s} />
      <div className="grid2">
        <div className="field"><label htmlFor="licenceNumber">Licence number</label><input id="licenceNumber" name="licenceNumber" defaultValue={number} required /></div>
        <div className="field"><label htmlFor="licenceExpiry">Expiry date</label><input id="licenceExpiry" name="licenceExpiry" type="date" defaultValue={expiry} required /></div>
      </div>
      <div className="field">
        <label htmlFor="licence-file">Photo of your licence{hasFile ? " (already sent, add a new one to replace it)" : ""}</label>
        <input id="licence-file" name="licence" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required={!hasFile} />
        <span className="hint">The front, sharp and readable. It is encrypted, and only the DriveNest team can open it. Hosts only see whether it was checked.</span>
      </div>
      <button className="btn" disabled={pending}>{pending ? "Sending..." : "Send for checking"}</button>
    </form>
  );
}

export function PhoneVerify({ phone }: { phone: string }) {
  const [sent, send, sending] = useFormAction(sendPhoneCode);
  const [s, verify, pending] = useFormAction(verifyPhone);
  if (s.ok) return <Msg s={s} />;
  const ticket = s.fields?.ticket ?? sent.fields?.ticket;
  return (
    <div>
      {!ticket ? (
        <form {...send}>
          <Msg s={sent} />
          <p className="small soft">Confirm {phone} so booking alerts and reset codes reach you.</p>
          <button className="btn ghost sm" disabled={sending}>{sending ? "Sending..." : "Send me a code"}</button>
        </form>
      ) : (
        <form {...verify}>
          <Msg s={s.message ? s : sent} />
          <input type="hidden" name="ticket" value={ticket} />
          <div className="row">
            <label htmlFor="pcode" className="sr-only">6 digit code</label>
            <input id="pcode" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="6 digit code" required />
            <button className="btn sm" disabled={pending}>{pending ? "Checking..." : "Verify"}</button>
          </div>
        </form>
      )}
    </div>
  );
}

export function PasswordForm() {
  const [s, action, pending] = useFormAction(changePassword);
  return (
    <form {...action}>
      <Msg s={s} />
      <div className="grid2">
        <div className="field"><label htmlFor="current">Current password</label><input id="current" name="current" type="password" autoComplete="current-password" required /></div>
        <div className="field"><label htmlFor="next">New password</label><input id="next" name="next" type="password" autoComplete="new-password" minLength={12} required /></div>
      </div>
      <button className="btn ghost" disabled={pending}>{pending ? "Saving..." : "Change password"}</button>
    </form>
  );
}
