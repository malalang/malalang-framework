"use server";

import { failure, success, type ActionResult } from "@malalang/contracts/action-result";
import { loginSchema } from "@malalang/contracts/auth";
import { createClient } from "@malalang/supabase/server";
import { revalidatePath } from "next/cache";

export type AuthActionState = ActionResult<{ redirectTo: string }> | null;

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return failure(
      "VALIDATION_ERROR",
      "Enter a valid email address and password.",
      parsed.error.issues.reduce<Record<string, string[]>>((errors, issue) => {
        const field = issue.path.join(".");
        (errors[field] ??= []).push(issue.message);
        return errors;
      }, {}),
    );
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);

    if (error) {
      return failure("AUTHENTICATION_FAILED", "Email or password is incorrect.");
    }

    revalidatePath("/", "layout");
    return success({ redirectTo: "/account" });
  } catch {
    return failure("AUTHENTICATION_UNAVAILABLE", "Sign-in is temporarily unavailable.");
  }
}
