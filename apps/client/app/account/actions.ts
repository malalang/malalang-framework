"use server";

import { failure, success, type ActionResult } from "@malalang/contracts/action-result";
import { createClient } from "@malalang/supabase/server";

export type SignOutState = ActionResult<{ redirectTo: string }> | null;

export async function signOutAction(
  _previousState: SignOutState,
  _formData: FormData,
): Promise<SignOutState> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      return failure("SIGN_OUT_FAILED", "We could not sign you out. Please try again.");
    }

    return success({ redirectTo: "/" });
  } catch {
    return failure("SIGN_OUT_UNAVAILABLE", "Sign-out is temporarily unavailable.");
  }
}
