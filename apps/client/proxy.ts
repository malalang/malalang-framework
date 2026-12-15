import { createSupabaseProxyClient } from "@malalang/supabase/session";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { supabase, getResponse } = createSupabaseProxyClient(request);
  await supabase.auth.getUser();
  return getResponse();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
