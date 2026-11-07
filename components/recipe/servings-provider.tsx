"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ServingsValue = {
  base: number | null;
  servings: number | null;
  setServings: (next: number) => void;
  reset: () => void;
};

const ServingsContext = createContext<ServingsValue | null>(null);

function validBase(value: number | null): number | null {
  return value !== null &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 50
    ? value
    : null;
}

function clamp(value: number): number {
  return Math.min(50, Math.max(1, Math.trunc(value)));
}

function syncUrl(servings: number, base: number): void {
  if (typeof window === "undefined") {
    return;
  }

  const url = new URL(window.location.href);

  if (servings === base) {
    url.searchParams.delete("servings");
  } else {
    url.searchParams.set("servings", String(servings));
  }

  window.history.replaceState(window.history.state, "", url);
}

export function ServingsProvider({
  base,
  initial,
  children,
}: {
  base: number | null;
  initial?: number | null;
  children: ReactNode;
}) {
  const baseServings = validBase(base);
  const initialServings =
    baseServings === null ? null : validBase(initial ?? null);
  const [servings, setServingsState] = useState<number | null>(
    () => initialServings ?? baseServings,
  );

  const setServings = useCallback(
    (next: number) => {
      if (baseServings === null) {
        return;
      }

      const clamped = clamp(next);
      setServingsState(clamped);
      syncUrl(clamped, baseServings);
    },
    [baseServings],
  );

  const reset = useCallback(() => {
    if (baseServings === null) {
      return;
    }

    setServingsState(baseServings);
    syncUrl(baseServings, baseServings);
  }, [baseServings]);

  const value = useMemo(
    () => ({ base: baseServings, servings, setServings, reset }),
    [baseServings, servings, setServings, reset],
  );

  return (
    <ServingsContext.Provider value={value}>
      {children}
    </ServingsContext.Provider>
  );
}

export function useServings(): ServingsValue {
  const value = useContext(ServingsContext);

  if (!value) {
    throw new Error("useServings debe usarse dentro de ServingsProvider");
  }

  return value;
}
