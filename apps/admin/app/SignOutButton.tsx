"use client";

import type { ActionResult } from "@malalang/contracts/action-result";
import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signOutAction } from "./actions";

const initialState: ActionResult<null> = {
  ok: false,
  error: { code: "IDLE", message: "" },
};

export function SignOutButton() {
  const [state, formAction, pending] = useActionState(signOutAction, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.ok) {
      router.replace("/login");
      router.refresh();
    }
  }, [router, state]);

  return (
    <form action={formAction}>
      <button className="sign-out" type="submit" disabled={pending}>
        {pending ? "Signing out..." : "Sign out"}
      </button>
      {!state.ok && state.error.code !== "IDLE" && (
        <span className="form-error" role="alert">{state.error.message}</span>
      )}
    </form>
  );
}
