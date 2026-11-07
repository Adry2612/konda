"use client";

import { useLocale } from "next-intl";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  aiRequestHeaders,
  getAiCredentialsSnapshot,
  subscribeAiCredentials,
} from "@/lib/ai/credentials";
import { bottleMatchesStore, readPairingErrorCode } from "@/lib/pairings/presentation";
import {
  PRICE_BANDS,
  type PersistedPairing,
  type PriceBand,
  type RecommendedStyle,
  type Retailer,
} from "@/lib/pairings/schema";
import type {
  PairingTab,
  PairingUiResult,
  StoreFilter,
} from "@/types/pairings-ui";

export function usePairingBlock(
  recipeId: string,
  initialPairing: PersistedPairing | null,
): PairingUiResult {
  const locale = useLocale();
  const credentials = useSyncExternalStore(
    subscribeAiCredentials,
    getAiCredentialsSnapshot,
    () => null,
  );
  const [pairing, setPairing] = useState<PersistedPairing | null>(
    initialPairing,
  );
  const [tab, setTab] = useState<PairingTab>("drinks");
  const [store, setStore] = useState<StoreFilter>("any");
  const [hideAlcohol, setHideAlcohol] = useState(false);
  const [selectedBand, setSelectedBand] = useState<PriceBand | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const autoStarted = useRef(false);

  const hasKey = Boolean(credentials?.apiKey);
  const recommendation = pairing?.recommendations ?? null;

  const generate = useCallback(async () => {
    if (!credentials) {
      return;
    }

    setStatus("loading");
    setErrorCode(null);

    try {
      const response = await fetch("/api/ai/pairings", {
        method: "POST",
        headers: aiRequestHeaders(credentials),
        body: JSON.stringify({ recipeId, locale }),
      });
      const payload: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        setErrorCode(readPairingErrorCode(payload));
        setStatus("error");
        return;
      }

      const next = (payload as { pairing?: PersistedPairing } | null)?.pairing;

      if (!next) {
        setErrorCode("invalid_response");
        setStatus("error");
        return;
      }

      setPairing(next);
      setStatus("idle");
    } catch {
      setErrorCode("unavailable");
      setStatus("error");
    }
  }, [credentials, locale, recipeId]);

  useEffect(() => {
    if (autoStarted.current || pairing || !hasKey) {
      return;
    }

    autoStarted.current = true;
    void generate();
  }, [generate, hasKey, pairing]);

  let alcoholFreeStyles: RecommendedStyle[] = [];

  if (recommendation) {
    alcoholFreeStyles =
      recommendation.alcoholFreeStyles.length > 0
        ? recommendation.alcoholFreeStyles
        : [recommendation.alcoholFree];
  }

  let mainStyles: RecommendedStyle[] = [];

  if (recommendation) {
    mainStyles = hideAlcohol ? alcoholFreeStyles : recommendation.styles;
  }

  const extraAlcoholFree =
    recommendation && !hideAlcohol
      ? alcoholFreeStyles.filter(
          (style) =>
            !mainStyles.some((item) => item.styleId === style.styleId),
        )
      : [];
  const allVisibleStyles = [...mainStyles, ...extraAlcoholFree];

  const retailers = new Set<Retailer>();

  for (const style of allVisibleStyles) {
    for (const bottle of style.bottles) {
      for (const retailer of bottle.retailers) {
        retailers.add(retailer.retailer);
      }
    }
  }

  const hasAlcohol = mainStyles.some((style) => style.alcohol);

  const availableBands = PRICE_BANDS.filter((band) =>
    allVisibleStyles.some((style) =>
      style.bottles.some(
        (bottle) =>
          bottle.priceBand === band && bottleMatchesStore(bottle, store),
      ),
    ),
  );

  const effectiveBand =
    selectedBand && availableBands.includes(selectedBand)
      ? selectedBand
      : null;

  const showNoKey = !recommendation && !hasKey;

  return {
    state: {
      pairing,
      recommendation,
      tab,
      store,
      hideAlcohol,
      selectedBand,
      status,
      errorCode,
      hasKey,
      mainStyles,
      extraAlcoholFree,
      allVisibleStyles,
      retailers,
      hasAlcohol,
      availableBands,
      effectiveBand,
      showNoKey,
    },
    actions: {
      generate,
      setTab,
      setStore: (nextStore) => {
        setStore(nextStore);
        setSelectedBand(null);
      },
      toggleHideAlcohol: () => {
        setHideAlcohol((value) => !value);
        setSelectedBand(null);
      },
      selectBand: (band) => {
        setSelectedBand(effectiveBand === band ? null : band);
      },
    },
  };
}
