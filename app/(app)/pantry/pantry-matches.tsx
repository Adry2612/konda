"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useSyncExternalStore, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  aiRequestHeaders,
  getAiCredentialsSnapshot,
  subscribeAiCredentials,
} from "@/lib/ai/credentials";
import type { Substitution } from "@/lib/ai/types";
import type { PantryMatch } from "@/lib/pantry/queries";
import { formatMinutes } from "@/lib/recipes/time";

type SuggestionState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; items: Substitution[] };

function MatchCard({
  match,
  available,
}: {
  match: PantryMatch;
  available: string[];
}) {
  const t = useTranslations("pantry");
  const [state, setState] = useState<SuggestionState | null>(null);
  const credentials = useSyncExternalStore(
    subscribeAiCredentials,
    getAiCredentialsSnapshot,
    () => null,
  );

  async function requestSuggestions() {
    if (!credentials) {
      return;
    }

    setState({ status: "loading" });

    try {
      const response = await fetch("/api/ai/substitutions", {
        method: "POST",
        headers: aiRequestHeaders(credentials),
        body: JSON.stringify({
          recipeTitle: match.title,
          missing: match.missingNames,
          available,
        }),
      });

      if (!response.ok) {
        setState({ status: "error" });
        return;
      }

      const payload = (await response.json()) as { suggestions?: unknown };

      if (!Array.isArray(payload.suggestions)) {
        setState({ status: "error" });
        return;
      }

      setState({
        status: "ready",
        items: payload.suggestions as Substitution[],
      });
    } catch {
      setState({ status: "error" });
    }
  }

  return (
    <article className="rounded-card border border-line bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <Link
          className="font-display text-xl leading-tight tracking-[-0.02em] text-ink underline-offset-4 hover:underline"
          href={`/recipes/${match.recipeId}`}
        >
          {match.title}
        </Link>
        <span className="shrink-0 font-mono text-xs text-ink-muted">
          {formatMinutes(match.totalMinutes)}
        </span>
      </div>

      {match.missingCount > 0 ? (
        <div className="mt-3">
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            {t("missingLabel")}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {match.missingNames.map((name) => (
              <Badge key={name} tone="amber">
                {name}
              </Badge>
            ))}
          </div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-muted">{t("readyHint")}</p>
      )}

      {match.missingCount > 0 ? (
        <div className="mt-4">
          {credentials ? (
            <Button
              disabled={state?.status === "loading"}
              onClick={requestSuggestions}
              size="sm"
              type="button"
              variant="secondary"
            >
              {state?.status === "loading"
                ? t("suggesting")
                : t("suggestAction")}
            </Button>
          ) : (
            <Link
              className="font-mono text-[11px] text-tag-blue underline underline-offset-4"
              href="/settings"
            >
              {t("configureKey")}
            </Link>
          )}

          {state?.status === "error" ? (
            <p className="mt-3 text-sm text-ink-muted" role="status">
              {t("suggestionsUnavailable")}
            </p>
          ) : null}

          {state?.status === "ready" ? (
            state.items.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted" role="status">
                {t("suggestionsUnavailable")}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {state.items.map((suggestion) => (
                  <li
                    key={`${suggestion.ingredient}-${suggestion.substitute}`}
                    className="rounded-control border border-line bg-canvas p-3"
                  >
                    <div className="flex items-center gap-2">
                      <Badge tone="green">{t("suggestionBadge")}</Badge>
                      <span className="text-sm text-ink">
                        {suggestion.ingredient} → {suggestion.substitute}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      {suggestion.reason}
                    </p>
                  </li>
                ))}
              </ul>
            )
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export function PantryMatches({
  matches,
  available,
}: {
  matches: PantryMatch[];
  available: string[];
}) {
  const t = useTranslations("pantry");
  const ready = matches.filter((match) => match.missingCount === 0);
  const almost = matches.filter((match) => match.missingCount > 0);

  return (
    <div>
      <h2 className="font-display text-2xl tracking-[-0.02em] text-ink">
        {t("matchesTitle")}
      </h2>

      {ready.length > 0 ? (
        <section className="mt-5">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {t("readyTitle")}
          </h3>
          <div className="mt-3 space-y-3">
            {ready.map((match) => (
              <MatchCard
                key={match.recipeId}
                available={available}
                match={match}
              />
            ))}
          </div>
        </section>
      ) : null}

      {almost.length > 0 ? (
        <section className="mt-8">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {t("almostTitle")}
          </h3>
          <div className="mt-3 space-y-3">
            {almost.map((match) => (
              <MatchCard
                key={match.recipeId}
                available={available}
                match={match}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
