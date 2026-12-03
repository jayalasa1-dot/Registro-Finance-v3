import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAnonKey, supabaseUrl } from "@/lib/supabase/env";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthError = searchParams.get("error_description") || searchParams.get("error");
  const rawNext = searchParams.get("next") ?? "/";
  const safeNext = rawNext.startsWith("/") ? rawNext : "/";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const isLocalEnv = process.env.NODE_ENV === "development";
  const baseUrl = !isLocalEnv && forwardedHost ? `${forwardedProto}://${forwardedHost}` : origin;

  let reason = oauthError || "";

  if (code) {
    const redirectResponse = NextResponse.redirect(`${baseUrl}${safeNext}`);
    const supabase = createServerClient(supabaseUrl(), supabaseAnonKey(), {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value, options }) => {
            redirectResponse.cookies.set(name, value, options);
          });
        },
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return redirectResponse;
    }
    reason = error.message;
    console.error("OAuth callback error:", error.message);
  } else if (!reason) {
    reason = "sin código OAuth";
  }

  const failUrl = new URL(`${baseUrl}/login`);
  failUrl.searchParams.set("error", "auth");
  if (reason) failUrl.searchParams.set("reason", reason);
  return NextResponse.redirect(failUrl);
}
