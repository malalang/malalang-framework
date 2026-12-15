import "server-only";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getServerEnv, getSupabaseSecretKey } from "@malalang/contracts/env";
import type { Database } from "./supabaseType";

/**
 * Creates an elevated Supabase client for trusted server-side operations only.
 * Never import this module into a Client Component or expose its key to a browser.
 * Prefer the cookie-backed server client for normal user-scoped requests.
 */
export function createAdminClient() {
  const env = getServerEnv();
  const secretKey = getSupabaseSecretKey();

  return createSupabaseClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    secretKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    },
  );
}
