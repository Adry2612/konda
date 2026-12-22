import { describe, expect, it } from "vitest";
import {
  isPublicPath,
  loginRedirectPath,
  resolveRoute,
} from "@/lib/supabase/routing";

const user = { id: "11111111-1111-1111-1111-111111111111" };

describe("resolución de rutas", () => {
  it("considera públicas solo las rutas de acceso y auth", () => {
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/auth/callback")).toBe(true);
    expect(isPublicPath("/auth/return")).toBe(true);
    expect(isPublicPath("/pantry")).toBe(false);
    expect(isPublicPath("/login-actualizado")).toBe(false);
  });

  it("codifica la ruta solicitada al redirigir al acceso", () => {
    expect(loginRedirectPath("/recipes/abc", "?tab=steps")).toBe(
      "/login?next=%2Frecipes%2Fabc%3Ftab%3Dsteps",
    );
  });

  it("deja pasar a una persona anónima por el acceso", () => {
    expect(resolveRoute(null, "/login")).toEqual({ type: "next" });
  });

  it("redirige a una persona anónima desde una ruta privada", () => {
    expect(resolveRoute(null, "/pantry", "?q=sal")).toEqual({
      type: "redirect",
      location: "/login?next=%2Fpantry%3Fq%3Dsal",
    });
  });

  it("deja pasar a una persona autenticada por una ruta privada", () => {
    expect(resolveRoute(user, "/recipes/abc/cook")).toEqual({ type: "next" });
  });

  it("expulsa del acceso a quien ya tiene sesión", () => {
    expect(resolveRoute(user, "/login")).toEqual({
      type: "redirect",
      location: "/",
    });
  });
});
