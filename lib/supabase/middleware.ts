import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { resolveRoute } from "@/lib/supabase/routing";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient(url, anonKey, {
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
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const decision = resolveRoute(
    user,
    request.nextUrl.pathname,
    request.nextUrl.search,
  );

  if (decision.type === "redirect") {
    const redirectUrl = request.nextUrl.clone();
    const [pathname, query] = decision.location.split("?");

    redirectUrl.pathname = pathname;
    redirectUrl.search = query ? `?${query}` : "";

    return NextResponse.redirect(redirectUrl);
  }

  return response;
}
