"use server";

import { failure, success, type ActionResult } from "@malalang/contracts/action-result";
import { registerSchema } from "@malalang/contracts/auth";
import { getServerEnv } from "@malalang/contracts/env";
import { createClient } from "@malalang/supabase/server";

export type RegisterActionState = ActionResult<{ redirectTo: string }> | null;

export async function registerAction(
  _previousState: RegisterActionState,
  formData: FormData,
): Promise<RegisterActionState> {
  const parsed = registerSchema.safeParse({
    displayName: formData.get("displayName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path.join(".");
      if (!fieldErrors[field]) {
        fieldErrors[field] = [];
      }
      fieldErrors[field].push(issue.message);
    }
    return failure(
      "VALIDATION_ERROR",
      "Check the information entered and try again.",
      fieldErrors,
    );
  }

  try {
    const env = getServerEnv();
    if (!env.NEXT_PUBLIC_APP_URL) {
      return failure("APP_URL_NOT_CONFIGURED", "The account confirmation URL is not configured.");
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { display_name: parsed.data.displayName },
        emailRedirectTo: new URL("/auth/callback", env.NEXT_PUBLIC_APP_URL).toString(),
      },
    });

    if (error) {
      return failure("REGISTRATION_FAILED", "We could not create your account. Check your details or try again.");
    }

    return success({ redirectTo: "/login?registered=1" });
  } catch {
    return failure("REGISTRATION_UNAVAILABLE", "Registration is temporarily unavailable.");
  }
}
