"use client";

import { useFormAction } from "./useFormAction";
import { broadcast, decideHost, decideLicence } from "@/actions/admin";
import { type FormState } from "@/lib/form";

function Msg({ s }: { s: FormState }) {
  return s.message ? <p className={`notice ${s.ok ? "ok" : "err"} small`} role="status">{s.message}</p> : null;
}

export function HostDecision({ userId, status }: { userId: string; status: string }) {
  const [s, action, pending] = useFormAction(decideHost);
  if (s.ok) return <Msg s={s} />;
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="userId" value={userId} />
      <div className="field"><label htmlFor={`n-${userId}`}>Note to the member</label><input id={`n-${userId}`} name="note" placeholder="Required when rejecting or suspending" /></div>
      <div className="row">
        {(status === "PENDING" || status === "REJECTED") && <button className="btn teal sm" name="decision" value="approve" disabled={pending}>Approve</button>}
        {status === "PENDING" && <button className="btn danger ghost sm" name="decision" value="reject" disabled={pending}>Ask for changes</button>}
        {status === "ACTIVE" && <button className="btn danger ghost sm" name="decision" value="suspend" disabled={pending}>Suspend hosting</button>}
        {status === "SUSPENDED" && <button className="btn sm" name="decision" value="restore" disabled={pending}>Restore hosting</button>}
      </div>
    </form>
  );
}

export function LicenceDecision({ userId }: { userId: string }) {
  const [s, action, pending] = useFormAction(decideLicence);
  if (s.ok) return <Msg s={s} />;
  return (
    <form {...action}>
      <Msg s={s} />
      <input type="hidden" name="userId" value={userId} />
      <div className="field"><label htmlFor={`l-${userId}`}>Note if rejecting</label><input id={`l-${userId}`} name="note" placeholder="e.g. photo is blurred" /></div>
      <div className="row">
        <button className="btn teal sm" name="decision" value="verify" disabled={pending}>Licence is valid</button>
        <button className="btn danger ghost sm" name="decision" value="reject" disabled={pending}>Ask again</button>
      </div>
    </form>
  );
}

export function BroadcastForm() {
  const [s, action, pending] = useFormAction(broadcast, { resetOnOk: true });
  return (
    <form {...action}>
      <Msg s={s} />
      <div className="field"><label htmlFor="to">Send to</label><select id="to" name="to"><option value="all">All members</option><option value="hosts">Approved hosts only</option></select></div>
      <div className="field"><label htmlFor="title">Title</label><input id="title" name="title" maxLength={160} required /></div>
      <div className="field"><label htmlFor="body">Message</label><textarea id="body" name="body" maxLength={500} rows={3} required /></div>
      <div className="field"><label htmlFor="href">Link inside DriveNest (optional)</label><input id="href" name="href" placeholder="/cars" /></div>
      <button className="btn" disabled={pending}>{pending ? "Sending..." : "Send notification"}</button>
    </form>
  );
}
