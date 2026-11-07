"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { PairingDrinksPanel } from "@/components/pairings/pairing-drinks-panel";
import { PairingProfile } from "@/components/pairings/pairing-profile";
import { PairingSuggestions } from "@/components/pairings/pairing-suggestions";
import { PairingTabs } from "@/components/pairings/pairing-tabs";
import { Button } from "@/components/ui/button";
import { usePairingBlock } from "@/hooks/pairings/use-pairing-block";
import type { PersistedPairing } from "@/lib/pairings/schema";

function PairingSkeleton() {
  const t = useTranslations("pairings");

  return (
    <div aria-busy="true" aria-live="polite" className="mt-4">
      <span className="sr-only">{t("generating")}</span>
      <div className="flex flex-wrap gap-2">
        {[0, 1, 2, 3].map((index) => (
          <span
            className="h-6 w-20 animate-pulse rounded-full bg-raised"
            key={index}
          />
        ))}
      </div>
      <div className="mt-4 h-4 w-2/3 animate-pulse rounded bg-raised" />
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="h-52 animate-pulse rounded border border-line bg-raised lg:col-span-2" />
        <div className="h-40 animate-pulse rounded border border-line bg-raised" />
        <div className="h-40 animate-pulse rounded border border-line bg-raised" />
      </div>
    </div>
  );
}

function ErrorNotice({
  code,
  onRetry,
}: {
  code: string;
  onRetry: () => void;
}) {
  const t = useTranslations("pairings");

  return (
    <div
      aria-live="polite"
      className="mt-3 border-l-2 border-accent-ink bg-surface px-3 py-2"
      role="alert"
    >
      <p className="text-sm text-ink">
        {t.has(`errors.${code}`) ? t(`errors.${code}`) : t("errors.unavailable")}
      </p>
      <Button className="mt-2" onClick={onRetry} size="sm" variant="secondary">
        {t("retry")}
      </Button>
    </div>
  );
}

export function PairingBlock({
  recipeId,
  initialPairing,
}: {
  recipeId: string;
  initialPairing: PersistedPairing | null;
}) {
  const t = useTranslations("pairings");
  const { state, actions } = usePairingBlock(recipeId, initialPairing);
  const { recommendation } = state;

  return (
    <section
      aria-labelledby="pairing-title"
      className="mt-10 min-w-0 border-t border-line pt-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted"
            id="pairing-title"
          >
            {t("title")}
          </h2>
          <span
            aria-hidden="true"
            className="mt-2 block h-px w-10 bg-accent-ink"
          />
        </div>

        {recommendation ? (
          <Button
            disabled={!state.hasKey || state.status === "loading"}
            onClick={() => void actions.generate()}
            size="sm"
            variant="secondary"
          >
            {state.status === "loading" ? t("generating") : t("regenerate")}
          </Button>
        ) : null}
      </div>

      {state.showNoKey ? (
        <p className="mt-4 max-w-prose text-sm leading-relaxed text-ink-muted">
          {t("intro")} {t("noKey")}{" "}
          <Link
            className="underline underline-offset-4 hover:text-ink"
            href="/settings"
          >
            {t("noKeyCta")}
          </Link>
        </p>
      ) : null}

      {!recommendation && !state.showNoKey ? (
        <>
          {state.status === "error" ? (
            <ErrorNotice
              code={state.errorCode ?? "unavailable"}
              onRetry={() => void actions.generate()}
            />
          ) : (
            <PairingSkeleton />
          )}
        </>
      ) : null}

      {recommendation ? (
        <>
          <PairingProfile
            hasKey={state.hasKey}
            pairing={state.pairing}
            recommendation={recommendation}
          />

          <PairingTabs onChange={actions.setTab} tab={state.tab} />

          {state.tab === "drinks" ? (
            <PairingDrinksPanel
              availableBands={state.availableBands}
              effectiveBand={state.effectiveBand}
              extraAlcoholFree={state.extraAlcoholFree}
              hasAlcohol={state.hasAlcohol}
              hideAlcohol={state.hideAlcohol}
              mainStyles={state.mainStyles}
              onSelectBand={actions.selectBand}
              onStoreChange={actions.setStore}
              onToggleHideAlcohol={actions.toggleHideAlcohol}
              retailers={state.retailers}
              store={state.store}
            />
          ) : null}

          {state.tab === "sides" ? (
            <PairingSuggestions
              empty={t("noSides")}
              items={recommendation.accompaniments}
              label={t("sideLabel")}
            />
          ) : null}

          {state.tab === "desserts" ? (
            <PairingSuggestions
              empty={t("noDesserts")}
              items={recommendation.desserts}
              label={t("dessertLabel")}
            />
          ) : null}

          {state.status === "error" ? (
            <ErrorNotice
              code={state.errorCode ?? "unavailable"}
              onRetry={() => void actions.generate()}
            />
          ) : null}
        </>
      ) : null}
    </section>
  );
}
