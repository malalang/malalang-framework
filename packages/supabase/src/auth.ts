import "server-only";

import type { User } from "@supabase/supabase-js";
import { createClient } from "./server";

export type AuthGuardResult =
  | { user: User; error: null }
  | { user: null; error: "unauthenticated" | "forbidden" };

export async function requireAdminUser(): Promise<AuthGuardResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return { user: null, error: "unauthenticated" };
  }

  // app_metadata is server-controlled; never trust user-editable user_metadata for roles.
  if (data.user.app_metadata.role !== "admin") {
    return { user: null, error: "forbidden" };
  }

  return { user: data.user, error: null };
}
