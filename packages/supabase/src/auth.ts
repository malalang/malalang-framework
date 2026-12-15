import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "./supabaseType";
import { createClient } from "./server";

export type AuthGuardResult =
  | { user: User; supabase: SupabaseClient<Database>; error: null }
  | { user: null; supabase: null; error: "unauthenticated" | "forbidden" };

export async function requireAuthenticatedUser(): Promise<AuthGuardResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return { user: null, supabase: null, error: "unauthenticated" };
  }

  return { user: data.user, supabase, error: null };
}

export async function requireAdminUser(): Promise<AuthGuardResult> {
  const result = await requireAuthenticatedUser();

  if (result.error || !result.user) {
    return result;
  }

  // app_metadata is server-controlled; never trust user-editable user_metadata for roles.
  if (result.user.app_metadata.role !== "admin") {
    return { user: null, supabase: null, error: "forbidden" };
  }

  return result;
}
