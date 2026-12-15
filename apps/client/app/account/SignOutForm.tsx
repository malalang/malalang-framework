"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signOutAction, type SignOutState } from "./actions";

const initialState: SignOutState = null;

export function SignOutForm() {
  const [state, action, pending] = useActionState(signOutAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) router.push(state.data.redirectTo);
  }, [router, state]);

  return (
    <form action={action}>
      {state && !state.ok ? <p className="form-error" role="alert">{state.error.message}</p> : null}
      <button type="submit" disabled={pending}>
        {pending ? "Signing out…" : "Sign out"}
      </button>
    </form>
  );
}
