"use client";

import { ArrowSquareOut, ArrowsIn, ArrowsOut } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import type { ChangeEvent } from "react";
import { formatMediaTime } from "@/lib/media/format-time";
import { cn } from "@/lib/cn";

export function VideoControls({
  currentTime,
  safeDuration,
  progress,
  fullscreen,
  controlsVisibility,
  externalUrl,
  externalLabel,
  onSeek,
  onToggleFullscreen,
}: {
  currentTime: number;
  safeDuration: number;
  progress: number;
  fullscreen: boolean;
  controlsVisibility: string;
  externalUrl: string;
  externalLabel?: string;
  onSeek: (event: ChangeEvent<HTMLInputElement>) => void;
  onToggleFullscreen: () => void;
}) {
  const t = useTranslations("videoPlayer");

  return (
    <div
      className={cn(
        "player-overlay-bottom absolute inset-x-0 bottom-0 p-3 pt-12",
        controlsVisibility,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] tabular-nums text-white/90">
          {formatMediaTime(currentTime)} / {formatMediaTime(safeDuration)}
        </span>

        <div className="flex items-center gap-1">
          <button
            aria-label={fullscreen ? t("exitFullscreen") : t("fullscreen")}
            className="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            onClick={onToggleFullscreen}
            type="button"
          >
            {fullscreen ? (
              <ArrowsIn aria-hidden="true" size={18} />
            ) : (
              <ArrowsOut aria-hidden="true" size={18} />
            )}
          </button>

          <a
            aria-label={externalLabel ?? t("openExternal")}
            className="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            href={externalUrl}
            rel="noreferrer"
            target="_blank"
          >
            <ArrowSquareOut aria-hidden="true" size={18} />
          </a>
        </div>
      </div>

      <div className="relative mt-2 h-1.5 w-full rounded-full bg-white/30">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[var(--color-accent)]"
          style={{ width: `${progress}%` }}
        />
        <span
          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--color-accent)]"
          style={{ left: `${progress}%` }}
        />
        <input
          aria-label={t("progress")}
          aria-valuetext={`${formatMediaTime(currentTime)} / ${formatMediaTime(safeDuration)}`}
          className="absolute inset-x-0 top-1/2 h-10 w-full -translate-y-1/2 cursor-pointer opacity-0"
          max={safeDuration}
          min={0}
          onChange={onSeek}
          step="0.1"
          type="range"
          value={safeDuration ? Math.min(currentTime, safeDuration) : 0}
        />
      </div>
    </div>
  );
}
