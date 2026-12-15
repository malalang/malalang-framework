"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { loginAction, type AuthActionState } from "./actions";

const initialState: AuthActionState = null;

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) router.push(state.data.redirectTo);
  }, [router, state]);

  return (
    <form action={action} className="auth-form">
      <label htmlFor="email">Email address</label>
      <input id="email" name="email" type="email" autoComplete="email" required />

      <label htmlFor="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        minLength={8}
        required
      />

      {state && !state.ok ? <p className="form-error" role="alert">{state.error.message}</p> : null}

      <button type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
