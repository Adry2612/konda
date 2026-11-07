"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import {
  FrontBoardScene,
  VARIANT_BY_STAGE,
} from "@/components/capture/front-board-scene";
import { cn } from "@/lib/cn";
import type { ExtractionStage } from "@/lib/ai/handler";

const PROGRESS_BY_STAGE: Record<ExtractionStage, number> = {
  captions: 12,
  description: 45,
  transcribing: 55,
  video: 60,
  structuring: 78,
  validating: 95,
};

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);

      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

export type ExtractionProgressProps = {
  /** `null` representa el modo indeterminado (sin eventos del servidor). */
  stage: ExtractionStage | null;
  /** Parte actual cuando la transcripción se procesa en varias unidades. */
  progress?: { part?: number; total?: number } | null;
  /** Marca la barra como completa cuando ya llegó el resultado. */
  complete?: boolean;
  className?: string;
};

export function ExtractionProgress({
  stage,
  progress = null,
  complete = false,
  className,
}: ExtractionProgressProps) {
  const t = useTranslations("capture.progress");
  const reduceMotion = usePrefersReducedMotion();
  const animated = !reduceMotion;

  const variant = complete
    ? "tomato"
    : stage
      ? VARIANT_BY_STAGE[stage]
      : "tomato";
  const part = progress?.part;
  const total = progress?.total;
  const split = !complete && stage === "structuring" && total && total > 1;
  const value = complete
    ? 100
    : stage
      ? split && part
        ? PROGRESS_BY_STAGE.structuring +
          (PROGRESS_BY_STAGE.validating - PROGRESS_BY_STAGE.structuring) *
            (part / total)
        : PROGRESS_BY_STAGE[stage]
      : null;
  const label = complete
    ? t("validating")
    : stage
      ? t(stage)
      : t("fallback");

  return (
    <div
      className={cn(
        "rounded-card border border-line bg-surface p-6 sm:p-8",
        className,
      )}
      data-motion={animated ? "animated" : "static"}
      data-stage={stage ?? "fallback"}
    >
      <div className="grid min-w-0 items-center gap-6 lg:grid-cols-[1.2fr_1fr] lg:gap-10">
        <svg
          aria-hidden="true"
          className="mx-auto block h-auto w-full max-w-[460px] text-ink lg:max-w-none"
          data-scene="board"
          data-variant={variant}
          fill="none"
          strokeWidth={1}
          viewBox="0 0 360 220"
        >
          <FrontBoardScene animated={animated} variant={variant} />
        </svg>

        <div className="min-w-0 lg:pr-2">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
            {t("title")}
          </p>
          <p
            aria-live="polite"
            className="mt-1 font-display text-2xl leading-tight tracking-[-0.02em] text-ink"
          >
            {label}
          </p>
          {split && part ? (
            <p
              aria-live="polite"
              className="mt-1 font-mono text-xs text-ink-muted"
            >
              {t("part", { part, total })}
            </p>
          ) : null}
          <p className="mt-3 text-xs leading-relaxed text-ink-muted">
            {t("hint")}
          </p>

          <div
            aria-label={label}
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={value ?? undefined}
            aria-valuetext={label}
            className="mt-5 h-1 w-full overflow-hidden rounded-full bg-raised"
            role="progressbar"
          >
            <div
              className={cn(
                "h-full rounded-full bg-accent",
                animated && !value ? "w-1/3 animate-pulse" : null,
                animated && value ? "transition-[width] duration-700" : null,
              )}
              data-progress={value ?? "indeterminate"}
              style={value ? { width: `${value}%` } : undefined}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
