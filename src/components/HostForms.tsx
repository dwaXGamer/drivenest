"use client";

import { useFormAction } from "./useFormAction";
import { applyHost, saveHostSettings } from "@/actions/host";
import { PROVINCES } from "@/lib/zw";
import { RESPONSE_HOURS } from "@/lib/bookingflow";

type HostDefaults = { businessName?: string | null; province?: string | null; city?: string | null; bio?: string | null; payEcocash?: string | null; payBank?: string | null; responseHours?: number };

export function HostApplyForm({ d, hasId }: { d: HostDefaults; hasId: boolean }) {
  const [state, action, pending] = useFormAction(applyHost);
  const f = state.fields ?? {};
  const v = (k: keyof HostDefaults) => (f[k] ?? (d[k] as string | null | undefined) ?? "") as string;
  return (
    <form {...action}>
      {state.message && <p className="notice err" role="alert">{state.message}</p>}
      <div className="field"><label htmlFor="businessName">Company name (optional)</label><input id="businessName" name="businessName" defaultValue={v("businessName")} placeholder="Leave empty to host under your own name" /></div>
      <div className="grid2">
        <div className="field">
          <label htmlFor="province">Province</label>
          <select id="province" name="province" defaultValue={v("province")} required><option value="">Choose...</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</select>
        </div>
        <div className="field"><label htmlFor="city">Town or city</label><input id="city" name="city" defaultValue={v("city")} placeholder="e.g. Harare" required /></div>
      </div>
      <div className="field"><label htmlFor="bio">About you (optional)</label><textarea id="bio" name="bio" rows={3} defaultValue={v("bio")} placeholder="Who you are, how long you have been renting cars, what renters can expect" /></div>
      <div className="grid2">
        <div className="field"><label htmlFor="payEcocash">EcoCash or InnBucks (optional)</label><input id="payEcocash" name="payEcocash" defaultValue={v("payEcocash")} placeholder="Number and name" /><span className="hint">Shown to renters only after you accept.</span></div>
        <div className="field"><label htmlFor="payBank">Bank details (optional)</label><input id="payBank" name="payBank" defaultValue={v("payBank")} placeholder="Bank, account name, number, branch" /></div>
      </div>
      <div className="field">
        <label htmlFor="nationalId">National ID or passport{hasId ? " (already sent, add a new one to replace it)" : ""}</label>
        <input id="nationalId" name="nationalId" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required={!hasId} />
        <span className="hint">A clear photo or PDF. It is encrypted and only the DriveNest team can open it.</span>
      </div>
      <div className="field">
        <label htmlFor="businessDoc">Business registration (companies only, optional)</label>
        <input id="businessDoc" name="businessDoc" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" />
      </div>
      <label className="check field"><input type="checkbox" name="terms" required /> <span>I own these cars or may rent them out, they are roadworthy, licensed and insured, and I will follow the <a href="/rules" target="_blank">host rules</a>.</span></label>
      <button className="btn amber block lg" disabled={pending}>{pending ? "Sending..." : "Send my application"}</button>
    </form>
  );
}

export function HostSettingsForm({ d }: { d: HostDefaults }) {
  const [state, action, pending] = useFormAction(saveHostSettings);
  return (
    <form {...action}>
      {state.message && <p className={`notice ${state.ok ? "ok" : "err"}`} role="status">{state.message}</p>}
      <div className="field"><label htmlFor="businessName">Company name (optional)</label><input id="businessName" name="businessName" defaultValue={d.businessName ?? ""} /></div>
      <div className="field"><label htmlFor="bio">About you</label><textarea id="bio" name="bio" rows={4} defaultValue={d.bio ?? ""} /></div>
      <div className="grid2">
        <div className="field"><label htmlFor="payEcocash">EcoCash or InnBucks</label><input id="payEcocash" name="payEcocash" defaultValue={d.payEcocash ?? ""} /></div>
        <div className="field"><label htmlFor="payBank">Bank details</label><input id="payBank" name="payBank" defaultValue={d.payBank ?? ""} /></div>
      </div>
      <p className="hint">Payment details are sent to renters when you accept a booking.</p>
      <div className="field">
        <label htmlFor="responseHours">I answer requests within</label>
        <select id="responseHours" name="responseHours" defaultValue={String(d.responseHours ?? 24)}>{RESPONSE_HOURS.map((h) => <option key={h} value={h}>{h} hours</option>)}</select>
        <span className="hint">Requests you have not answered by then expire, so renters are not left waiting.</span>
      </div>
      <button className="btn" disabled={pending}>{pending ? "Saving..." : "Save"}</button>
    </form>
  );
}
