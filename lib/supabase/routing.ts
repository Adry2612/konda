import type { User } from "@supabase/supabase-js";

const PUBLIC_PATHS = ["/login", "/auth"];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
}

export function loginRedirectPath(pathname: string, search: string): string {
  const next = `${pathname}${search}`;
  return `/login?next=${encodeURIComponent(next)}`;
}

export type RouteDecision =
  | { type: "next" }
  | { type: "redirect"; location: string };

/**
 * Decide si una petición continúa o se redirige, según la sesión y la ruta.
 * Se mantiene puro para poder probarlo sin cookies ni red.
 */
export function resolveRoute(
  user: Pick<User, "id"> | null,
  pathname: string,
  search = "",
): RouteDecision {
  const isPublic = isPublicPath(pathname);

  if (!user) {
    return isPublic
      ? { type: "next" }
      : { type: "redirect", location: loginRedirectPath(pathname, search) };
  }

  if (pathname === "/login") {
    return { type: "redirect", location: "/" };
  }

  return { type: "next" };
}
