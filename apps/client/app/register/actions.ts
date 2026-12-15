"use server";

import { failure, success, type ActionResult } from "@malalang/contracts/action-result";
import { registerSchema } from "@malalang/contracts/auth";
import { createClient } from "@malalang/supabase/server";

export type RegisterActionState = ActionResult<{ redirectTo: string; message: string }> | null;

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
    return failure(
      "VALIDATION_ERROR",
      "Check the information entered and try again.",
      parsed.error.issues.reduce<Record<string, string[]>>((errors, issue) => {
        const field = issue.path.join(".");
        (errors[field] ??= []).push(issue.message);
        return errors;
      }, {}),
    );
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: { data: { display_name: parsed.data.displayName } },
    });

    if (error) {
      return failure("REGISTRATION_FAILED", "We could not create your account. Check your details or try again.");
    }

    return success({
      redirectTo: "/login?registered=1",
      message: "Account created. If email confirmation is enabled, confirm your address before signing in.",
    });
  } catch {
    return failure("REGISTRATION_UNAVAILABLE", "Registration is temporarily unavailable.");
  }
}
