"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { registerAction, type RegisterActionState } from "./actions";

const initialState: RegisterActionState = null;

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) router.push(state.data.redirectTo);
  }, [router, state]);

  return (
    <form action={action} className="auth-form">
      <label htmlFor="displayName">Full name</label>
      <input id="displayName" name="displayName" autoComplete="name" maxLength={80} required />

      <label htmlFor="email">Email address</label>
      <input id="email" name="email" type="email" autoComplete="email" required />

      <label htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />

      <label htmlFor="confirmPassword">Confirm password</label>
      <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" minLength={8} required />

      {state && !state.ok ? <p className="form-error" role="alert">{state.error.message}</p> : null}

      <button type="submit" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
