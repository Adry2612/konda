"use client";

import { Pause, Play } from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";

export function VideoCenterButton({
  playing,
  controlsVisibility,
  onToggle,
}: {
  playing: boolean;
  controlsVisibility: string;
  onToggle: () => void;
}) {
  const t = useTranslations("videoPlayer");

  return (
    <button
      aria-label={playing ? t("pause") : t("play")}
      className={cn(
        "absolute left-1/2 top-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/50 text-white backdrop-blur-sm transition-colors hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white",
        controlsVisibility,
      )}
      onClick={onToggle}
      type="button"
    >
      {playing ? (
        <Pause aria-hidden="true" size={28} weight="fill" />
      ) : (
        <Play aria-hidden="true" size={28} weight="fill" />
      )}
    </button>
  );
}
