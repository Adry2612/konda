"use client";

import {
  Check,
  GearSix,
  Play,
  SpeakerHigh,
  SpeakerSlash,
} from "@phosphor-icons/react";
import { useTranslations } from "next-intl";
import { PLAYBACK_SPEEDS } from "@/lib/media/playback";
import { cn } from "@/lib/cn";

export function VideoTitleOverlay({
  title,
  platform,
  controlsVisibility,
  muted,
  settingsOpen,
  playbackRate,
  onToggleMute,
  onToggleSettings,
  onChangeSpeed,
}: {
  title: string;
  platform: "tiktok" | "instagram";
  controlsVisibility: string;
  muted: boolean;
  settingsOpen: boolean;
  playbackRate: number;
  onToggleMute: () => void;
  onToggleSettings: () => void;
  onChangeSpeed: (speed: number) => void;
}) {
  const t = useTranslations("videoPlayer");

  return (
    <div
      className={cn(
        "player-overlay-top absolute inset-x-0 top-0 p-3 pb-12",
        controlsVisibility,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-white/25 bg-white/15 text-white">
            <Play aria-hidden="true" size={15} weight="fill" />
          </span>
          <div className="min-w-0">
            <p className="line-clamp-2 break-words text-sm font-semibold leading-snug text-white">
              {title}
            </p>
            <p className="mt-0.5 text-[11px] text-white/75">
              {platform === "tiktok" ? "TikTok" : "Instagram"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            aria-label={muted ? t("unmute") : t("mute")}
            className="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            onClick={onToggleMute}
            type="button"
          >
            {muted ? (
              <SpeakerSlash aria-hidden="true" size={18} />
            ) : (
              <SpeakerHigh aria-hidden="true" size={18} />
            )}
          </button>

          <div className="relative">
            <button
              aria-expanded={settingsOpen}
              aria-label={t("settings")}
              className="grid size-11 place-items-center rounded-full text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              onClick={onToggleSettings}
              type="button"
            >
              <GearSix aria-hidden="true" size={18} />
            </button>

            {settingsOpen ? (
              <div className="absolute right-0 top-11 z-10 w-36 rounded-control border border-white/15 bg-black/90 p-1 text-xs text-white">
                <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-white/55">
                  {t("speed")}
                </p>
                {PLAYBACK_SPEEDS.map((speed) => (
                  <button
                    className="flex w-full items-center justify-between rounded px-2 py-1.5 text-left transition-colors hover:bg-white/10"
                    key={speed}
                    onClick={() => onChangeSpeed(speed)}
                    type="button"
                  >
                    <span>{speed === 1 ? t("normal") : `${speed}×`}</span>
                    {playbackRate === speed ? (
                      <Check aria-hidden="true" size={14} />
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
