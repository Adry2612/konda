import { getTranslations } from "next-intl/server";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { LoginForm } from "./login-form";

type LoginSearchParams = Promise<{ next?: string; error?: string }>;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: LoginSearchParams;
}) {
  const { next = "/", error } = await searchParams;
  const t = await getTranslations("auth");

  const initialError =
    error === "expired"
      ? t("errors.expiredLink")
      : error === "missing_code"
        ? t("errors.missingCode")
        : null;

  return (
    <div className="w-full max-w-md">
      <header>
        <Image
          alt="Konda"
          className="size-16 rounded-[12px]"
          height={64}
          priority
          src="/konda-logo.png"
          width={64}
        />
        <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
          {t("eyebrow")}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-[1.1] tracking-[-0.03em] text-ink">
          {t("title")}
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-muted">
          {t("subtitle")}
        </p>
      </header>

      <Card className="mt-8 p-6 sm:p-8">
        <LoginForm initialError={initialError} nextPath={next} />
      </Card>
    </div>
  );
}
