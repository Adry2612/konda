"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const subscribeToNothing = () => () => undefined;
const clientSnapshot = () => true;
const serverSnapshot = () => false;

type Status = "idle" | "sending" | "sent";

type AuthErrorLike = {
  status?: number;
  code?: string;
  message: string;
};

export function LoginForm({
  nextPath,
  initialError,
}: {
  nextPath: string;
  initialError: string | null;
}) {
  const t = useTranslations("auth");
  const router = useRouter();
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    clientSnapshot,
    serverSnapshot,
  );
  const [status, setStatus] = useState<Status>("idle");
  const [guestPending, setGuestPending] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const emailRef = useRef<HTMLInputElement>(null);

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";

  function mapError(authError: AuthErrorLike): string {
    if (
      authError.status === 429 ||
      authError.code?.includes("rate_limit") ||
      authError.code === "over_email_send_rate_limit"
    ) {
      return t("errors.rateLimited");
    }

    if (authError.status === 400 && /email/i.test(authError.message)) {
      return t("errors.invalidEmail");
    }

    return t("errors.providerUnavailable");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();

    if (!EMAIL_PATTERN.test(email)) {
      setError(t("errors.invalidEmail"));
      emailRef.current?.focus();
      return;
    }

    setError(null);
    setStatus("sending");

    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;

    const { error: authError } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });

    if (authError) {
      setStatus("idle");
      setError(mapError(authError));
      return;
    }

    setStatus("sent");
  }

  async function handleGuest() {
    setError(null);
    setGuestPending(true);

    try {
      const supabase = createClient();
      const { error: authError } = await supabase.auth.signInAnonymously();

      if (authError) {
        setError(t("errors.guestUnavailable"));
        setGuestPending(false);
        return;
      }

      router.replace(safeNext);
      router.refresh();
    } catch {
      setError(t("errors.guestUnavailable"));
      setGuestPending(false);
    }
  }

  if (status === "sent") {
    return (
      <div aria-live="polite">
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
          {t("sentTitle")}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          {t("sentBody")}
        </p>
        <p className="mt-4 font-mono text-[11px] text-ink-muted">
          {t("sentHint")}
        </p>
        <Button
          className="mt-6 w-full"
          variant="secondary"
          onClick={() => {
            setStatus("idle");
            setError(null);
          }}
        >
          {t("requestAnother")}
        </Button>
      </div>
    );
  }

  return (
    <form className="space-y-5" noValidate onSubmit={handleSubmit}>
      <div className="space-y-2">
        <label
          className="block font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted"
          htmlFor="email"
        >
          {t("emailLabel")}
        </label>
        <input
          ref={emailRef}
          autoComplete="email"
          className="h-11 w-full rounded-control border border-line bg-canvas px-3 text-sm text-ink placeholder:text-ink-muted/60 focus-visible:border-accent"
          id="email"
          name="email"
          placeholder={t("emailPlaceholder")}
          required
          type="email"
          aria-describedby={error ? "login-error" : undefined}
          aria-invalid={error ? true : undefined}
        />
      </div>

      {error ? (
        <p
          className="rounded-control border border-accent/40 bg-accent-soft px-3 py-2 text-sm text-ink"
          id="login-error"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <Button
        className="w-full"
        disabled={!hydrated || status === "sending" || guestPending}
        type="submit"
      >
        {status === "sending" ? t("sending") : t("submit")}
      </Button>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
          {t("guestDivider")}
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <Button
        className="w-full"
        disabled={!hydrated || guestPending || status === "sending"}
        onClick={handleGuest}
        type="button"
        variant="secondary"
      >
        {guestPending ? t("guestStarting") : t("guestAction")}
      </Button>

      <p className="text-xs leading-relaxed text-ink-muted">
        {t("guestHint")}
      </p>
    </form>
  );
}
