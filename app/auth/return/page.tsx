import { safeAuthNextPath } from "@/lib/auth/tab-return";
import { AuthReturnClient } from "./auth-return-client";

export default async function AuthReturnPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-6">
      <AuthReturnClient next={safeAuthNextPath(next)} />
    </main>
  );
}
