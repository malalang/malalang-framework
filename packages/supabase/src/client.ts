"use client";

import { getPublicSupabaseEnv } from "@malalang/contracts/public-env";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./supabaseType";

export function createClient() {
  const env = getPublicSupabaseEnv();

  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}
