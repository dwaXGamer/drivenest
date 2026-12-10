"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { EMPTY, type FormState } from "@/lib/form";

/**
 * Like useActionState, but the form keeps what the person typed when the server says no.
 * (React clears a form after every `action={...}` submit, even a failed one.)
 * The clicked button's name and value are sent, so one form can have several buttons.
 * Pass resetOnOk to clear the form after a success, e.g. for file uploads.
 */
export function useFormAction(fn: (prev: FormState, form: FormData) => Promise<FormState>, opts: { resetOnOk?: boolean } = {}) {
  const [state, dispatch, pending] = useActionState(fn, EMPTY);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (opts.resetOnOk && state.ok) ref.current?.reset();
  }, [state, opts.resetOnOk]);
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
    const data = new FormData(e.currentTarget, submitter);
    startTransition(() => dispatch(data));
  };
  return [state, { ref, onSubmit }, pending] as const;
}
