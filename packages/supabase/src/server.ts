import "server-only";

import { createServerClient } from "@supabase/ssr";
import { getServerEnv } from "@malalang/contracts/env";
import { cookies } from "next/headers";
import type { Database } from "./supabaseType";

export async function createClient() {
  const env = getServerEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Server Components cannot write cookies; the app proxy refreshes sessions.
          }
        },
      },
    },
  );
}
