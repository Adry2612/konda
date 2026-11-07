import { getTranslations } from "next-intl/server";
import type { CoverCredit } from "@/lib/media/cover";

/** Autor, licencia y enlace de origen de una imagen de banco. */
export async function CoverAttribution({ credit }: { credit: CoverCredit }) {
  const t = await getTranslations("cover");

  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-xs text-ink-muted">
      <span>{t("attributionAuthor", { author: credit.author })}</span>
      <span aria-hidden="true">·</span>
      <a
        className="underline underline-offset-4 hover:text-ink"
        href={credit.licenseUrl}
        rel="noreferrer"
        target="_blank"
      >
        {credit.license}
      </a>
      <span aria-hidden="true">·</span>
      <a
        className="underline underline-offset-4 hover:text-ink"
        href={credit.sourceUrl}
        rel="noreferrer"
        target="_blank"
      >
        {t("attributionLink")}
      </a>
    </p>
  );
}
