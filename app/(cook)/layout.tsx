import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";

export default async function CookLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  await requireUser();

  return <div className="min-h-dvh bg-canvas">{children}</div>;
}
