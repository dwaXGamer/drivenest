"use client";

import { useActionState } from "react";
import { login, register, requestReset, resetPassword } from "@/actions/auth";
import { EMPTY } from "@/lib/form";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, EMPTY);
  return (
    <form action={action}>
      {state.message && <p className="notice err" role="alert">{state.message}</p>}
      <input type="hidden" name="next" value={next} />
      <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="username" defaultValue={state.fields?.email} required autoFocus /></div>
      <div className="field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" required /><a className="hint" href="/forgot">Forgot your password?</a></div>
      <button className="btn block lg" disabled={pending}>{pending ? "Signing in..." : "Sign in"}</button>
    </form>
  );
}

export function RegisterForm({ host, next }: { host: boolean; next: string }) {
  const [state, action, pending] = useActionState(register, EMPTY);
  const f = state.fields ?? {};
  return (
    <form action={action}>
      {state.message && <p className="notice err" role="alert">{state.message}</p>}
      <input type="hidden" name="next" value={next} />
      <div className="field"><label htmlFor="name">Full name</label><input id="name" name="name" autoComplete="name" defaultValue={f.name} required /><span className="hint">As it appears on your ID or licence.</span></div>
      <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" defaultValue={f.email} required /></div>
      <div className="field"><label htmlFor="phone">Phone (WhatsApp)</label><input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="077 123 4567" defaultValue={f.phone} required /></div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required />
        <span className="hint">At least 12 characters. A short sentence is easy to remember.</span>
      </div>
      <label className="choice field">
        <input type="checkbox" name="host" defaultChecked={f.host !== undefined ? f.host === "on" : host} />
        <span><strong>I also want to list a car</strong><small>Next you will send your ID so we can approve you as a host. You can also do this later.</small></span>
      </label>
      <label className="check field"><input type="checkbox" name="terms" required /> <span>I agree to the <a href="/rules" target="_blank">community rules</a>: honest listings, real details, and treating cars and people with care.</span></label>
      <button className="btn block lg" disabled={pending}>{pending ? "Creating account..." : "Create account"}</button>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestReset, EMPTY);
  return (
    <form action={action}>
      {state.message && <p className="notice err" role="alert">{state.message}</p>}
      <div className="field"><label htmlFor="who">Email or phone number</label><input id="who" name="who" autoComplete="username" defaultValue={state.fields?.who} required autoFocus /></div>
      <button className="btn block lg" disabled={pending}>{pending ? "Sending..." : "Send me a code"}</button>
    </form>
  );
}

export function ResetForm({ ticket }: { ticket: string }) {
  const [state, action, pending] = useActionState(resetPassword, EMPTY);
  return (
    <form action={action}>
      {state.message && <p className="notice err" role="alert">{state.message}</p>}
      <input type="hidden" name="t" value={ticket} />
      <div className="field"><label htmlFor="code">6 digit code</label><input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus /></div>
      <div className="field"><label htmlFor="password">New password</label><input id="password" name="password" type="password" autoComplete="new-password" minLength={12} required /><span className="hint">At least 12 characters.</span></div>
      <button className="btn block lg" disabled={pending}>{pending ? "Saving..." : "Set new password"}</button>
    </form>
  );
}
