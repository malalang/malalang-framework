"use server";

import { failure, type ActionResult } from "@malalang/contracts/action-result";
import { loginSchema } from "@malalang/contracts/auth";
import { createClient } from "@malalang/supabase/server";
import { redirect } from "next/navigation";

export async function loginAction(
  _previousState: ActionResult<never>,
  formData: FormData,
): Promise<ActionResult<never>> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    return failure("VALIDATION_ERROR", "Check your email and password.", fieldErrors);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    return failure("AUTH_FAILED", "Email or password is incorrect.");
  }

  redirect("/");
}
