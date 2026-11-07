import { getTranslations } from "next-intl/server";
import { AiSettings } from "./ai-settings";
import { ChefModeSettings } from "./chef-mode-settings";

export default async function SettingsPage() {
  const t = await getTranslations("settings");

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-16">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
        {t("eyebrow")}
      </p>
      <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
        {t("title")}
      </h1>
      <p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-muted">
        {t("subtitle")}
      </p>

      <section className="mt-10 rounded-card border border-line bg-surface p-6 sm:p-8">
        <AiSettings />
      </section>

      <section className="mt-6 rounded-card border border-line bg-surface p-6 sm:p-8">
        <ChefModeSettings />
      </section>
    </div>
  );
}
