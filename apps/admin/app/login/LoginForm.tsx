"use client";

import type { ActionResult } from "@malalang/contracts/action-result";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { loginAction } from "./actions";

const initialState: ActionResult<{ redirectTo: string }> = {
  ok: false,
  error: { code: "IDLE", message: "" },
};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.ok) {
      router.replace(state.data.redirectTo);
      router.refresh();
    }
  }, [router, state]);

  return (
    <form action={formAction} className="login-form">
      <label htmlFor="email">Email address</label>
      <input id="email" name="email" type="email" autoComplete="username" required />
      <label htmlFor="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        minLength={8}
        required
      />
      {!state.ok && state.error.code !== "IDLE" && (
        <p className="form-error" role="alert">{state.error.message}</p>
      )}
      <button type="submit" disabled={pending}>
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
