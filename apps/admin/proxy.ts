import { createSupabaseProxyClient } from "@malalang/supabase/session";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { supabase, getResponse } = createSupabaseProxyClient(request);
  const pathname = request.nextUrl.pathname;
  const { data } = await supabase.auth.getUser();
  const response = getResponse();

  if (pathname === "/login" || pathname === "/access-denied") {
    return response;
  }

  let redirectPath: string | null = null;
  if (!data.user) {
    redirectPath = "/login";
  } else if (data.user.app_metadata.role !== "admin") {
    redirectPath = "/access-denied";
  }

  if (!redirectPath) {
    return response;
  }

  const redirectResponse = NextResponse.redirect(new URL(redirectPath, request.url));
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
