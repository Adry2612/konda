"use client";

import { useTranslations } from "next-intl";
import { VideoCenterButton } from "@/components/recipe/video-center-button";
import { VideoControls } from "@/components/recipe/video-controls";
import { VideoTitleOverlay } from "@/components/recipe/video-title-overlay";
import { useVideoPlayer } from "@/hooks/media/use-video-player";
import { cn } from "@/lib/cn";

export type SocialVideoPlayerProps = {
  src: string;
  title: string;
  poster?: string | null;
  portrait?: boolean;
  platform?: "tiktok" | "instagram";
  theme?: "actual" | "tinta" | "carmesi" | "carmesi-negro";
  externalUrl: string;
  externalLabel?: string;
  className?: string;
};

/**
 * Reproductor nativo de los vídeos sociales. Los controles viven en dos
 * degradados superpuestos y solo aparecen al pasar el ratón, al enfocar o
 * cuando el vídeo está pausado. El vídeo manda; la interfaz no tapa el plato.
 */
export function SocialVideoPlayer({
  src,
  title,
  poster = null,
  portrait = true,
  platform = "instagram",
  theme = "carmesi-negro",
  externalUrl,
  externalLabel,
  className,
}: SocialVideoPlayerProps) {
  const t = useTranslations("videoPlayer");
  const { state, actions, handlers, wrapperRef, videoRef } = useVideoPlayer();

  return (
    <div
      aria-label={title}
      className={cn(
        "group relative w-full overflow-hidden rounded-card border border-[var(--player-border)] bg-[var(--player-video-surface)] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--player-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
        portrait ? "mx-auto aspect-[9/16] max-w-sm" : "aspect-video",
        state.fullscreen &&
          "aspect-auto h-full w-full max-w-none rounded-none border-0",
        className,
      )}
      data-fullscreen={state.fullscreen ? "true" : undefined}
      data-platform={platform}
      data-player-theme={theme}
      onKeyDown={actions.handleKeyDown}
      ref={wrapperRef}
      role="group"
      tabIndex={0}
    >
      <video
        aria-label={title}
        className={cn(
          "h-full w-full cursor-pointer bg-black",
          portrait ? "object-cover" : "object-contain",
        )}
        onClick={actions.togglePlay}
        onCanPlay={handlers.onCanPlay}
        onDurationChange={(event) =>
          handlers.onDurationChange(event.currentTarget.duration)
        }
        onEnded={handlers.onEnded}
        onError={handlers.onError}
        onLoadedMetadata={(event) =>
          handlers.onLoadedMetadata(event.currentTarget.duration)
        }
        onPause={handlers.onPause}
        onPlay={handlers.onPlay}
        onPlaying={handlers.onPlaying}
        onTimeUpdate={(event) =>
          handlers.onTimeUpdate(event.currentTarget.currentTime)
        }
        onWaiting={handlers.onWaiting}
        playsInline
        poster={poster ?? undefined}
        preload="metadata"
        ref={videoRef}
        src={src}
      />

      {state.loading && !state.error ? (
        <div
          className="pointer-events-none absolute inset-0 grid place-items-center bg-black/30"
          role="status"
        >
          <span className="size-8 animate-spin rounded-full border-2 border-white/30 border-t-white" />
          <span className="sr-only">{t("loading")}</span>
        </div>
      ) : null}

      {!state.error ? (
        <>
          <VideoTitleOverlay
            controlsVisibility={state.controlsVisibility}
            muted={state.muted}
            onChangeSpeed={actions.changeSpeed}
            onToggleMute={actions.toggleMute}
            onToggleSettings={actions.toggleSettings}
            platform={platform}
            playbackRate={state.playbackRate}
            settingsOpen={state.settingsOpen}
            title={title}
          />

          <VideoCenterButton
            controlsVisibility={state.controlsVisibility}
            onToggle={actions.togglePlay}
            playing={state.playing}
          />

          <VideoControls
            controlsVisibility={state.controlsVisibility}
            currentTime={state.currentTime}
            externalLabel={externalLabel}
            externalUrl={externalUrl}
            fullscreen={state.fullscreen}
            onSeek={actions.handleSeek}
            onToggleFullscreen={() => void actions.toggleFullscreen()}
            progress={state.progress}
            safeDuration={state.safeDuration}
          />
        </>
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-black/85 p-6 text-center text-white">
          <div>
            <p className="text-sm">{t("error")}</p>
            <a
              className="mt-2 inline-block text-sm underline underline-offset-4"
              href={externalUrl}
              rel="noreferrer"
              target="_blank"
            >
              {externalLabel ?? t("openExternal")}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
