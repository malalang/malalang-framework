"use server";

import { failure, success, type ActionResult } from "@malalang/contracts/action-result";
import { loginSchema } from "@malalang/contracts/auth";
import { createClient } from "@malalang/supabase/server";

export async function loginAction(
  _previousState: ActionResult<{ redirectTo: string }>,
  formData: FormData,
): Promise<ActionResult<{ redirectTo: string }>> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0] ?? "form");
      if (!fieldErrors[field]) {
        fieldErrors[field] = [];
      }
      fieldErrors[field].push(issue.message);
    }
    return failure("VALIDATION_ERROR", "Check your email and password.", fieldErrors);
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error) {
      return failure("AUTH_FAILED", "Email or password is incorrect.");
    }

    return success({ redirectTo: "/" });
  } catch {
    return failure("AUTH_UNAVAILABLE", "Sign-in is temporarily unavailable.");
  }
}
