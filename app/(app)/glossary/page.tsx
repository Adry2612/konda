import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { GlossaryVideo } from "@/components/glossary/glossary-video";
import { GLOSSARY_ENTRIES } from "@/lib/glossary/catalog";
import {
  filterGlossary,
  parseGlossaryQuery,
  type GlossaryFilter,
} from "@/lib/glossary/search";
import { cn } from "@/lib/cn";

type GlossarySearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

const FILTERS: GlossaryFilter[] = ["all", "vocabulary", "technique"];

function filterHref(type: GlossaryFilter, q: string): string {
  const params = new URLSearchParams();

  if (q) {
    params.set("q", q);
  }

  if (type !== "all") {
    params.set("type", type);
  }

  const query = params.toString();

  return query ? `/glossary?${query}` : "/glossary";
}

export default async function GlossaryPage({
  searchParams,
}: {
  searchParams: GlossarySearchParams;
}) {
  const params = await searchParams;
  const query = parseGlossaryQuery(params);
  const [t, rawLocale] = await Promise.all([
    getTranslations("glossary"),
    getLocale(),
  ]);
  const locale = rawLocale === "en" ? "en" : "es";
  const entries = filterGlossary(GLOSSARY_ENTRIES, query, locale);

  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-12">
      <header>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
          {t("eyebrow")}
        </p>
        <h1 className="mt-3 font-display text-5xl leading-[1.05] tracking-[-0.03em] text-ink">
          {t("title")}
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-muted">
          {t("subtitle")}
        </p>
      </header>

      <div className="mt-8 flex flex-col gap-4 border-b border-line pb-6">
        <form action="/glossary" method="get" role="search">
          <label className="sr-only" htmlFor="glossary-search">
            {t("searchLabel")}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              className="h-11 min-w-0 flex-1 rounded-control border border-line bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              defaultValue={query.q}
              id="glossary-search"
              name="q"
              placeholder={t("searchPlaceholder")}
              type="search"
            />
            {query.type !== "all" ? (
              <input name="type" type="hidden" value={query.type} />
            ) : null}
            <button
              className="inline-flex h-11 items-center rounded-control bg-ink px-5 text-sm font-medium text-canvas transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
              type="submit"
            >
              {t("searchAction")}
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            aria-label={t("filtersLabel")}
            className="flex flex-wrap gap-2"
            role="group"
          >
            {FILTERS.map((filter) => {
              const active = query.type === filter;

              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center rounded-full border px-3 text-xs transition-colors",
                    active
                      ? "border-ink bg-ink text-canvas"
                      : "border-line text-ink-muted hover:bg-raised hover:text-ink",
                  )}
                  href={filterHref(filter, query.q)}
                  key={filter}
                >
                  {t(`filters.${filter}`)}
                </Link>
              );
            })}
          </div>

          <p className="font-mono text-xs text-ink-muted" aria-live="polite">
            {t("count", { count: entries.length })}
          </p>
        </div>
      </div>

      {entries.length === 0 ? (
        <section className="mt-10 rounded-card border border-line bg-surface p-8">
          <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
            {t("emptyTitle")}
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
            {t("emptyBody")}
          </p>
          <Link
            className="mt-5 inline-flex h-10 items-center rounded-control border border-line px-4 text-sm text-ink transition-colors hover:bg-raised"
            href="/glossary"
          >
            {t("clearSearch")}
          </Link>
        </section>
      ) : (
        <div className="mt-2 grid gap-x-10 sm:grid-cols-2">
          {entries.map((entry) => (
            <article
              className="scroll-mt-24 border-b border-line py-5 target:bg-raised"
              id={entry.id}
              key={entry.id}
            >
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="break-words font-display text-2xl leading-tight tracking-[-0.02em] text-ink">
                  {entry.term[locale]}
                </h2>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  {t(`type.${entry.type}`)}
                </span>
                {entry.video ? (
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent-ink">
                    {t("videoBadge")}
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {entry.definition[locale]}
              </p>
              {entry.video ? (
                <GlossaryVideo locale={locale} video={entry.video} />
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
