"use server";

import { failure, success, type ActionResult } from "@malalang/contracts/action-result";
import { createClient } from "@malalang/supabase/server";

export async function signOutAction(
  _previousState: ActionResult<null>,
  _formData: FormData,
): Promise<ActionResult<null>> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      return failure("SIGN_OUT_FAILED", "Unable to sign out. Please try again.");
    }

    return success(null);
  } catch {
    return failure("SIGN_OUT_UNAVAILABLE", "Sign-out is temporarily unavailable.");
  }
}
