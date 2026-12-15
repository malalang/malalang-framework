import { createServerClient } from "@supabase/ssr";
import { getServerEnv } from "@malalang/contracts/env";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import type { Database } from "./supabaseType";

export function createSupabaseProxyClient(request: NextRequest) {
  let response = NextResponse.next({ request });
  const env = getServerEnv();

  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // Read the response after auth.getUser(); token refresh may replace it in setAll.
  return { supabase, getResponse: () => response };
}
